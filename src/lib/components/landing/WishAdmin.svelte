<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { m } from '$lib/paraglide/messages';
	import { localeState } from '$lib/i18n.svelte';
	import { formatDateTime } from '$lib/typography';
	import {
		WishAdminRequestError,
		getAdminSession,
		listAdminWishes,
		logoutAdmin,
		maxWishReplyLength,
		updateAdminWish,
		wishVisibilities,
		type AdminSessionUser,
		type AdminWish,
		type AdminWishUpdate,
		type WishVisibility
	} from '$lib/wish-admin';
	import type { WishCategory, WishStatus } from '$lib/wishes';

	let identity = $state<AdminSessionUser | null>(null);
	let visibility = $state<WishVisibility>('pending');
	let statusFilter = $state<WishStatus | 'all'>('all');
	let editingId = $state('');
	let replyDraft = $state('');
	let wishes = $state<AdminWish[]>([]);
	let query = $state('');
	let checkingSession = $state(true);
	let loading = $state(false);
	/** The last list request failed: show that instead of an "all clear" empty list. */
	let loadFailed = $state(false);
	let copiedId = $state('');

	async function copyId(id: string) {
		try {
			await navigator.clipboard.writeText(id);
			copiedId = id;
			setTimeout(() => {
				if (copiedId === id) copiedId = '';
			}, 1500);
		} catch {
			// Clipboard access can be refused; the full ID stays in the tooltip.
		}
	}
	let loggingOut = $state(false);
	let updatingId = $state('');
	let error = $state('');
	let notice = $state('');
	/** The last change, kept until the next one so a mis-tap can be taken back. */
	let undoable = $state<{
		wish: AdminWish;
		index: number;
		listVersion: number;
		applied: AdminWishUpdate;
		update: AdminWishUpdate;
	} | null>(null);
	let requestVersion = 0;
	/** The list asked for last; `visibility` and `statusFilter` describe the one loaded. */
	let requested = $state<{ visibility: WishVisibility; status: WishStatus | 'all' }>({
		visibility: 'pending',
		status: 'all'
	});

	/* A reply being written when the session expires survives the sign-in round trip. It
	   stays in this browser tab and is removed once restored. */
	const DRAFT_KEY = 'nycu-wish-reply-draft';
	type ReplyDraft = {
		id: string;
		text: string;
		visibility: WishVisibility;
		status: WishStatus | 'all';
	};
	let savingDraft: ReplyDraft | null = null;
	function currentDraft(): ReplyDraft | null {
		if (!editingId || !replyDraft.trim()) return null;
		return {
			id: editingId,
			text: replyDraft,
			visibility,
			status: statusFilter
		};
	}
	function keepDraft() {
		const draft = savingDraft ?? currentDraft();
		if (!draft) return false;
		try {
			sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
			return true;
		} catch {
			return false;
		}
	}
	function readDraft(): ReplyDraft | null {
		try {
			const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null') as ReplyDraft | null;
			return draft?.id &&
				draft.text &&
				['pending', 'published', 'hidden'].includes(draft.visibility) &&
				['all', 'open', 'fulfilled'].includes(draft.status)
				? draft
				: null;
		} catch {
			return null;
		}
	}
	let waitingDraft: ReplyDraft | null = null;
	/** Reopens the kept reply as soon as a loaded list contains its wish. */
	function restoreDraft() {
		const draft = waitingDraft;
		if (!draft || !wishes.some((wish) => wish.id === draft.id)) return;
		waitingDraft = null;
		editingId = draft.id;
		replyDraft = draft.text;
		notice = m.wish_admin_draft_kept();
		// Only now is the text back on screen; until then a failed load keeps it.
		dropDraft();
	}
	function dropDraft() {
		try {
			sessionStorage.removeItem(DRAFT_KEY);
		} catch {
			// Nothing was stored either.
		}
	}
	function expireSession() {
		if (!identity) return;
		const kept = keepDraft();
		clearIdentity(m.wish_admin_error_session_expired());
		if (kept) notice = m.wish_admin_draft_note();
	}

	const connected = $derived(identity !== null);
	const filteredWishes = $derived.by(() => {
		const needle = query.trim().toLocaleLowerCase();
		if (!needle) return wishes;
		return wishes.filter((wish) =>
			`${wish.title} ${wish.detail} ${wish.id}`.toLocaleLowerCase().includes(needle)
		);
	});

	const visibilityLabel = (value: WishVisibility) =>
		({
			pending: m.wish_admin_pending,
			published: m.wish_admin_published,
			hidden: m.wish_admin_hidden
		})[value]();
	const categoryLabel = (value: WishCategory) =>
		({
			life: m.wish_category_life,
			transport: m.wish_category_transport,
			learning: m.wish_category_learning,
			space: m.wish_category_space,
			other: m.wish_category_other
		})[value]();
	const statusLabel = (value: WishStatus | 'all') =>
		({
			all: m.wish_admin_status_all,
			open: m.wish_admin_status_open,
			fulfilled: m.wish_admin_status_fulfilled
		})[value]();
	const replyLength = $derived([...replyDraft].length);
	const supportCountLabel = (count: number) =>
		count === 1 ? m.wish_support_one() : m.wish_support_count({ count });
	const formatCreatedAt = (value: string) => {
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return value;
		return formatDateTime(date, localeState.current, {
			dateStyle: 'medium',
			timeStyle: 'short'
		});
	};

	function errorMessage(caught: unknown) {
		if (caught instanceof WishAdminRequestError && caught.status === 401) {
			return m.wish_admin_error_session_expired();
		}
		return m.wish_admin_error_load();
	}

	function authCallbackMessage(code: string | null) {
		if (code === 'denied') return m.wish_admin_error_denied();
		if (code === 'unavailable') return m.wish_admin_error_auth_unavailable();
		if (code === 'oauth_error' || code === 'invalid_callback') {
			return m.wish_admin_error_auth_callback();
		}
		return '';
	}

	function clearIdentity(message = '') {
		requestVersion += 1;
		identity = null;
		wishes = [];
		query = '';
		notice = '';
		loading = false;
		updatingId = '';
		editingId = '';
		undoable = null;
		error = message;
	}

	/** Loads a list; true once its answer is on screen, false if it failed or was superseded. */
	async function load(nextVisibility: WishVisibility, nextStatus = requested.status) {
		if (!identity) return false;
		const version = ++requestVersion;
		requested = { visibility: nextVisibility, status: nextStatus };
		loading = true;
		loadFailed = false;
		error = '';
		if (!undoable) notice = '';
		try {
			const items = await listAdminWishes(nextVisibility, {
				status: nextStatus === 'all' ? undefined : nextStatus
			});
			if (version !== requestVersion) return false;
			visibility = nextVisibility;
			statusFilter = nextStatus;
			editingId = '';
			wishes = items;
			// A refresh may reveal that another moderator has superseded our change.
			// Compare only fields Undo would write. Other tabs may omit this wish entirely.
			if (undoable) {
				const { wish, applied } = undoable;
				const current = items.find((item) => item.id === wish.id);
				if (
					current &&
					((applied.reply !== undefined && (current.reply ?? '') !== applied.reply) ||
						(applied.status !== undefined && (current.status ?? 'open') !== applied.status) ||
						(applied.visibility !== undefined && nextVisibility !== applied.visibility))
				) {
					undoable = null;
					notice = '';
				}
			}
			query = '';
			restoreDraft();
			return true;
		} catch (caught) {
			if (version !== requestVersion) return false;
			if (caught instanceof WishAdminRequestError && caught.status === 401) {
				expireSession();
				return false;
			}
			error = errorMessage(caught);
			loadFailed = true;
			// The old list is still on screen; the controls go back to describing it.
			if (wishes.length) requested = { visibility, status: statusFilter };
			return false;
		} finally {
			if (version === requestVersion) loading = false;
		}
	}

	async function initialize() {
		const params = new SvelteURLSearchParams(window.location.search);
		const callbackError = authCallbackMessage(params.get('auth'));
		if (params.has('auth')) {
			params.delete('auth');
			const queryString = params.toString();
			window.history.replaceState(
				{},
				'',
				`${window.location.pathname}${queryString ? `?${queryString}` : ''}${window.location.hash}`
			);
		}
		try {
			identity = await getAdminSession();
			if (!identity) error = callbackError;
		} catch {
			error = callbackError || m.wish_admin_error_auth_unavailable();
		} finally {
			checkingSession = false;
		}
		// Signed in: show the workspace right away; the list has its own loading state.
		if (!identity) return;
		const draft = readDraft();
		waitingDraft = draft;
		if (!draft) {
			await load('pending');
			return;
		}
		// Another admin may have moved the wish since: look in its old list first, then the rest.
		for (const list of [
			draft.visibility,
			...wishVisibilities.filter((option) => option !== draft.visibility)
		]) {
			const applied = await load(list, list === draft.visibility ? draft.status : 'all');
			// Restored, signed out again, a failure that Refresh can repeat, or the admin went on
			// to another list. The draft keeps waiting: any later load that has the wish opens it.
			if (!applied || !waitingDraft || !identity) return;
		}
		// Lists stop at the newest 100, so not finding it proves nothing: keep the text.
		if ((await load('pending', 'all')) && waitingDraft)
			notice = m.wish_admin_draft_orphan({ text: draft.text });
	}

	async function disconnect() {
		if (loggingOut) return;
		loggingOut = true;
		try {
			await logoutAdmin();
			dropDraft();
			clearIdentity();
		} catch {
			clearIdentity(m.wish_admin_error_load());
		} finally {
			loggingOut = false;
		}
	}

	/** Puts a changed wish into the list, or reloads when another list is on screen by now. */
	async function showChange(listVersion: number, apply: () => void, message: string) {
		if (listVersion === requestVersion && !loading) apply();
		else await load(requested.visibility, requested.status);
		if (identity) notice = message;
	}

	/** Sends an admin PATCH and keeps the current list consistent with its filters. */
	async function patchWish(wish: AdminWish, update: AdminWishUpdate, successNotice: () => string) {
		if (!identity || updatingId) return false;
		// The admin can switch lists while the request is out; everything below describes the
		// list this change was made in.
		const listVersion = requestVersion;
		const from = visibility;
		const filter = statusFilter;
		const index = wishes.findIndex((item) => item.id === wish.id);
		updatingId = wish.id;
		error = '';
		notice = '';
		undoable = null;
		try {
			const updated = { ...wish, ...(await updateAdminWish(wish.id, update)) };
			const leavesList =
				update.visibility !== undefined ||
				(filter !== 'all' && (updated.status ?? 'open') !== filter);
			// Reopening clears the fulfilled date for good, so it asks first instead of offering
			// an undo that could not bring the date back.
			if (update.status !== 'open')
				undoable = {
					wish,
					index,
					listVersion,
					applied: update,
					update: {
						...(update.visibility !== undefined ? { visibility: from } : {}),
						...(update.status !== undefined ? { status: wish.status ?? 'open' } : {}),
						...(update.reply !== undefined ? { reply: wish.reply ?? '' } : {})
					}
				};
			await showChange(
				listVersion,
				() =>
					(wishes = leavesList
						? wishes.filter((item) => item.id !== wish.id)
						: wishes.map((item) => (item.id === wish.id ? updated : item))),
				successNotice()
			);
			return true;
		} catch (caught) {
			if (caught instanceof WishAdminRequestError && caught.status === 401) {
				expireSession();
			} else {
				error = m.wish_admin_error_update();
			}
			return false;
		} finally {
			updatingId = '';
		}
	}

	async function undo() {
		if (!undoable || updatingId || loading) return;
		const { wish, index, listVersion, update } = undoable;
		updatingId = wish.id;
		error = '';
		try {
			const restored = { ...wish, ...(await updateAdminWish(wish.id, update)) };
			undoable = null;
			await showChange(
				listVersion,
				() => {
					const rest = wishes.filter((item) => item.id !== wish.id);
					wishes = [...rest.slice(0, index), restored, ...rest.slice(index)];
				},
				m.wish_admin_notice_undone()
			);
		} catch (caught) {
			if (caught instanceof WishAdminRequestError && caught.status === 401) expireSession();
			else error = m.wish_admin_error_update();
		} finally {
			updatingId = '';
		}
	}

	function onTabKeydown(event: KeyboardEvent) {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		const step = event.key === 'ArrowRight' ? 1 : -1;
		const next =
			wishVisibilities[
				(wishVisibilities.indexOf(requested.visibility) + step + wishVisibilities.length) %
					wishVisibilities.length
			];
		document.getElementById(`admin-tab-${next}`)?.focus();
		void load(next);
	}

	function updateVisibility(wish: AdminWish, nextVisibility: WishVisibility) {
		return patchWish(wish, { visibility: nextVisibility }, () =>
			nextVisibility === 'hidden' ? m.wish_admin_notice_hidden() : m.wish_admin_notice_published()
		);
	}

	async function updateStatus(wish: AdminWish, nextStatus: WishStatus) {
		if (nextStatus === 'open' && !window.confirm(m.wish_admin_reopen_confirm())) return false;
		return patchWish(wish, { status: nextStatus }, () =>
			nextStatus === 'fulfilled' ? m.wish_admin_notice_fulfilled() : m.wish_admin_notice_reopened()
		);
	}

	function startReply(wish: AdminWish) {
		editingId = wish.id;
		replyDraft = wish.reply ?? '';
	}

	async function saveReply(wish: AdminWish, nextReply: string) {
		const reply = nextReply.trim();
		if (reply === (wish.reply ?? '')) {
			editingId = '';
			return;
		}
		// A concurrent list read can close the editor before either request returns 401.
		savingDraft = currentDraft();
		try {
			const saved = await patchWish(wish, { reply }, () =>
				reply ? m.wish_admin_notice_reply_saved() : m.wish_admin_notice_reply_cleared()
			);
			if (saved) editingId = '';
		} finally {
			savingDraft = null;
		}
	}

	onMount(() => {
		void initialize();
	});
</script>

<section class="wish-admin" aria-label={m.wish_admin_title()} aria-busy={loading}>
	{#if checkingSession}
		<div class="admin-auth glass glass-strong" aria-live="polite">
			<div class="auth-copy">
				<span class="admin-kicker">NYCU LIFE / WISH POOL</span>
				<h2>{m.wish_admin_checking()}</h2>
				<p>{m.wish_admin_checking_body()}</p>
			</div>
			<span class="auth-spinner" aria-hidden="true"></span>
		</div>
	{:else if !connected}
		<div class="admin-auth glass glass-strong">
			<div class="auth-copy">
				<span class="admin-kicker">NYCU LIFE / WISH POOL</span>
				<h2>{m.wish_admin_login_title()}</h2>
				<p>{m.wish_admin_login_body()}</p>
			</div>
			<a class="landing-button landing-button-primary" href="/api/wishes/auth/login"
				>{m.wish_admin_sign_in()}</a
			>
			<p class="auth-note">{m.wish_admin_auth_note()}</p>
			{#if error}<p class="admin-message error" role="alert">{error}</p>{/if}
			{#if notice}<p class="admin-message notice" role="status">{notice}</p>{/if}
		</div>
	{:else}
		<div class="admin-toolbar glass glass-strong">
			<div class="connection-status">
				<span class="status-dot" aria-hidden="true"></span>
				<div>
					<strong>{m.wish_admin_connected()}</strong>
					<span>{identity?.name} / {m.wish_admin_connected_body()}</span>
				</div>
			</div>
			<div class="toolbar-actions">
				<button
					class="toolbar-button"
					type="button"
					disabled={loading}
					onclick={() => load(requested.visibility)}>{m.wish_admin_refresh()}</button
				>
				<button
					class="toolbar-button danger"
					type="button"
					disabled={loggingOut}
					onclick={disconnect}
					>{loggingOut ? m.wish_admin_signing_out() : m.wish_admin_sign_out()}</button
				>
			</div>
		</div>

		<div class="admin-controls">
			<div class="visibility-tabs" role="tablist" aria-label={m.wish_admin_visibility_label()}>
				{#each wishVisibilities as option (option)}
					<button
						type="button"
						role="tab"
						id="admin-tab-{option}"
						aria-selected={requested.visibility === option}
						tabindex={requested.visibility === option ? 0 : -1}
						class:active={requested.visibility === option}
						onclick={() => load(option)}
						onkeydown={onTabKeydown}
					>
						{visibilityLabel(option)}
					</button>
				{/each}
			</div>
			<label class="status-filter">
				<span>{m.wish_admin_status_filter_label()}</span>
				<select
					value={requested.status}
					onchange={(event) =>
						load(requested.visibility, event.currentTarget.value as WishStatus | 'all')}
				>
					{#each ['all', 'open', 'fulfilled'] as option (option)}
						<option value={option}>{statusLabel(option as WishStatus | 'all')}</option>
					{/each}
				</select>
			</label>
			<label class="admin-search">
				<span class="sr-only">{m.wish_admin_search_label()}</span>
				<svg aria-hidden="true" viewBox="0 0 24 24">
					<circle cx="11" cy="11" r="7" />
					<path d="m16 16 4 4" />
				</svg>
				<input bind:value={query} type="search" placeholder={m.wish_admin_search_placeholder()} />
			</label>
		</div>

		{#if error && !(loadFailed && wishes.length === 0)}
			<p class="admin-message error" role="alert">{error}</p>
		{/if}

		<div class="list-heading">
			<div>
				<span>{visibilityLabel(requested.visibility)}</span>
				<strong
					>{loading || (loadFailed && wishes.length === 0) ? '–' : filteredWishes.length}</strong
				>
			</div>
			<p>{m.wish_admin_list_hint()}</p>
		</div>

		{#if loading}
			<div class="admin-state" role="status" aria-busy="true">
				<span class="admin-spinner" aria-hidden="true"></span>
				{m.wish_admin_loading()}
			</div>
		{:else if loadFailed && wishes.length === 0}
			<div class="admin-state failed">
				<span aria-hidden="true">!</span>
				<strong role="alert">{error || m.wish_admin_error_load()}</strong>
				<button
					class="action-button secondary"
					type="button"
					onclick={() => load(requested.visibility)}>{m.wish_admin_refresh()}</button
				>
			</div>
		{:else if filteredWishes.length === 0}
			<div class="admin-state empty">
				<span aria-hidden="true">✓</span>
				<strong>{m.wish_admin_empty_title()}</strong>
				<p>{query ? m.wish_admin_empty_search() : m.wish_admin_empty_body()}</p>
			</div>
		{:else}
			<div class="admin-list">
				{#each filteredWishes as wish (wish.id)}
					<article class="admin-card">
						<div class="card-meta">
							<span class="card-chips">
								<span class="category-chip">{categoryLabel(wish.category)}</span>
								{#if wish.status === 'fulfilled'}
									<span class="status-chip">✓ {m.wish_admin_status_fulfilled()}</span>
								{/if}
							</span>
							<time datetime={wish.createdAt}>{formatCreatedAt(wish.createdAt)}</time>
							<span>{supportCountLabel(wish.supportCount)}</span>
							<button
								type="button"
								class="wish-id"
								title={wish.id}
								aria-label={`${m.wish_admin_copy_id()}：${wish.id}`}
								onclick={() => copyId(wish.id)}
								>{copiedId === wish.id
									? m.wish_admin_copied_id()
									: `ID ${wish.id.slice(0, 8)}`}</button
							>
						</div>
						<h3>{wish.title}</h3>
						{#if wish.detail}<p class="wish-detail">{wish.detail}</p>{/if}
						{#if editingId === wish.id}
							<form
								class="reply-editor"
								onsubmit={(event) => {
									event.preventDefault();
									void saveReply(wish, replyDraft);
								}}
							>
								<label for="reply-{wish.id}">{m.wish_admin_reply_label()}</label>
								<textarea
									id="reply-{wish.id}"
									bind:value={replyDraft}
									rows="4"
									maxlength={maxWishReplyLength}
									placeholder={m.wish_admin_reply_placeholder()}
									disabled={Boolean(updatingId)}
								></textarea>
								<div class="reply-editor-footer">
									<span class="reply-note"
										>{m.wish_admin_reply_public_note()}
										<span class="reply-count"
											>{m.wish_admin_reply_count({
												count: replyLength,
												max: maxWishReplyLength
											})}</span
										></span
									>
									<div class="reply-editor-actions">
										<button
											class="action-button secondary"
											type="button"
											disabled={Boolean(updatingId)}
											onclick={() => (editingId = '')}>{m.wish_admin_reply_cancel()}</button
										>
										{#if wish.reply}
											<button
												class="action-button danger"
												type="button"
												disabled={Boolean(updatingId)}
												onclick={() => saveReply(wish, '')}>{m.wish_admin_reply_clear()}</button
											>
										{/if}
										<button
											class="action-button primary"
											type="submit"
											disabled={Boolean(updatingId) || replyLength > maxWishReplyLength}
											>{updatingId === wish.id
												? m.wish_admin_updating()
												: m.wish_admin_reply_save()}</button
										>
									</div>
								</div>
							</form>
						{:else if wish.reply}
							<div class="reply-preview">
								<span>{m.wish_admin_reply_label()}</span>
								<p>{wish.reply}</p>
							</div>
						{/if}
						<div class="card-actions">
							{#snippet secondaryActions()}
								{#if editingId !== wish.id}
									<button
										class="action-button secondary"
										type="button"
										disabled={Boolean(updatingId)}
										onclick={() => startReply(wish)}
										>{wish.reply ? m.wish_admin_reply_edit() : m.wish_admin_reply_write()}</button
									>
								{/if}
								<button
									class="action-button secondary"
									class:fulfil={wish.status !== 'fulfilled'}
									type="button"
									disabled={Boolean(updatingId)}
									onclick={() =>
										updateStatus(wish, wish.status === 'fulfilled' ? 'open' : 'fulfilled')}
									>{wish.status === 'fulfilled'
										? m.wish_admin_reopen()
										: m.wish_admin_mark_fulfilled()}</button
								>
							{/snippet}
							{#if visibility === 'pending'}
								<!-- The review queue leads with the decision (publish or hide); replying
									     and status changes stay one step away. -->
								<details class="more-actions">
									<summary class="action-button secondary">{m.wish_admin_more()}</summary>
									<div class="more-menu">{@render secondaryActions()}</div>
								</details>
							{:else}
								{@render secondaryActions()}
							{/if}
							{#if visibility === 'pending'}
								<button
									class="action-button danger"
									type="button"
									disabled={Boolean(updatingId)}
									onclick={() => updateVisibility(wish, 'hidden')}>{m.wish_admin_hide()}</button
								>
								<button
									class="action-button primary"
									type="button"
									disabled={Boolean(updatingId)}
									onclick={() => updateVisibility(wish, 'published')}
									>{updatingId === wish.id
										? m.wish_admin_updating()
										: m.wish_admin_publish()}</button
								>
							{:else if visibility === 'published'}
								<button
									class="action-button danger"
									type="button"
									disabled={Boolean(updatingId)}
									onclick={() => updateVisibility(wish, 'hidden')}
									>{updatingId === wish.id ? m.wish_admin_updating() : m.wish_admin_hide()}</button
								>
							{:else}
								<button
									class="action-button primary"
									type="button"
									disabled={Boolean(updatingId)}
									onclick={() => updateVisibility(wish, 'published')}
									>{updatingId === wish.id
										? m.wish_admin_updating()
										: m.wish_admin_restore()}</button
								>
							{/if}
						</div>
					</article>
				{/each}
			</div>
		{/if}
		<!-- Stays in view wherever the acted-on card was, with a way back. -->
		<div class="admin-toast" role="status">
			{#if notice}
				<div>
					<span>{notice}</span>
					{#if undoable}
						<button type="button" disabled={loading || Boolean(updatingId)} onclick={undo}
							>{m.wish_admin_undo()}</button
						>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</section>

<style>
	.wish-admin {
		display: grid;
		gap: 1.25rem;
	}
	.admin-auth {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 1.25rem;
		padding: clamp(1.4rem, 3vw, 2rem);
		border-radius: 1.5rem;
	}
	.auth-copy {
		display: grid;
		gap: 0.55rem;
	}
	.admin-kicker {
		font-size: 0.72rem;
		font-weight: 700;
		letter-spacing: 0.14em;
		color: var(--brand);
	}
	.auth-copy h2,
	.auth-copy p {
		margin: 0;
	}
	.auth-copy h2 {
		font-size: clamp(1.35rem, 3vw, 1.75rem);
		font-weight: 700;
		line-height: 1.15;
	}
	.auth-copy p,
	.auth-note {
		color: var(--ink-soft);
		line-height: 1.6;
	}
	.admin-search input {
		width: 100%;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		outline: 0;
	}
	.admin-search input:focus {
		border-color: var(--brand);
		box-shadow: 0 0 0 3px var(--brand-soft);
	}
	.auth-note {
		grid-column: 1 / -1;
		margin: -0.25rem 0 0;
		font-size: 0.88rem;
	}
	.auth-spinner {
		width: 1.7rem;
		height: 1.7rem;
		border: 0.18rem solid var(--line-strong);
		border-top-color: var(--brand);
		border-radius: 50%;
		animation: auth-spin 0.8s linear infinite;
	}
	@keyframes auth-spin {
		to {
			transform: rotate(360deg);
		}
	}
	.admin-toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.7rem 1.1rem;
		border-radius: 1.1rem;
	}
	.connection-status,
	.toolbar-actions,
	.card-meta,
	.card-actions,
	.list-heading > div {
		display: flex;
		align-items: center;
	}
	.connection-status {
		gap: 0.75rem;
	}
	.connection-status > div {
		display: grid;
		gap: 0.12rem;
	}
	.connection-status strong {
		font-size: 0.9rem;
	}
	.connection-status span:not(.status-dot) {
		font-size: 0.85rem;
		color: var(--ink-soft);
	}
	.status-dot {
		width: 0.65rem;
		height: 0.65rem;
		border-radius: 50%;
		background: var(--ok);
		box-shadow: 0 0 0 0.3rem var(--ok-soft);
	}
	.toolbar-actions,
	.card-actions {
		gap: 0.55rem;
	}
	.card-actions {
		flex-wrap: wrap;
		justify-content: flex-end;
	}
	.toolbar-button,
	.visibility-tabs button,
	.action-button {
		border: 0;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.18s ease,
			color 0.18s ease,
			border-color 0.18s ease,
			transform 0.18s ease;
	}
	.toolbar-button {
		min-height: 2.75rem;
		padding: 0 1rem;
		border-radius: 0.65rem;
		white-space: nowrap;
		background: var(--surface-3);
		color: var(--ink);
		font-size: 0.9rem;
	}
	.toolbar-button.danger {
		color: #b42318;
	}
	.admin-controls {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.visibility-tabs {
		display: inline-flex;
		gap: 0.25rem;
		padding: 0.25rem;
		border: 1px solid var(--line);
		border-radius: 0.85rem;
		background: var(--surface-2);
	}
	.visibility-tabs button {
		min-height: 2.75rem;
		padding: 0 1.1rem;
		border-radius: 0.65rem;
		background: transparent;
		color: var(--ink-soft);
		font-size: 0.95rem;
	}
	.visibility-tabs button.active {
		background: var(--surface);
		color: var(--brand);
		box-shadow: var(--shadow-soft);
	}
	:global(html[data-theme='dark']) .visibility-tabs button.active {
		background: var(--brand);
		color: var(--base);
	}
	.admin-search {
		position: relative;
		width: min(100%, 20rem);
	}
	.status-filter {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		margin-left: auto;
		color: var(--ink-soft);
		font-size: 0.9rem;
		font-weight: 700;
		white-space: nowrap;
	}
	.status-filter select {
		height: 2.75rem;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		padding: 0 0.95rem;
		background: var(--surface);
		color: var(--ink);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	.status-filter select:focus-visible {
		border-color: var(--brand);
		outline: 0;
		box-shadow: 0 0 0 3px var(--brand-soft);
	}
	.admin-search svg {
		position: absolute;
		top: 50%;
		left: 0.8rem;
		width: 1rem;
		height: 1rem;
		transform: translateY(-50%);
		fill: none;
		stroke: var(--muted);
		stroke-width: 2;
	}
	.admin-search input {
		height: 2.75rem;
		padding: 0.65rem 0.8rem 0.65rem 2.4rem;
		border-radius: 999px;
	}
	.admin-message {
		margin: 0;
		padding: 0.8rem 1rem;
		border-radius: 0.9rem;
		font-size: 0.95rem;
		font-weight: 600;
	}
	.admin-message.error {
		background: rgba(217, 45, 32, 0.1);
		color: #b42318;
	}
	.admin-message.notice {
		background: var(--ok-soft);
		color: var(--lime-ink);
	}
	.admin-auth .admin-message {
		grid-column: 1 / -1;
	}
	.list-heading {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 1rem;
		padding-top: 0.35rem;
	}
	.list-heading > div {
		gap: 0.55rem;
	}
	.list-heading span {
		font-size: 0.9rem;
		font-weight: 700;
		color: var(--ink-soft);
	}
	.list-heading strong {
		display: inline-grid;
		place-items: center;
		min-width: 1.7rem;
		height: 1.7rem;
		padding-inline: 0.35rem;
		border-radius: 999px;
		background: var(--brand-soft);
		color: var(--brand);
		font-size: 0.8rem;
	}
	.list-heading p {
		margin: 0;
		font-size: 0.85rem;
		color: var(--ink-soft);
	}
	.admin-list {
		display: grid;
		gap: 0.7rem;
	}
	/* One row per wish: what it says on the left, the decision on the right. */
	.admin-card {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.5rem 1.5rem;
		padding: 0.95rem 1.2rem;
		border: 1px solid var(--line);
		border-radius: 1.2rem;
		background: var(--surface);
		box-shadow: var(--shadow-soft);
	}
	.admin-card > :global(*) {
		grid-column: 1;
	}
	.admin-card > .card-actions {
		grid-area: 1 / 2 / span 3;
	}
	.admin-card > .reply-preview,
	.admin-card > .reply-editor {
		grid-column: 1 / -1;
		margin-top: 0.3rem;
	}
	.card-meta {
		flex-wrap: wrap;
		gap: 0.35rem 0.9rem;
		color: var(--ink-soft);
		font-size: 0.875rem;
	}
	.card-chips {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.status-chip {
		padding: 0.3rem 0.58rem;
		border-radius: 999px;
		background: var(--ok-soft);
		color: var(--lime-ink);
		font-size: 0.82rem;
		font-weight: 700;
	}
	.reply-preview,
	.reply-editor {
		display: grid;
		gap: 0.45rem;
		padding: 0.8rem 0.95rem;
		border: 1px solid color-mix(in srgb, var(--brand) 35%, var(--line));
		border-radius: 0.3rem 0.95rem 0.95rem 0.95rem;
		background: var(--brand-soft);
	}
	.reply-preview > span,
	.reply-editor label {
		color: var(--brand);
		font-size: 0.85rem;
		font-weight: 750;
	}
	.reply-preview p {
		color: var(--ink);
		font-size: 0.95rem;
		line-height: 1.6;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.reply-editor textarea {
		width: 100%;
		min-height: 6.5rem;
		border: 1px solid var(--line-strong);
		border-radius: 0.7rem;
		padding: 0.7rem 0.85rem;
		background: var(--surface);
		color: var(--ink);
		font: inherit;
		font-size: 0.9rem;
		line-height: 1.6;
		resize: vertical;
		outline: 0;
	}
	.reply-editor textarea:focus-visible {
		border-color: var(--brand);
		box-shadow: 0 0 0 3px var(--brand-soft);
	}
	.reply-editor-footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem;
	}
	.reply-note {
		color: var(--ink-soft);
		font-size: 0.85rem;
		line-height: 1.5;
	}
	.reply-count {
		margin-left: 0.4rem;
		font-variant-numeric: tabular-nums;
	}
	.reply-editor-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-left: auto;
	}
	.action-button.secondary.fulfil {
		border-color: color-mix(in srgb, var(--ok) 55%, transparent);
		color: var(--lime-ink);
	}
	.category-chip {
		padding: 0.3rem 0.58rem;
		border-radius: 999px;
		background: var(--brand-soft);
		color: var(--brand);
		font-size: 0.82rem;
		font-weight: 700;
	}
	.admin-card h3,
	.admin-card p {
		margin: 0;
	}
	.admin-card h3 {
		font-size: 1.1rem;
		font-weight: 700;
		line-height: 1.45;
		word-break: break-word;
	}
	.wish-detail {
		color: var(--ink-soft);
		font-size: 0.95rem;
		line-height: 1.65;
		white-space: pre-wrap;
		word-break: break-word;
	}
	.wish-id {
		min-height: 2rem;
		padding: 0.15rem 0.6rem;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		background: transparent;
		color: inherit;
		font: 600 0.78rem var(--font-sans);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		cursor: copy;
	}
	.wish-id:hover {
		border-color: var(--brand);
		color: var(--brand);
	}
	.action-button {
		padding: 0.58rem 0.86rem;
		border: 1px solid transparent;
		border-radius: 0.7rem;
		font-size: 0.8rem;
	}
	.action-button.primary {
		background: var(--brand);
		color: #fff;
	}
	.action-button.secondary {
		border-color: var(--line-strong);
		background: var(--surface);
		color: var(--ink-soft);
	}
	.more-actions {
		position: relative;
	}
	.more-actions > summary {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		list-style: none;
		cursor: pointer;
	}
	.more-actions > summary::-webkit-details-marker {
		display: none;
	}
	.more-actions > summary::after {
		content: '';
		width: 0.4rem;
		height: 0.4rem;
		border-right: 1.5px solid currentColor;
		border-bottom: 1.5px solid currentColor;
		transform: translateY(-0.1rem) rotate(45deg);
	}
	.more-actions[open] > summary::after {
		transform: translateY(0.1rem) rotate(-135deg);
	}
	.more-menu {
		position: absolute;
		z-index: 5;
		right: 0;
		top: calc(100% + 0.4rem);
		display: grid;
		gap: 0.4rem;
		min-width: 11rem;
		padding: 0.5rem;
		border: 1px solid var(--line-strong);
		border-radius: 0.8rem;
		background: var(--surface);
		box-shadow: var(--shadow);
	}
	.more-menu > .action-button {
		width: 100%;
		text-align: left;
	}
	/* Keep the destructive action a clear step away from Publish. */
	.action-button.danger + .action-button.primary {
		margin-left: 0.85rem;
	}
	.action-button.danger {
		border-color: rgba(180, 35, 24, 0.35);
		background: rgba(217, 45, 32, 0.08);
		color: #b42318;
	}

	.action-button:hover:not(:disabled),
	.toolbar-button:hover:not(:disabled) {
		transform: translateY(-1px);
	}
	button:disabled {
		cursor: wait;
		opacity: 0.55;
	}
	.admin-state {
		display: grid;
		place-items: center;
		min-height: 11rem;
		padding: 2rem;
		border: 1px dashed var(--line-strong);
		border-radius: 1.2rem;
		color: var(--ink-soft);
		text-align: center;
	}
	.admin-state.empty {
		gap: 0.4rem;
	}
	.admin-state.empty > span {
		display: grid;
		place-items: center;
		width: 2.4rem;
		height: 2.4rem;
		border-radius: 50%;
		background: var(--ok-soft);
		color: var(--lime-ink);
		font-weight: 800;
	}
	.admin-state.empty p {
		margin: 0;
		font-size: 0.95rem;
		color: var(--ink-soft);
	}
	.admin-state[aria-busy='true'] {
		grid-auto-flow: column;
		gap: 0.75rem;
		justify-content: center;
	}
	.admin-spinner {
		width: 1.2rem;
		height: 1.2rem;
		border: 2px solid var(--brand-soft);
		border-top-color: var(--brand);
		border-radius: 50%;
		animation: admin-spin 0.8s linear infinite;
	}
	@keyframes admin-spin {
		to {
			transform: rotate(1turn);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.admin-spinner {
			animation-duration: 2.4s;
		}
	}
	.admin-state.failed {
		gap: 0.6rem;
		border-color: color-mix(in srgb, #c2412d 45%, var(--line));
	}
	.admin-state.failed > span {
		display: grid;
		place-items: center;
		width: 2.4rem;
		height: 2.4rem;
		border-radius: 50%;
		background: rgba(194, 65, 45, 0.12);
		color: #c2412d;
		font-weight: 800;
	}
	.admin-state.failed strong {
		color: var(--ink);
	}
	.admin-toast {
		position: sticky;
		z-index: 20;
		bottom: 1rem;
		display: grid;
		justify-items: center;
		pointer-events: none;
	}
	.admin-toast > div {
		display: flex;
		align-items: center;
		gap: 1rem;
		max-width: 100%;
		min-height: 3.25rem;
		border-radius: 0.95rem;
		padding: 0.35rem 0.5rem 0.35rem 1.15rem;
		background: var(--ink);
		box-shadow: var(--shadow);
		color: var(--base);
		font-size: 0.95rem;
		font-weight: 600;
		line-height: 1.5;
		pointer-events: auto;
	}
	.admin-toast span:last-child {
		padding-right: 0.65rem;
	}
	.admin-toast button {
		flex: none;
		min-height: 2.75rem;
		border: 0;
		border-radius: 0.7rem;
		padding: 0 1.1rem;
		background: var(--base);
		color: var(--ink);
		font: 750 0.95rem var(--font-sans);
		cursor: pointer;
	}
	.admin-toast button:focus-visible {
		outline: 3px solid var(--brand);
		outline-offset: 2px;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		border: 0;
		clip-path: inset(50%);
		overflow: hidden;
		white-space: nowrap;
	}
	/* --lime-ink has no dark-theme value, so lift the green status text locally. */
	:global(html[data-theme='dark']) .status-chip,
	:global(html[data-theme='dark']) .action-button.secondary.fulfil {
		color: #71d5aa;
	}
	/* Dark brand blue is light, so primary actions take dark text. */
	:global(html[data-theme='dark']) .action-button.primary,
	:global(html[data-theme='dark']) .wish-admin :global(.landing-button-primary) {
		color: var(--base);
	}
	.action-button {
		min-height: 2.75rem;
		font-size: 0.92rem;
	}
	:global(html[data-theme='dark']) .toolbar-button.danger,
	:global(html[data-theme='dark']) .admin-message.error,
	:global(html[data-theme='dark']) .action-button.danger {
		color: #ffaaa2;
	}
	@media (max-width: 800px) {
		.admin-auth {
			grid-template-columns: 1fr;
			align-items: stretch;
		}
		.auth-note,
		.admin-auth .admin-message {
			grid-column: auto;
		}
		.admin-auth .landing-button {
			width: 100%;
		}
	}
	@media (max-width: 640px) {
		.admin-controls,
		.list-heading {
			align-items: stretch;
			flex-direction: column;
		}
		.admin-toolbar {
			gap: 0.6rem;
			padding: 0.75rem;
		}
		.connection-status {
			gap: 0.6rem;
		}
		.status-dot {
			flex: none;
		}
		.toolbar-actions {
			flex: none;
			gap: 0.35rem;
		}
		.toolbar-button {
			padding-inline: 0.7rem;
		}
		.visibility-tabs,
		.admin-search {
			width: 100%;
		}
		.visibility-tabs > *,
		.reply-editor-actions > * {
			flex: 1;
		}
		.list-heading {
			flex-direction: row;
		}
		.admin-card {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.6rem;
			padding: 1rem;
		}
		.admin-card > .card-actions {
			grid-area: auto;
			flex-wrap: wrap;
			justify-content: stretch;
			margin-top: 0.2rem;
		}
		/* The two decisions share the row evenly; "More" only takes what it needs. */
		.card-actions > .action-button {
			flex: 1 1 auto;
		}
		.card-actions > .action-button.danger + .action-button.primary {
			flex-grow: 2;
			margin-left: 0;
		}
		.more-menu {
			right: auto;
			left: 0;
		}
		.action-button {
			white-space: nowrap;
		}
		.status-filter {
			justify-content: space-between;
			margin-left: 0;
		}
		.status-filter select {
			flex: 1;
		}
		.reply-editor-actions {
			width: 100%;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.auth-spinner {
			animation-duration: 1.8s;
		}
		.toolbar-button,
		.visibility-tabs button,
		.action-button {
			transition: none;
		}
	}
</style>

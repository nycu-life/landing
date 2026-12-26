<script lang="ts">
	import { base } from '$app/paths';
	import { tick } from 'svelte';
	import { m } from '$lib/paraglide/messages';
	import { localeState } from '$lib/i18n.svelte';
	import { similarWishes } from '$lib/wish-search';
	import { WishRequestError, wishCategories, type Wish, type WishCategory } from '$lib/wishes';
	import { categoryLabel, supportCountLabel } from './wish-labels';

	type Draft = { title: string; detail: string; category: WishCategory };
	let {
		openWishes,
		create,
		onpublished,
		onsupport,
		supportError,
		announceSupportError
	}: {
		/** Loaded open wishes, checked for near-duplicates while typing. */
		openWishes: Wish[];
		create: (draft: Draft) => Promise<{ wish: Wish; pending: boolean }>;
		onpublished: (wish: Wish) => void;
		onsupport: (wish: Wish) => void;
		/** The wish whose last +1 failed; its card may be filtered out of view. */
		supportError: { id: string; message: string };
		/** False while that card is on screen and announces the failure itself. */
		announceSupportError: boolean;
	} = $props();

	const MIN_TITLE = 4;
	const MAX_TITLE = 120;
	let title = $state('');
	let detail = $state('');
	let category = $state<WishCategory>('life');
	/** Phones start with one field; the rest unfolds once someone begins a wish. */
	let open = $state(false);
	let submitting = $state(false);
	let titleInvalid = $state(false);
	let error = $state('');
	let sent = $state<{ title: string; pending: boolean } | null>(null);
	let titleInput: HTMLTextAreaElement | undefined = $state();
	let receipt: HTMLElement | undefined = $state();

	const length = $derived([...title.trim()].length);
	const similar = $derived(similarWishes(title, openWishes));

	/** Bring the form into view, optionally with a title to start from. */
	export async function start(prefill = '') {
		sent = null;
		open = true;
		if (prefill) {
			title = [...prefill].slice(0, MAX_TITLE).join('');
			error = '';
			titleInvalid = false;
		}
		await tick();
		titleInput?.scrollIntoView({ block: 'center' });
		titleInput?.focus({ preventScroll: true });
	}

	function explain(caught: unknown) {
		const status = caught instanceof WishRequestError ? caught.status : 0;
		if (status === 429) return m.wish_error_limited();
		if (status === 400) return m.wish_error_invalid();
		return m.wish_error_submit();
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (submitting) return;
		open = true;
		const cleanTitle = title.trim().replace(/\s+/g, ' ');
		if ([...cleanTitle].length < MIN_TITLE) {
			error = m.wish_error_short();
			titleInvalid = true;
			titleInput?.focus();
			return;
		}
		error = '';
		submitting = true;
		try {
			const result = await create({ title: cleanTitle, detail: detail.trim(), category });
			if (!result.pending) onpublished(result.wish);
			sent = { title: cleanTitle, pending: result.pending };
			title = '';
			detail = '';
			await tick();
			receipt?.focus({ preventScroll: true });
		} catch (caught) {
			error = explain(caught);
		} finally {
			submitting = false;
		}
	}

	function onTitleKeydown(event: KeyboardEvent) {
		// Enter sends, as in a one-line field, but never while an input method is composing.
		// Safari ends the composition first and marks that Enter with key code 229.
		if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229)
			return;
		event.preventDefault();
		titleInput?.form?.requestSubmit();
	}
</script>

{#if sent}
	<section
		class="wish-composer wish-receipt"
		bind:this={receipt}
		tabindex="-1"
		aria-labelledby="wish-receipt-title"
	>
		<span class="wish-receipt-mark" aria-hidden="true">✓</span>
		<h2 id="wish-receipt-title">
			{sent.pending ? m.wish_receipt_title() : m.wish_notice_published()}
		</h2>
		<p class="wish-receipt-wish">{sent.title}</p>
		{#if sent.pending}
			<ol class="wish-steps">
				<li class="done">{m.wish_receipt_step_sent()}</li>
				<li class="current" aria-current="step">{m.wish_receipt_step_review()}</li>
				<li>{m.wish_receipt_step_public()}</li>
			</ol>
			<p class="wish-receipt-note">{m.wish_receipt_note()}</p>
		{/if}
		<button type="button" class="wish-again" onclick={() => start()}
			>{m.wish_receipt_again()}</button
		>
	</section>
{:else}
	<form
		class="wish-composer"
		class:is-open={open || title.length > 0}
		onsubmit={submit}
		onfocusin={() => (open = true)}
		aria-labelledby="wish-compose-title"
		aria-describedby="wish-privacy-note"
	>
		<h2 id="wish-compose-title">{m.wish_compose_title()}</h2>
		<div class="wish-field">
			<label for="wish-title">{m.wish_input_label()}</label>
			<textarea
				id="wish-title"
				class="wish-title-input"
				rows="2"
				bind:this={titleInput}
				bind:value={title}
				aria-invalid={titleInvalid}
				aria-describedby="wish-title-hint{error ? ' wish-feedback' : ''}"
				oninput={() => {
					titleInvalid = false;
					error = '';
				}}
				onkeydown={onTitleKeydown}
				maxlength={MAX_TITLE}
				placeholder={m.wish_input_placeholder()}
				autocomplete="off"
				disabled={submitting}
			></textarea>
			<p id="wish-title-hint" class="wish-hint">
				<span>{m.wish_input_hint()}</span>
				{#if length}<span class="wish-count">{m.wish_input_count({ count: length })}</span>{/if}
			</p>
		</div>
		<div id="wish-feedback" aria-live="polite">
			{#if error}<p class="wish-error"><span aria-hidden="true">!</span>{error}</p>{/if}
		</div>
		{#if similar.length}
			<div class="wish-similar" role="group" aria-labelledby="wish-similar-title">
				<strong id="wish-similar-title">{m.wish_similar_title()}</strong>
				<p>{m.wish_similar_body()}</p>
				<ul>
					{#each similar as wish (wish.id)}
						<li>
							<span>{wish.title}<small>{supportCountLabel(wish.supportCount)}</small></span>
							<button
								type="button"
								aria-pressed={wish.supportedByMe}
								aria-label={`${m.wish_support()}：${wish.title}`}
								onclick={() => onsupport(wish)}>{wish.supportedByMe ? '✓ ' : ''}+1</button
							>
						</li>
					{/each}
				</ul>
				{#if similar.some((wish) => wish.id === supportError.id)}
					<p class="wish-similar-error" role={announceSupportError ? 'alert' : undefined}>
						{supportError.message}
					</p>
				{/if}
			</div>
		{/if}
		<div class="wish-more-fields">
			<fieldset class="wish-field" disabled={submitting}>
				<legend>{m.wish_category_label()}</legend>
				<div class="wish-categories">
					{#each wishCategories as option (option)}
						<label class="wish-category-option">
							<input type="radio" name="wish-category" value={option} bind:group={category} />
							<span>{categoryLabel(option)}</span>
						</label>
					{/each}
				</div>
			</fieldset>
			<details class="wish-detail-field">
				<summary>{m.wish_detail_toggle()}</summary>
				<textarea
					bind:value={detail}
					aria-label={m.wish_detail_label()}
					maxlength="500"
					rows="4"
					placeholder={m.wish_detail_placeholder()}
					disabled={submitting}
				></textarea>
			</details>
		</div>
		<button class="wish-submit" type="submit" disabled={submitting}>
			<img class="wish-submit-default" src="{base}/ui/wish-default.svg" alt="" />
			<img class="wish-submit-hover" src="{base}/ui/wish-hover.svg" alt="" />
			<span>{submitting ? m.wish_submitting() : m.wish_submit()}</span>
		</button>
		<p id="wish-privacy-note" class="wish-privacy">
			<strong>{m.wish_privacy_title()}</strong>{localeState.current === 'zh-tw'
				? '：'
				: ': '}{m.wish_privacy_body()}
		</p>
	</form>
{/if}

<style>
	.wish-composer {
		display: grid;
		align-content: start;
		gap: 1rem;
		border: 2px solid var(--wish-fill);
		border-radius: 1.5rem;
		padding: 1.5rem;
		background: var(--surface);
		/* The designer's double outline. */
		box-shadow:
			0 0 0 4px var(--app-bg),
			0 0 0 5.5px var(--wish-line);
		color: var(--ink);
	}
	h2 {
		margin: 0;
		font-size: 1.35rem;
		font-weight: 750;
		line-height: 1.35;
	}
	.wish-field {
		display: grid;
		gap: 0.45rem;
		min-width: 0;
		margin: 0;
		border: 0;
		padding: 0;
	}
	.wish-field > label,
	legend {
		padding: 0;
		font-size: 0.95rem;
		font-weight: 700;
	}
	legend {
		margin-bottom: 0.45rem;
	}
	textarea {
		width: 100%;
		border: 1.5px solid var(--wish-field-line);
		border-radius: 0.7rem;
		padding: 0.7rem 0.85rem;
		background: var(--surface-2);
		color: var(--ink);
		/* 16px keeps iOS from zooming into the field. */
		font: 400 1rem/1.55 var(--font-sans);
		resize: vertical;
	}
	.wish-title-input {
		min-height: 4.6rem;
		resize: none;
		field-sizing: content;
	}
	textarea::placeholder {
		color: var(--muted);
	}
	textarea:focus-visible {
		border-color: var(--wish-line);
		outline: 0;
		background: var(--surface);
		box-shadow: 0 0 0 3px var(--brand-soft);
	}
	textarea[aria-invalid='true'] {
		border-color: var(--wish-error);
	}
	.wish-hint {
		display: flex;
		justify-content: space-between;
		gap: 0.75rem;
		margin: 0;
		color: var(--ink-soft);
		font-size: 0.85rem;
	}
	.wish-count {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	#wish-feedback:empty {
		display: none;
	}
	.wish-error {
		display: flex;
		gap: 0.55rem;
		margin: 0;
		border-radius: 0.7rem;
		padding: 0.65rem 0.8rem;
		background: color-mix(in srgb, var(--wish-error) 10%, transparent);
		color: var(--wish-error);
		font-size: 0.95rem;
		font-weight: 650;
		line-height: 1.55;
	}
	.wish-error span {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.3rem;
		height: 1.3rem;
		margin-top: 0.08rem;
		border-radius: 50%;
		background: var(--wish-error);
		color: var(--surface);
		font-size: 0.8rem;
	}
	.wish-similar {
		display: grid;
		gap: 0.35rem;
		border-radius: 0.9rem;
		padding: 0.85rem 1rem;
		background: var(--wish-tint);
	}
	.wish-similar strong {
		font-size: 0.95rem;
	}
	.wish-similar p {
		margin: 0;
		color: var(--ink-soft);
		font-size: 0.88rem;
		line-height: 1.5;
	}
	.wish-similar .wish-similar-error {
		color: var(--wish-error);
		font-weight: 650;
	}
	.wish-similar ul {
		display: grid;
		margin: 0.2rem 0 0;
		padding: 0;
		list-style: none;
	}
	.wish-similar li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		border-top: 1px solid var(--line);
		padding: 0.5rem 0;
		font-size: 0.95rem;
		font-weight: 600;
		line-height: 1.45;
	}
	.wish-similar li:last-child {
		padding-bottom: 0;
	}
	.wish-similar small {
		display: block;
		color: var(--ink-soft);
		font-size: 0.82rem;
		font-weight: 400;
	}
	.wish-similar button,
	.wish-again {
		flex: none;
		min-width: 3.75rem;
		min-height: 2.75rem;
		border: 1.5px solid var(--wish-line);
		border-radius: 0.7rem;
		background: var(--surface);
		color: var(--wish-text);
		font: 700 0.95rem var(--font-sans);
		cursor: pointer;
	}
	.wish-similar button[aria-pressed='true'] {
		border-color: var(--wish-fill);
		background: var(--wish-fill);
		color: var(--wish-on-fill);
	}
	.wish-more-fields {
		display: grid;
		gap: 0.6rem;
	}
	.wish-categories {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.wish-category-option {
		position: relative;
		cursor: pointer;
	}
	.wish-category-option input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
	.wish-category-option span {
		display: grid;
		place-items: center;
		min-height: 2.5rem;
		border: 1.5px solid var(--line-strong);
		border-radius: 999px;
		padding: 0 0.62rem;
		font-size: 0.9rem;
		font-weight: 600;
	}
	.wish-category-option:hover span {
		border-color: var(--wish-line);
	}
	.wish-category-option input:checked + span {
		border-color: var(--wish-fill);
		background: var(--wish-tint);
		color: var(--wish-text);
		box-shadow: inset 0 0 0 1px var(--wish-fill);
		font-weight: 700;
	}
	.wish-category-option input:focus-visible + span {
		outline: 3px solid var(--wish-line);
		outline-offset: 2px;
	}
	.wish-detail-field summary {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 2.75rem;
		color: var(--wish-text);
		font-size: 0.95rem;
		font-weight: 650;
		cursor: pointer;
		list-style: none;
	}
	.wish-detail-field summary::before {
		content: '+';
		font-size: 1.2rem;
	}
	.wish-detail-field[open] summary::before {
		content: '−';
	}
	.wish-submit {
		position: relative;
		justify-self: center;
		width: min(100%, 12.5rem);
		aspect-ratio: 360.24 / 136.87;
		border: 0;
		padding: 0;
		background: none;
		color: #fff;
		font: 750 1.1rem var(--font-sans);
		cursor: pointer;
		transition: transform 0.18s ease;
	}
	.wish-submit img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.wish-submit span {
		position: relative;
	}
	.wish-submit-hover {
		opacity: 0;
	}
	.wish-submit:hover:not(:disabled) {
		color: #172235;
		transform: translateY(-2px);
	}
	.wish-submit:hover:not(:disabled) .wish-submit-hover {
		opacity: 1;
	}
	.wish-submit:hover:not(:disabled) .wish-submit-default {
		opacity: 0;
	}
	.wish-submit:disabled {
		opacity: 0.65;
		cursor: progress;
	}
	.wish-submit:focus-visible,
	.wish-similar button:focus-visible,
	.wish-again:focus-visible {
		outline: 3px solid var(--wish-line);
		outline-offset: 2px;
	}
	.wish-privacy,
	.wish-receipt-note {
		margin: 0;
		color: var(--ink-soft);
		font-size: 0.88rem;
		line-height: 1.6;
	}
	.wish-privacy strong {
		color: var(--ink);
	}

	/* Receipt: what happens next, in place of the form that was just sent. */
	.wish-receipt {
		border-color: var(--wish-ok);
		outline: 0;
	}
	.wish-receipt-mark {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		background: var(--wish-ok);
		color: var(--surface);
		font-size: 1.3rem;
		font-weight: 800;
	}
	.wish-receipt-wish {
		margin: 0;
		border-left: 3px solid var(--wish-line);
		padding-left: 0.85rem;
		font-weight: 650;
		line-height: 1.55;
		overflow-wrap: anywhere;
	}
	.wish-steps {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.wish-steps li {
		position: relative;
		padding: 0 0 0.9rem 1.8rem;
		color: var(--ink-soft);
	}
	.wish-steps li:last-child {
		padding-bottom: 0;
	}
	.wish-steps li::before {
		content: '';
		position: absolute;
		left: 0.1rem;
		top: 0.3rem;
		width: 0.95rem;
		height: 0.95rem;
		border: 2px solid var(--wish-field-line);
		border-radius: 50%;
		background: var(--surface);
	}
	.wish-steps li:not(:last-child)::after {
		content: '';
		position: absolute;
		left: 0.52rem;
		top: 1.3rem;
		bottom: -0.25rem;
		width: 2px;
		background: var(--line-strong);
	}
	.wish-steps .done::before {
		border-color: var(--wish-ok);
		background: var(--wish-ok);
	}
	.wish-steps .current {
		color: var(--ink);
		font-weight: 700;
	}
	.wish-steps .current::before {
		border-color: var(--wish-fill);
		box-shadow: inset 0 0 0 2.5px var(--surface);
		background: var(--wish-fill);
	}
	.wish-again {
		justify-self: start;
		padding: 0 1.25rem;
	}

	@media (max-width: 999px) {
		/* Stacked above the board: one field and the button until a wish is started. */
		.wish-composer:not(.is-open, .wish-receipt) .wish-more-fields,
		.wish-composer:not(.is-open, .wish-receipt) .wish-hint {
			display: none;
		}
	}
	@media (min-width: 621px) and (max-width: 999px) {
		.wish-submit {
			justify-self: start;
		}
	}
	@media (max-width: 620px) {
		.wish-composer {
			gap: 0.8rem;
			padding: 1.15rem;
		}
		.wish-composer:not(.is-open, .wish-receipt) .wish-title-input {
			min-height: 3rem;
			height: 3rem;
		}
		.wish-submit {
			width: 11rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.wish-submit {
			transition: none;
		}
	}
</style>

<script lang="ts">
	import { base } from '$app/paths';
	import { dev } from '$app/environment';
	import { onMount, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { m } from '$lib/paraglide/messages';
	import { matchesWish } from '$lib/wish-search';
	import WishCard from './WishCard.svelte';
	import WishComposer from './WishComposer.svelte';
	import { categoryLabel } from './wish-labels';
	import {
		WishRequestError,
		createWish,
		listWishes,
		toggleWishSupport,
		wishCategories,
		wishPageSize,
		wishSorts,
		wishStatuses,
		type Wish,
		type WishCategory,
		type WishSort,
		type WishStatus
	} from '$lib/wishes';

	const previewWishes: Wish[] = [
		{
			id: 'preview-gym',
			title: '想知道健身房現在有多少人',
			detail: '出發前就能判斷要不要換個時段。',
			category: 'life',
			status: 'open',
			reply: '我們正在和體育室討論人流資料的串接方式，有進度會第一時間更新！',
			repliedAt: '2026-08-30T02:00:00Z',
			supportCount: 42,
			supportedByMe: false,
			createdAt: '2026-08-29T10:00:00Z'
		},
		{
			id: 'preview-bus',
			title: '希望校車能顯示即時擁擠度',
			detail: '',
			category: 'transport',
			supportCount: 31,
			supportedByMe: false,
			createdAt: '2026-08-28T08:30:00Z'
		},
		{
			id: 'preview-outlets',
			title: '想找有插座的自習空間',
			detail: '希望地圖上也能標示開放時間。',
			category: 'learning',
			supportCount: 18,
			supportedByMe: false,
			createdAt: '2026-08-27T15:20:00Z'
		},
		{
			id: 'preview-lost',
			title: '希望失物招領資訊可以整合',
			detail: '',
			category: 'life',
			supportCount: 55,
			supportedByMe: true,
			createdAt: '2026-08-24T03:40:00Z'
		},
		{
			id: 'preview-food',
			title: '想知道餐廳今天有沒有營業',
			detail: '',
			category: 'life',
			supportCount: 7,
			supportedByMe: false,
			createdAt: '2026-08-30T00:40:00Z'
		}
	];
	const previewFulfilledWishes: Wish[] = [
		{
			id: 'preview-bus-live',
			title: '希望校車可以看到即時位置',
			detail: '',
			category: 'transport',
			status: 'fulfilled',
			reply:
				'校車即時位置已經在 NYCU LIFE App 上線！打開「交通」分頁就能看到每一班車目前的位置與預估到站時間。',
			repliedAt: '2026-10-02T04:00:00Z',
			fulfilledAt: '2026-10-01T08:00:00Z',
			supportCount: 128,
			supportedByMe: true,
			createdAt: '2026-08-12T10:00:00Z'
		},
		{
			id: 'preview-menu',
			title: '想在一個地方看到各餐廳的營業時間',
			detail: '',
			category: 'life',
			status: 'fulfilled',
			reply: '餐廳資訊頁已整合二餐、女二餐與小木屋的營業時間，假日與連假也會同步更新。',
			repliedAt: '2026-09-20T06:30:00Z',
			fulfilledAt: '2026-09-18T09:00:00Z',
			supportCount: 64,
			supportedByMe: false,
			createdAt: '2026-08-05T03:20:00Z'
		},
		{
			id: 'preview-calendar',
			title: '希望可以把課表匯出到手機行事曆',
			detail: '',
			category: 'learning',
			status: 'fulfilled',
			reply: '',
			repliedAt: null,
			fulfilledAt: '2026-09-02T12:00:00Z',
			supportCount: 37,
			supportedByMe: false,
			createdAt: '2026-07-28T03:20:00Z'
		}
	];

	let lists = $state<Record<WishStatus, Wish[]>>({ open: [], fulfilled: [] });
	let loaded = $state<Record<WishStatus, boolean>>({ open: false, fulfilled: false });
	let failed = $state<Record<WishStatus, boolean>>({ open: false, fulfilled: false });
	/* Paging: `totals` is how many wishes the API has, `wanted` how many the board
	   has asked to show. "Load more" raises `wanted`; refreshes keep that many loaded. */
	let totals = $state<Record<WishStatus, number>>({ open: 0, fulfilled: 0 });
	let wanted = $state<Record<WishStatus, number>>({ open: wishPageSize, fulfilled: wishPageSize });
	let loadingMore = $state<Record<WishStatus, boolean>>({ open: false, fulfilled: false });
	let moreFailed = $state<Record<WishStatus, boolean>>({ open: false, fulfilled: false });
	let activeTab = $state<WishStatus>('open');
	/* Sort order for both tabs. `shownSort` is the order each loaded list is in, so a
	   failed switch can fall back to it. */
	let sort = $state<WishSort>('newest');
	let sortFailed = $state(false);
	const shownSort: Record<WishStatus, WishSort> = { open: 'newest', fulfilled: 'newest' };
	let requestRefresh: (() => void) | undefined;
	let activeCategory = $state<WishCategory | 'all'>('all');
	let query = $state('');
	/** +1 requests in flight, and the wish whose last +1 failed. */
	const supporting = new SvelteSet<string>();
	let supportError = $state({ id: '', message: '' });
	let composer: WishComposer | undefined = $state();
	let justCreatedId = $state('');
	let previewMode = $state(false);
	let now = $state(Date.now());
	let requestFetch: ((status: WishStatus, showError: boolean) => Promise<void>) | undefined;

	const wishes = $derived(lists[activeTab]);
	const loading = $derived(!loaded[activeTab] && !failed[activeTab]);
	const total = $derived(Math.max(totals[activeTab], wishes.length));
	const hasMore = $derived(wishes.length < total);
	/* A handful of wishes is quicker to read than to filter. */
	const showFilters = $derived(total > 6);
	const filtering = $derived(showFilters && (activeCategory !== 'all' || query.trim() !== ''));
	const showSort = $derived(total > 1);
	// The API sorts; the frontend-only preview has no API, so it sorts locally.
	const sortedWishes = $derived(
		previewMode && sort === 'popular'
			? [...wishes].sort((a, b) => b.supportCount - a.supportCount)
			: wishes
	);
	const visibleWishes = $derived(
		!filtering
			? sortedWishes
			: sortedWishes.filter(
					(wish) =>
						(activeCategory === 'all' || wish.category === activeCategory) &&
						matchesWish(wish, query)
				)
	);
	/* The API has no search, so filtering first loads every page; otherwise "no match"
	   could simply mean "not loaded yet". Compared with what was asked for, not with what
	   arrived: a total the API cannot fill must not be requested forever. */
	const unasked = $derived(wanted[activeTab] < totals[activeTab]);
	const searching = $derived(
		filtering && !moreFailed[activeTab] && (unasked || loadingMore[activeTab])
	);
	$effect(() => {
		if (searching && unasked && !loadingMore[activeTab]) {
			beforeSearch[activeTab] ??= wanted[activeTab];
			loadUpTo(totals[activeTab]);
		}
	});
	/* Afterwards the board returns to the pages it showed, so later refreshes stay small. */
	const beforeSearch: Partial<Record<WishStatus, number>> = {};
	$effect(() => {
		if (filtering) return;
		untrack(() => {
			for (const status of wishStatuses) {
				const count = beforeSearch[status];
				if (!count) continue;
				delete beforeSearch[status];
				wanted[status] = count;
				lists[status] = lists[status].slice(0, count);
			}
		});
	});
	const sortLabel = (value: WishSort) =>
		value === 'popular' ? m.wish_sort_popular() : m.wish_sort_newest();

	const tabLabel = (status: WishStatus) =>
		status === 'open' ? m.wish_tab_open() : m.wish_tab_fulfilled();
	onMount(() => {
		const controller = new AbortController();
		const clock = setInterval(() => (now = Date.now()), 60_000);
		let liveUpdates: EventSource | undefined;
		let fallbackRefresh: ReturnType<typeof setInterval> | undefined;
		const refreshing: Record<WishStatus, boolean> = { open: false, fulfilled: false };
		const stale: Record<WishStatus, boolean> = { open: false, fulfilled: false };
		const cleanup = () => {
			controller.abort();
			clearInterval(clock);
			liveUpdates?.close();
			if (fallbackRefresh) clearInterval(fallbackRefresh);
		};
		previewMode = dev && new URL(window.location.href).searchParams.get('wish-preview') === '1';
		if (previewMode) {
			lists = { open: previewWishes, fulfilled: previewFulfilledWishes };
			totals = { open: previewWishes.length, fulfilled: previewFulfilledWishes.length };
			loaded = { open: true, fulfilled: true };
			return cleanup;
		}
		// A visible load (first load or retry) that arrives while a background refresh
		// is in flight adopts that request, so its failure still reaches the board.
		const showErrorFor: Record<WishStatus, boolean> = { open: false, fulfilled: false };
		const fetchList = async (status: WishStatus, showError: boolean) => {
			if (showError) showErrorFor[status] = true;
			if (refreshing[status]) {
				// Something changed after the running request read the list: read it once more.
				stale[status] = true;
				return;
			}
			stale[status] = false;
			refreshing[status] = true;
			const count = wanted[status];
			const order = sort;
			let reverted = false;
			try {
				const result = await listWishes(status, controller.signal, count, order);
				// A search that ended meanwhile wants fewer pages than this answer carries.
				lists[status] =
					wanted[status] < count ? result.wishes.slice(0, wanted[status]) : result.wishes;
				shownSort[status] = order;
				totals[status] = result.total;
				loaded[status] = true;
				failed[status] = false;
				moreFailed[status] = false;
			} catch {
				if (controller.signal.aborted) return;
				// The board shows the failure (with a retry); the form keeps its own errors.
				if (showErrorFor[status]) failed[status] = true;
				// A failed "load more" keeps the wishes already shown and can be retried.
				if (loadingMore[status]) {
					moreFailed[status] = true;
					wanted[status] = Math.max(wishPageSize, lists[status].length);
				}
				// A failed sort switch goes back to the order the board on screen still shows. The
				// other tab is left alone and catches up when it is opened (selectTab).
				if (
					status === activeTab &&
					loaded[status] &&
					order === sort &&
					order !== shownSort[status]
				) {
					sort = shownSort[status];
					sortFailed = true;
					reverted = true;
				}
			} finally {
				refreshing[status] = false;
				showErrorFor[status] = false;
				// "Load more" or a sort switch arrived while a request was in flight: fetch again.
				if (
					(wanted[status] > count || (sort !== order && !reverted) || stale[status]) &&
					!controller.signal.aborted
				)
					void fetchList(status, false);
				else loadingMore[status] = false;
			}
		};
		requestFetch = fetchList;
		// The fulfilled list is fetched lazily on first view and kept fresh afterwards.
		const refresh = () => {
			for (const status of wishStatuses) {
				if (status === 'open' || loaded[status]) void fetchList(status, false);
			}
		};
		requestRefresh = refresh;
		void fetchList('open', true);
		// The event stream says when the lists changed, so the page does not poll while
		// it is connected. Events missed during a dropped connection are covered by one
		// refresh when the stream reconnects.
		const stream = new EventSource('/api/wishes/events');
		liveUpdates = stream;
		let dropped = false;
		stream.addEventListener('wishes', refresh);
		stream.addEventListener('error', () => (dropped = true));
		stream.addEventListener('open', () => {
			if (dropped) refresh();
			dropped = false;
		});
		// Fallback for proxies or networks that cannot keep the stream open: poll only
		// while it is down and the page is visible.
		fallbackRefresh = setInterval(() => {
			if (stream.readyState !== EventSource.OPEN && !document.hidden) refresh();
		}, 10_000);
		return cleanup;
	});

	async function create(draft: { title: string; detail: string; category: WishCategory }) {
		if (!previewMode) return createWish(draft);
		const wish: Wish = {
			...draft,
			id: `preview-${Date.now()}`,
			supportCount: 1,
			supportedByMe: true,
			createdAt: new Date().toISOString()
		};
		return { wish, pending: false };
	}

	function onPublished(wish: Wish) {
		lists.open = [wish, ...lists.open.filter((item) => item.id !== wish.id)];
		justCreatedId = wish.id;
		setTimeout(() => (justCreatedId = ''), 1200);
	}

	function updateWish(id: string, change: Pick<Wish, 'supportedByMe' | 'supportCount'>) {
		for (const status of wishStatuses)
			lists[status] = lists[status].map((wish) => (wish.id === id ? { ...wish, ...change } : wish));
	}

	/** Shows the +1 at once; a failure puts the count back and says so on that card. */
	async function toggleSupport({ id, supportedByMe, supportCount }: Wish) {
		if (supporting.has(id)) return;
		supporting.add(id);
		if (supportError.id === id) supportError = { id: '', message: '' };
		updateWish(id, {
			supportedByMe: !supportedByMe,
			supportCount: supportCount + (supportedByMe ? -1 : 1)
		});
		try {
			if (previewMode) return;
			const result = await toggleWishSupport(id);
			updateWish(id, { supportedByMe: result.supported, supportCount: result.supportCount });
		} catch (caught) {
			updateWish(id, { supportedByMe, supportCount });
			const gone = caught instanceof WishRequestError && caught.status === 404;
			supportError = {
				id,
				message: gone ? m.wish_error_support_gone() : m.wish_error_support()
			};
			// The +1 may have counted even though its answer was lost. A wish that is gone keeps
			// its card, and with it the explanation, until the next refresh.
			if (!gone) requestRefresh?.();
		} finally {
			supporting.delete(id);
		}
	}

	let boardList: HTMLDivElement | undefined = $state();

	/* Wide screens: a row-major masonry. Each card spans as many 4 px grid rows as its
	   own height needs, so cards keep their natural height, the board has no ragged
	   blanks, and the reading order stays the same as on phones. Without JavaScript
	   the list is an ordinary grid. */
	const MASONRY_ROW = 4;
	$effect(() => {
		const list = boardList;
		void visibleWishes;
		if (!list || typeof ResizeObserver === 'undefined') return;
		const wide = window.matchMedia('(min-width: 621px)');
		const layout = () => {
			const cards = [...list.children] as HTMLElement[];
			list.classList.toggle('is-masonry', wide.matches);
			const gap = wide.matches ? parseFloat(getComputedStyle(list).columnGap) || 20 : 0;
			for (const card of cards)
				card.style.gridRowEnd = wide.matches
					? `span ${Math.ceil((card.getBoundingClientRect().height + gap) / MASONRY_ROW)}`
					: '';
		};
		const observer = new ResizeObserver(layout);
		for (const card of list.children) observer.observe(card);
		wide.addEventListener('change', layout);
		layout();
		return () => {
			observer.disconnect();
			wide.removeEventListener('change', layout);
		};
	});

	function loadUpTo(count: number) {
		const status = activeTab;
		if (loadingMore[status] || !requestFetch) return;
		loadingMore[status] = true;
		moreFailed[status] = false;
		wanted[status] = count;
		void requestFetch(status, false);
	}

	function resetFilters() {
		query = '';
		activeCategory = 'all';
	}

	function selectSort(value: WishSort) {
		if (value === sort) return;
		sort = value;
		sortFailed = false;
		requestRefresh?.();
	}

	function retryLoad() {
		failed[activeTab] = false;
		void requestFetch?.(activeTab, true);
	}

	function selectTab(status: WishStatus) {
		if (status === activeTab) return;
		activeTab = status;
		sortFailed = false;
		resetFilters();
		if (loaded[status] && shownSort[status] !== sort) void requestFetch?.(status, false);
		if (!loaded[status]) {
			failed[status] = false;
			void requestFetch?.(status, true);
		}
	}

	function onTabKeydown(event: KeyboardEvent) {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		const index = wishStatuses.indexOf(activeTab);
		const step = event.key === 'ArrowRight' ? 1 : -1;
		const next = wishStatuses[(index + step + wishStatuses.length) % wishStatuses.length];
		selectTab(next);
		document.getElementById(`wish-tab-${next}`)?.focus();
	}
</script>

<section class="wish-pool" aria-label={m.footer_wishlist()}>
	<div class="wish-side">
		<WishComposer
			bind:this={composer}
			openWishes={lists.open}
			{create}
			onpublished={onPublished}
			onsupport={toggleSupport}
			{supportError}
			announceSupportError={!visibleWishes.some((wish) => wish.id === supportError.id)}
		/>
		<section class="wish-how" aria-labelledby="wish-how-title">
			<h2 id="wish-how-title">{m.wish_how_title()}</h2>
			<ol>
				<li>{m.wish_how_review()}</li>
				<li>{m.wish_how_support()}</li>
				<li>{m.wish_how_reply()}</li>
			</ol>
		</section>
	</div>

	<section class="wish-board" aria-labelledby="wish-board-title">
		<header class="wish-board-head">
			<img src="{base}/wishpool/megaphone.svg" alt="" />
			<h2 id="wish-board-title">
				{activeTab === 'fulfilled' ? m.wish_fulfilled_board_title() : m.wish_board_title()}
			</h2>
			<div class="wish-tabs" role="tablist" aria-label={m.wish_tabs_label()}>
				{#each wishStatuses as status (status)}
					<button
						type="button"
						role="tab"
						id="wish-tab-{status}"
						aria-selected={activeTab === status}
						aria-controls="wish-panel"
						tabindex={activeTab === status ? 0 : -1}
						class:active={activeTab === status}
						onclick={() => selectTab(status)}
						onkeydown={onTabKeydown}
					>
						{#if status === 'fulfilled'}<span class="wish-tab-mark" aria-hidden="true">✓</span>{/if}
						{tabLabel(status)}
					</button>
				{/each}
			</div>
		</header>

		<div
			id="wish-panel"
			class="wish-panel"
			role="tabpanel"
			aria-labelledby="wish-tab-{activeTab}"
			tabindex="-1"
		>
			{#if activeTab === 'fulfilled'}
				<p class="wish-board-lede">{m.wish_fulfilled_lede()}</p>
			{/if}

			{#if showFilters || showSort}
				<div class="wish-tools">
					{#if showFilters}
						<div class="wish-search">
							<svg aria-hidden="true" viewBox="0 0 24 24"
								><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></svg
							>
							<input
								type="search"
								bind:value={query}
								aria-label={m.wish_search_label()}
								placeholder={m.wish_search_placeholder()}
								autocomplete="off"
								enterkeyhint="search"
							/>
							{#if query}
								<button
									type="button"
									aria-label={m.wish_search_clear()}
									onclick={() => (query = '')}>×</button
								>
							{/if}
						</div>
					{/if}
					{#if showSort}
						<div class="wish-sort" role="group" aria-label={m.wish_sort_label()}>
							{#each wishSorts as option (option)}
								<button
									type="button"
									aria-pressed={sort === option}
									onclick={() => selectSort(option)}>{sortLabel(option)}</button
								>
							{/each}
						</div>
					{/if}
					{#if showFilters}
						<div class="wish-filter" role="group" aria-label={m.wish_filter_label()}>
							{#each ['all', ...wishCategories] as option (option)}
								<button
									type="button"
									aria-pressed={activeCategory === option}
									onclick={() => (activeCategory = option as WishCategory | 'all')}
									>{categoryLabel(option as WishCategory | 'all')}</button
								>
							{/each}
						</div>
					{/if}
					{#if sortFailed}
						<span class="wish-more-error wish-sort-error" role="alert">{m.wish_error_load()}</span>
					{/if}
				</div>
			{/if}
			{#if filtering && !loading && !failed[activeTab] && !moreFailed[activeTab]}
				<p class="wish-results" role="status">
					{#if searching}
						{m.wish_searching()}
					{:else}
						{visibleWishes.length === 1
							? m.wish_result_count_one()
							: m.wish_result_count({ count: visibleWishes.length })}
					{/if}
				</p>
			{/if}

			{#if loading}
				<div class="wish-list wish-skeletons" role="status" aria-busy="true">
					<span class="sr-only">{m.wish_loading()}</span>
					{#each [0, 1, 2] as index (index)}
						<div class="wish-skeleton" aria-hidden="true">
							<span class="wish-skeleton-bar is-chip"></span>
							<span class="wish-skeleton-bar is-title"></span>
							<span class="wish-skeleton-bar is-title-short"></span>
							<span class="wish-skeleton-bar is-action"></span>
						</div>
					{/each}
				</div>
			{:else if failed[activeTab]}
				<div class="wish-state is-error" role="alert">
					<strong>{m.wish_error_load_title()}</strong>
					<span
						>{activeTab === 'fulfilled'
							? m.wish_error_load_fulfilled()
							: m.wish_error_load_body()}</span
					>
					<button type="button" class="wish-retry" onclick={retryLoad}>{m.wish_retry()}</button>
				</div>
			{:else if visibleWishes.length === 0 && !searching && !(filtering && moreFailed[activeTab])}
				<div class="wish-state">
					{#if filtering}
						<strong>{m.wish_none_title()}</strong>
						<span>{m.wish_none_body()}</span>
						<div class="wish-state-actions">
							<button type="button" class="wish-retry" onclick={resetFilters}
								>{m.wish_none_reset()}</button
							>
							{#if activeTab === 'open' && query.trim()}
								<button
									type="button"
									class="wish-retry is-primary"
									onclick={() => composer?.start(query.trim())}
									>{m.wish_none_make({ query: query.trim() })}</button
								>
							{/if}
						</div>
					{:else if activeTab === 'fulfilled'}
						<strong>{m.wish_fulfilled_empty_title()}</strong>
						<span>{m.wish_fulfilled_empty_body()}</span>
					{:else}
						<img
							class="wish-state-art"
							src="{base}/story/designer/wishpool/machine.svg"
							alt=""
							width="120"
							height="120"
						/>
						<strong>{m.wish_empty_title()}</strong>
						<span>{m.wish_empty_body()}</span>
						<button type="button" class="wish-retry" onclick={() => composer?.start()}
							>{m.wish_empty_cta()}</button
						>
					{/if}
				</div>
			{:else}
				<div class="wish-list" bind:this={boardList}>
					{#each visibleWishes as wish (wish.id)}
						<WishCard
							{wish}
							{now}
							isNew={justCreatedId === wish.id}
							error={supportError.id === wish.id ? supportError.message : ''}
							onsupport={toggleSupport}
						/>
					{/each}
				</div>
			{/if}

			{#if hasMore && !loading && !failed[activeTab] && (!filtering || moreFailed[activeTab])}
				<div class="wish-more">
					<span class="wish-more-count" role="status"
						>{m.wish_list_count({ shown: wishes.length, total })}</span
					>
					<button
						type="button"
						class="wish-retry"
						aria-busy={loadingMore[activeTab]}
						disabled={loadingMore[activeTab]}
						onclick={() => loadUpTo(filtering ? total : wishes.length + wishPageSize)}
					>
						{loadingMore[activeTab] ? m.wish_load_more_loading() : m.wish_load_more()}
					</button>
					{#if moreFailed[activeTab]}
						<span class="wish-more-error" role="alert">{m.wish_error_load()}</span>
					{/if}
				</div>
			{/if}
		</div>
	</section>
</section>

<style>
	/* The Wish Pool's sketch palette, shared with the composer and the cards. */
	.wish-pool {
		--wish-outline: #000033;
		--wish-shadow: #ccccff;
		--wish-tape: rgba(196, 203, 255, 0.68);
		--wish-tape-line: rgba(51, 102, 255, 0.28);
		--wish-line: #3366ff;
		--wish-field-line: #6b7a9c;
		--wish-fill: var(--brand);
		--wish-on-fill: #fff;
		--wish-text: var(--brand-ink);
		--wish-tint: #eef0ff;
		--wish-ok: #0d7a52;
		--wish-error: #b92f23;
		display: grid;
		grid-template-columns: minmax(18.5rem, 21rem) minmax(0, 1fr);
		align-items: start;
		gap: clamp(1.75rem, 3.5vw, 3rem);
	}
	:global(:root[data-theme='dark']) .wish-pool {
		--wish-outline: #9fb4ff;
		--wish-shadow: #2c3d78;
		--wish-tape: rgba(143, 168, 255, 0.45);
		--wish-tape-line: rgba(143, 168, 255, 0.5);
		--wish-line: #8aa9ff;
		--wish-field-line: #8c9db4;
		--wish-fill: var(--brand);
		--wish-on-fill: var(--base);
		--wish-text: var(--brand-ink);
		--wish-tint: #1c2a4a;
		--wish-ok: #6fd6a8;
		--wish-error: #ff9c8a;
	}
	/* The form stays at hand while the board scrolls. */
	.wish-side {
		position: sticky;
		top: 5.75rem;
		max-height: calc(100dvh - 6.75rem);
		padding: 6px;
		margin: -6px;
		overflow-y: auto;
		scrollbar-width: thin;
	}
	.wish-how {
		margin-top: 1.5rem;
		padding: 0 0.4rem;
	}
	.wish-how h2 {
		margin: 0 0 0.6rem;
		font-size: 1rem;
		font-weight: 700;
	}
	.wish-how ol {
		display: grid;
		gap: 0.55rem;
		margin: 0;
		padding: 0;
		list-style: none;
		counter-reset: step;
	}
	.wish-how li {
		display: grid;
		grid-template-columns: 1.6rem minmax(0, 1fr);
		gap: 0.6rem;
		color: var(--ink-soft);
		font-size: 0.93rem;
		line-height: 1.6;
		counter-increment: step;
	}
	.wish-how li::before {
		content: counter(step);
		display: grid;
		place-items: center;
		height: 1.6rem;
		border-radius: 50%;
		background: var(--wish-tint);
		color: var(--wish-text);
		font-size: 0.85rem;
		font-weight: 750;
	}
	.wish-board,
	.wish-panel {
		display: grid;
		/* Never as wide as the unwrapped category row, which scrolls on phones. */
		grid-template-columns: minmax(0, 1fr);
		gap: 1.1rem;
		min-width: 0;
	}
	.wish-panel {
		outline: 0;
	}
	.wish-board-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.65rem;
	}
	.wish-board-head img {
		width: 2.9rem;
		height: auto;
		transform: rotate(-7deg);
	}
	.wish-board-head h2 {
		margin: 0;
		font-size: clamp(1.4rem, 2.4vw, 1.8rem);
		font-weight: 750;
		letter-spacing: -0.015em;
	}
	.wish-tabs {
		display: inline-flex;
		gap: 0.25rem;
		margin-left: auto;
		border: 1.5px solid var(--wish-line);
		border-radius: 999px;
		padding: 0.2rem;
		background: var(--surface);
	}
	.wish-tabs button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		min-height: 2.5rem;
		border: 0;
		border-radius: 999px;
		padding: 0 1.1rem;
		background: transparent;
		color: var(--wish-text);
		font: 650 0.95rem var(--font-sans);
		white-space: nowrap;
		cursor: pointer;
	}
	.wish-tabs button:hover:not(.active) {
		background: var(--wish-tint);
	}
	.wish-tabs button.active {
		background: var(--wish-fill);
		color: var(--wish-on-fill);
	}
	.wish-board-lede,
	.wish-results {
		margin: 0;
		color: var(--ink-soft);
		font-size: 0.95rem;
		line-height: 1.6;
	}

	.wish-tools {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.75rem;
	}
	.wish-search {
		position: relative;
	}
	.wish-search svg {
		position: absolute;
		top: 50%;
		left: 0.95rem;
		width: 1.15rem;
		height: 1.15rem;
		transform: translateY(-50%);
		fill: none;
		stroke: var(--ink-soft);
		stroke-width: 2;
		stroke-linecap: round;
		pointer-events: none;
	}
	.wish-search input {
		width: 100%;
		min-height: 2.9rem;
		border: 1.5px solid var(--line-strong);
		border-radius: 999px;
		padding: 0 3rem 0 2.6rem;
		background: var(--surface);
		color: var(--ink);
		font: 400 1rem var(--font-sans);
	}
	.wish-search input::-webkit-search-cancel-button {
		display: none;
	}
	.wish-search input::placeholder {
		color: var(--muted);
	}
	.wish-search input:focus-visible {
		border-color: var(--wish-line);
		outline: 0;
		box-shadow: 0 0 0 3px var(--brand-soft);
	}
	.wish-search button {
		position: absolute;
		top: 0;
		right: 0.1rem;
		width: 2.9rem;
		height: 2.9rem;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--ink-soft);
		font-size: 1.4rem;
		cursor: pointer;
	}
	.wish-sort {
		display: inline-flex;
		border: 1.5px solid var(--line-strong);
		border-radius: 999px;
		padding: 0.15rem;
		background: var(--surface);
	}
	.wish-sort:first-child {
		grid-column: 2;
	}
	.wish-sort button {
		min-height: 2.5rem;
		border: 0;
		border-radius: 999px;
		padding: 0 0.95rem;
		background: none;
		color: var(--ink-soft);
		font: 600 0.92rem var(--font-sans);
		white-space: nowrap;
		cursor: pointer;
	}
	.wish-sort button[aria-pressed='true'] {
		background: var(--wish-tint);
		color: var(--wish-text);
		font-weight: 700;
	}
	.wish-filter {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}
	.wish-filter button {
		min-height: 2.5rem;
		border: 1.5px solid var(--line-strong);
		border-radius: 999px;
		padding: 0 1rem;
		background: var(--surface);
		color: var(--ink);
		font: 600 0.92rem var(--font-sans);
		white-space: nowrap;
		cursor: pointer;
	}
	.wish-filter button:hover {
		border-color: var(--wish-line);
	}
	.wish-filter button[aria-pressed='true'] {
		border-color: var(--wish-fill);
		background: var(--wish-fill);
		color: var(--wish-on-fill);
	}
	.wish-sort-error {
		grid-column: 1 / -1;
	}

	.wish-list {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.25rem;
		/* Room for the cards' offset shadow. */
		padding-right: 0.4rem;
	}
	.wish-list:global(.is-masonry) {
		grid-auto-rows: 4px;
		row-gap: 0;
		align-items: start;
	}
	.wish-state {
		display: grid;
		justify-items: center;
		gap: 0.4rem;
		border: 1.5px dashed var(--wish-line);
		border-radius: 1.1rem;
		padding: clamp(2rem, 6vw, 3.5rem) 1.5rem;
		background: var(--surface);
		color: var(--ink-soft);
		line-height: 1.65;
		text-align: center;
	}
	.wish-state strong {
		color: var(--ink);
		font-size: 1.15rem;
	}
	.wish-state.is-error strong {
		color: var(--wish-error);
	}
	.wish-state-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}
	/* machine.svg is a 1366×768 slide; frame the machine itself (right two thirds). */
	.wish-state-art {
		width: 9rem;
		aspect-ratio: 5 / 4;
		object-fit: cover;
		object-position: 100% 50%;
		margin-bottom: 0.4rem;
	}
	.wish-retry {
		max-width: 100%;
		min-height: 2.75rem;
		margin-top: 0.75rem;
		border: 1.5px solid var(--wish-line);
		border-radius: 999px;
		padding: 0.4rem 1.25rem;
		background: var(--surface);
		color: var(--wish-text);
		font: 700 1rem var(--font-sans);
		overflow-wrap: anywhere;
		cursor: pointer;
	}
	.wish-retry:hover {
		background: var(--wish-tint);
	}
	.wish-retry.is-primary {
		border-color: var(--wish-fill);
		background: var(--wish-fill);
		color: var(--wish-on-fill);
	}
	.wish-retry:disabled {
		opacity: 0.6;
		cursor: progress;
	}
	.wish-more {
		display: grid;
		justify-items: center;
		margin-top: 0.75rem;
		text-align: center;
	}
	.wish-more-count {
		color: var(--ink-soft);
		font-size: 0.92rem;
	}
	.wish-more-error {
		margin-top: 0.5rem;
		color: var(--wish-error);
		font-size: 0.92rem;
	}
	:is(
		.wish-retry,
		.wish-tabs button,
		.wish-sort button,
		.wish-filter button,
		.wish-search button
	):focus-visible {
		outline: 3px solid var(--wish-line);
		outline-offset: 2px;
	}

	/* Loading: card-shaped placeholders hold the board's layout until wishes arrive. */
	.wish-skeleton {
		display: grid;
		align-content: start;
		gap: 0.8rem;
		min-height: 11rem;
		border: 2px solid var(--line-strong);
		border-radius: 1.1rem;
		padding: 1.35rem;
		box-shadow: 0.4rem 0.4rem 0 var(--wish-tint);
		background: var(--surface);
	}
	.wish-skeleton-bar {
		height: 1.05rem;
		border-radius: 999px;
		background: linear-gradient(
				90deg,
				var(--surface-3) 0%,
				var(--surface-2) 50%,
				var(--surface-3) 100%
			)
			0 0 / 200% 100%;
		animation: wish-shimmer 1.4s ease-in-out infinite;
	}
	.wish-skeleton-bar.is-chip {
		width: 3.5rem;
		height: 1.6rem;
	}
	.wish-skeleton-bar.is-title {
		width: 85%;
	}
	.wish-skeleton-bar.is-title-short {
		width: 55%;
	}
	.wish-skeleton-bar.is-action {
		width: 4.75rem;
		height: 2.4rem;
		margin-top: 0.4rem;
	}
	@keyframes wish-shimmer {
		to {
			background-position: -200% 0;
		}
	}

	/* The steps only join the sticky column where the form leaves room for all of them. */
	@media (max-width: 999px), (max-height: 1079px) {
		.wish-how {
			display: none;
		}
	}
	@media (max-width: 999px) {
		.wish-pool {
			grid-template-columns: minmax(0, 1fr);
		}
		.wish-side {
			position: static;
			max-height: none;
			overflow: visible;
		}
	}
	@media (max-width: 620px) {
		.wish-pool {
			gap: 1.75rem;
		}
		.wish-board-head img {
			width: 2.3rem;
		}
		.wish-tabs {
			width: 100%;
			margin-left: 0;
		}
		.wish-tabs button {
			flex: 1;
		}
		/* Search and sort share a row where the labels allow it (they wrap in English). */
		.wish-tools {
			display: flex;
			flex-wrap: wrap;
			gap: 0.65rem;
		}
		.wish-search {
			flex: 1 1 9.5rem;
		}
		.wish-sort {
			flex: 0 1 auto;
		}
		.wish-sort button {
			flex: 1;
			padding-inline: 0.75rem;
		}
		.wish-filter {
			flex: 0 0 100%;
			box-sizing: content-box;
			min-width: 0;
		}
		/* One swipeable row instead of two wrapped ones. */
		.wish-filter {
			flex-wrap: nowrap;
			margin-inline: calc(-1 * var(--gutter));
			padding: 3px var(--gutter);
			overflow-x: auto;
			scrollbar-width: none;
		}
		.wish-list {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.1rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.wish-skeleton-bar {
			animation: none;
		}
	}
</style>

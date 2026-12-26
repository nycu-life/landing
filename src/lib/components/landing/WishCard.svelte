<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { localeState } from '$lib/i18n.svelte';
	import { formatDateTime } from '$lib/typography';
	import type { Wish } from '$lib/wishes';
	import { categoryLabel, supportCountLabel } from './wish-labels';

	let {
		wish,
		now,
		isNew = false,
		error = '',
		onsupport
	}: {
		wish: Wish;
		now: number;
		isNew?: boolean;
		error?: string;
		onsupport: (wish: Wish) => void;
	} = $props();

	/** Longer details fold away; a sentence or two is quicker to read in place. */
	const SHORT_DETAIL = 60;
	const fulfilled = $derived(wish.status === 'fulfilled');
	const fulfilledOn = $derived(formatDate(wish.fulfilledAt));

	function formatDate(value: string | null | undefined) {
		const date = new Date(value ?? '');
		if (Number.isNaN(date.getTime())) return '';
		return formatDateTime(date, localeState.current, { dateStyle: 'medium' });
	}
	const postedAt = $derived.by(() => {
		const timestamp = Date.parse(wish.createdAt);
		if (!Number.isFinite(timestamp)) return m.wish_time_just_now();
		const minutes = Math.floor(Math.max(0, now - timestamp) / 60_000);
		if (minutes < 1) return m.wish_time_just_now();
		if (minutes < 60)
			return minutes === 1 ? m.wish_time_minute() : m.wish_time_minutes({ count: minutes });
		const hours = Math.floor(minutes / 60);
		if (hours < 24) return hours === 1 ? m.wish_time_hour() : m.wish_time_hours({ count: hours });
		const days = Math.floor(hours / 24);
		if (days < 7) return days === 1 ? m.wish_time_day() : m.wish_time_days({ count: days });
		const weeks = Math.floor(days / 7);
		if (weeks < 5) return weeks === 1 ? m.wish_time_week() : m.wish_time_weeks({ count: weeks });
		// "17 weeks ago" needs arithmetic; a date does not.
		return formatDate(wish.createdAt);
	});
</script>

<article class="wish-card" class:is-new={isNew} class:is-fulfilled={fulfilled}>
	<div class="wish-card-meta">
		<span class="wish-card-category" data-category={wish.category}
			>{categoryLabel(wish.category)}</span
		>
		{#if fulfilled}
			<span class="wish-card-badge"
				><span aria-hidden="true">✓</span> {m.wish_fulfilled_badge()}</span
			>
		{:else}
			<time class="wish-card-time" datetime={wish.createdAt}>{postedAt}</time>
		{/if}
	</div>
	<h3 class="wish-card-title">{wish.title}</h3>
	{#if wish.detail.length > SHORT_DETAIL}
		<details class="wish-card-detail">
			<summary>
				<span class="wish-card-detail-show">{m.wish_card_detail_show()}</span>
				<span class="wish-card-detail-hide">{m.wish_card_detail_hide()}</span>
			</summary>
			<p>{wish.detail}</p>
		</details>
	{:else if wish.detail}
		<p class="wish-card-text">{wish.detail}</p>
	{/if}
	{#if wish.reply}
		<div class="wish-reply">
			<span class="wish-reply-label">
				<span class="wish-reply-mark" aria-hidden="true">N</span>
				{m.wish_reply_label()}
			</span>
			<p>{wish.reply}</p>
		</div>
	{/if}
	<div class="wish-card-actions">
		{#if fulfilled}
			<span class="wish-support-count">{supportCountLabel(wish.supportCount)}</span>
			{#if fulfilledOn}
				<time class="wish-card-fulfilled-on" datetime={wish.fulfilledAt}
					>{m.wish_fulfilled_on({ date: fulfilledOn })}</time
				>
			{/if}
		{:else}
			<button
				type="button"
				class="wish-support"
				class:supported={wish.supportedByMe}
				aria-pressed={wish.supportedByMe}
				aria-label={`${m.wish_support()}：${wish.title}，${wish.supportCount}`}
				onclick={() => onsupport(wish)}>{wish.supportedByMe ? '✓ ' : ''}+1</button
			>
			<span class="wish-support-count">{supportCountLabel(wish.supportCount)}</span>
		{/if}
	</div>
	{#if error}<p class="wish-card-error" role="alert">{error}</p>{/if}
</article>

<style>
	.wish-card {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
		/* A plain outline with an offset shadow echoes the designer's sketch frame but keeps
		   its corners and stroke whatever height a reply gives it. */
		border: 2px solid var(--wish-outline);
		border-radius: 1.1rem;
		padding: 1.25rem 1.35rem 1.15rem;
		background: var(--surface);
		box-shadow: 0.4rem 0.4rem 0 var(--wish-shadow);
		color: var(--ink);
	}
	.wish-card::before {
		content: '';
		position: absolute;
		top: -0.45rem;
		right: 1.4rem;
		width: 2rem;
		height: 0.7rem;
		border: 1px solid var(--wish-tape-line);
		background: var(--wish-tape);
		transform: rotate(35deg);
		pointer-events: none;
	}
	.wish-card.is-new {
		animation: wish-in 0.45s var(--ease-out);
	}
	.wish-card-meta,
	.wish-card-actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.65rem;
	}
	.wish-card-category {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 1.9rem;
		border: 1.5px solid var(--wish-line);
		border-radius: 0.6rem;
		padding: 0.15rem 0.65rem;
		color: var(--wish-text);
		font-size: 0.85rem;
		font-weight: 700;
	}
	.wish-card-category::before {
		content: '✦';
		line-height: 1;
	}
	.wish-card-category[data-category='life']::before {
		content: '♡';
	}
	.wish-card-category[data-category='transport']::before {
		content: '▣';
	}
	.wish-card-category[data-category='learning']::before {
		content: '▤';
	}
	.wish-card-category[data-category='space']::before {
		content: '⌂';
	}
	.wish-card-time,
	.wish-support-count,
	.wish-card-fulfilled-on {
		color: var(--ink-soft);
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}
	.wish-card-time,
	.wish-card-fulfilled-on {
		margin-left: auto;
		padding-right: 0.35rem;
		white-space: nowrap;
	}
	.wish-card-title {
		margin: 0;
		font-size: 1.12rem;
		font-weight: 700;
		line-height: 1.5;
		overflow-wrap: anywhere;
		text-wrap: pretty;
	}
	.wish-card-text,
	.wish-card-detail p,
	.wish-reply p {
		margin: 0;
		color: var(--ink-soft);
		font-size: 0.95rem;
		line-height: 1.65;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.wish-card-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		border-radius: 999px;
		padding: 0.25rem 0.7rem;
		background: var(--wish-ok);
		color: var(--surface);
		font-size: 0.82rem;
		font-weight: 700;
		white-space: nowrap;
	}
	.wish-card-detail summary {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 2.75rem;
		margin-block: -0.6rem;
		padding-right: 0.75rem;
		color: var(--wish-text);
		font-size: 0.92rem;
		font-weight: 700;
		cursor: pointer;
		list-style: none;
	}
	.wish-card-detail summary::-webkit-details-marker {
		display: none;
	}
	.wish-card-detail summary::after {
		content: '';
		width: 0.42rem;
		height: 0.42rem;
		border-right: 1.5px solid currentColor;
		border-bottom: 1.5px solid currentColor;
		transform: translateY(-0.12rem) rotate(45deg);
		transition: transform 0.15s ease;
	}
	.wish-card-detail[open] summary::after {
		transform: translateY(0.1rem) rotate(-135deg);
	}
	.wish-card-detail summary:hover {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	.wish-card-detail-hide,
	.wish-card-detail[open] .wish-card-detail-show {
		display: none;
	}
	.wish-card-detail[open] .wish-card-detail-hide {
		display: inline;
	}
	.wish-reply {
		display: grid;
		gap: 0.35rem;
		border-left: 3px solid var(--wish-line);
		border-radius: 0.3rem 0.8rem 0.8rem 0.3rem;
		padding: 0.7rem 0.9rem 0.75rem;
		background: var(--wish-tint);
	}
	.wish-reply p {
		color: var(--ink);
	}
	.wish-reply-label {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		color: var(--wish-text);
		font-size: 0.82rem;
		font-weight: 750;
	}
	.wish-reply-mark {
		display: inline-grid;
		place-items: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 50%;
		background: var(--wish-fill);
		color: var(--wish-on-fill);
		font-size: 0.7rem;
		font-weight: 800;
	}
	.wish-card-actions {
		justify-content: flex-start;
		margin-top: auto;
	}
	.wish-card.is-fulfilled .wish-card-actions {
		min-height: 2rem;
	}
	/* The designer's cut-corner +1 sticker, drawn in CSS so its label is live text. */
	.wish-support {
		min-width: 4.75rem;
		min-height: 2.75rem;
		border: 2px solid var(--wish-line);
		border-radius: 0.75rem 0.55rem 0.8rem 0.6rem;
		padding: 0 1rem;
		background: var(--surface);
		color: var(--wish-text);
		font: 750 1.05rem var(--font-sans);
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			color 0.15s ease,
			transform 0.15s ease;
	}
	.wish-support:hover {
		background: var(--wish-tint);
	}
	.wish-support:active {
		transform: scale(0.96);
	}
	.wish-support.supported {
		border-color: var(--wish-fill);
		background: var(--wish-fill);
		color: var(--wish-on-fill);
	}
	.wish-support:focus-visible,
	.wish-card-detail summary:focus-visible {
		outline: 3px solid var(--wish-line);
		outline-offset: 2px;
	}
	.wish-card-error {
		margin: 0;
		color: var(--wish-error);
		font-size: 0.92rem;
		font-weight: 650;
	}
	@keyframes wish-in {
		from {
			opacity: 0;
			transform: translateY(-0.4rem);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.wish-card.is-new {
			animation: none;
		}
		.wish-support,
		.wish-card-detail summary::after {
			transition: none;
		}
	}
</style>

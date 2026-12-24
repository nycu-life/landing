<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { APP_STORE_URL, GOOGLE_PLAY_URL } from '$lib/content/landing';
	import SiteFooter from '$lib/components/landing/SiteFooter.svelte';
	import { useSiteMessages } from '$lib/site/view';
	const m = useSiteMessages();

	onMount(() => {
		// iPadOS desktop mode shares the Mac user agent, but supports multitouch.
		if (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1) {
			location.replace(APP_STORE_URL);
		}
	});
</script>

<svelte:head>
	<title>{m.install_title()} · NYCU LIFE</title>
	<meta name="description" content={m.install_description()} />
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="install-page" aria-labelledby="install-title">
	<div class="install-card">
		<div class="intro">
			<img class="app-icon" src="{base}/apple-touch-icon.png" alt="" />
			<h1 id="install-title">{m.install_title()}</h1>
			<p class="description">{m.install_description()}</p>
			<div class="stores">
				<a
					href={GOOGLE_PLAY_URL}
					data-analytics-event="app_download_click"
					data-analytics-source="install"
					data-analytics-platform="android"
				>
					<span class="platform">Android</span>
					<strong>Google Play <span aria-hidden="true">↗</span></strong>
				</a>
				<a
					href={APP_STORE_URL}
					data-analytics-event="app_download_click"
					data-analytics-source="install"
					data-analytics-platform="ios"
				>
					<span class="platform">iPhone / iPad</span>
					<strong>App Store <span aria-hidden="true">↗</span></strong>
				</a>
			</div>
			<a class="home-link" href="{base}/">← {m.install_home()}</a>
		</div>
		<!-- Computers cannot install the app: hand this page over to the phone. -->
		<aside class="scan">
			<img src="{base}/install-qr.svg" alt={m.install_scan_alt()} width="200" height="200" />
			<h2>{m.install_scan_title()}</h2>
			<p>{m.install_scan_body()}</p>
		</aside>
	</div>
</section>
<SiteFooter />

<style>
	.install-page {
		display: grid;
		align-items: center;
		min-height: calc(100svh - 4.75rem);
		padding: clamp(1.5rem, 5vw, 4rem) var(--gutter);
		background: radial-gradient(ellipse at 50% 20%, var(--brand-soft), transparent 65%);
	}
	.install-card {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
		width: min(100%, 58rem);
		margin-inline: auto;
		border: 1px solid var(--line);
		border-radius: 2rem;
		background: var(--surface);
		color: var(--ink);
		overflow: hidden;
	}
	.intro {
		padding: clamp(1.5rem, 4.5vw, 3.5rem);
	}
	.app-icon {
		width: 4.5rem;
		height: 4.5rem;
		border-radius: 1.1rem;
	}
	h1 {
		margin: 1.25rem 0 0.6rem;
		font-size: clamp(1.9rem, 4vw, 2.75rem);
		font-weight: 750;
		line-height: 1.2;
		letter-spacing: -0.02em;
	}
	.description {
		max-width: 30rem;
		margin: 0;
		color: var(--ink-soft);
		line-height: 1.75;
	}
	.stores {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.85rem;
		margin: 1.75rem 0 1rem;
	}
	.stores a {
		display: grid;
		gap: 0.3rem;
		padding: 1rem 1.15rem;
		border-radius: 1rem;
		background: var(--brand);
		color: var(--surface);
	}
	.stores a:hover {
		filter: brightness(1.08);
	}
	.platform {
		font-size: 0.85rem;
	}
	strong {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		font-size: 1.1rem;
	}
	.home-link {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--brand);
		font-weight: 650;
	}
	.scan {
		display: grid;
		align-content: center;
		justify-items: center;
		padding: clamp(1.5rem, 3vw, 2.5rem);
		border-left: 1px solid var(--line);
		background: var(--surface-2);
		text-align: center;
	}
	.scan img {
		width: min(100%, 12.5rem);
		height: auto;
		border: 1px solid var(--line);
		border-radius: 1rem;
	}
	.scan h2 {
		margin: 1.1rem 0 0.3rem;
		font-size: 1.15rem;
		font-weight: 700;
	}
	.scan p {
		max-width: 17rem;
		margin: 0;
		color: var(--ink-soft);
		font-size: 0.95rem;
		line-height: 1.65;
	}
	a:focus-visible {
		outline: 3px solid var(--ink);
		outline-offset: 3px;
	}
	/* A phone does not scan itself. */
	@media (max-width: 767px) {
		.install-page {
			align-items: start;
		}
		.install-card {
			grid-template-columns: 1fr;
		}
		.scan {
			display: none;
		}
		.stores {
			grid-template-columns: 1fr;
		}
	}
</style>

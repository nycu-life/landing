import { expect, test, type Page } from '@playwright/test';

test.skip(!process.env.GHOST_THEME_TEST_URL, 'Requires the disposable native Ghost fixture.');

test('Ghost serves readable home content without JavaScript', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto(process.env.GHOST_THEME_TEST_URL!);
	await expect(page.locator('.hero-copy h1')).toContainText('NYCU LIFE');
	// The opening stays focused on the artwork, with editable copy available to screen readers.
	await expect(page.locator('.hero-copy')).toHaveClass(/sr-only/);
	await expect(page.locator('.hero-actions')).toHaveCount(0);
	await expect(page.locator('.product-copy')).toHaveCount(4);
	// Visible is not enough: stacked in one place they would still count as visible.
	let bottom = 0;
	for (const product of await page.locator('.product-copy').all()) {
		await expect(product).toBeVisible();
		const box = (await product.boundingBox())!;
		expect(box.y).toBeGreaterThanOrEqual(bottom);
		bottom = box.y + box.height;
	}
	await expect(page.locator('.product-dots')).toBeHidden();
	await expect(page.locator('.product-demo .arrow').first()).toBeHidden();
	await page.locator('#faq details').last().locator('summary').click();
	await expect(page.locator('#faq details').last().locator('.faq-answer a')).toHaveAttribute(
		'href',
		/\/wishpool\/$/
	);
	await context.close();
});

test('initial About deep link survives late iframe loading', async ({ page }) => {
	await page.route('https://www.youtube-nocookie.com/embed/**', async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 1400));
		await route.fulfill({
			contentType: 'text/html',
			body: '<!doctype html><title>Delayed film</title>'
		});
	});
	await page.goto('/?motion=on#about');
	await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
	await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-step-name', 'about');
	await expect(page.locator('.prototype-story')).toHaveAttribute(
		'data-about-film-should-play',
		'true'
	);
});

test('hero copy stays visually hidden before and after the first scroll', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 1000 });
	await page.goto('/?motion=on#hero');
	await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
	const copy = page.locator('.hero-copy');
	const expectClippedCopy = async () => {
		const bounds = await copy.boundingBox();
		expect(bounds).not.toBeNull();
		expect(bounds!.width).toBeLessThanOrEqual(1);
		expect(bounds!.height).toBeLessThanOrEqual(1);
	};
	await expectClippedCopy();
	await page.mouse.wheel(0, 40);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
	await expectClippedCopy();
	await expect(page.locator('.hero-actions')).toHaveCount(0);
});

test('film autoplays muted and preserves viewer pause and mute after page input', async ({
	page
}) => {
	test.setTimeout(60000);
	await page.goto('/?motion=on#about');
	const frame = page.frameLocator('.team-film iframe');
	const video = frame.locator('video');
	await expect
		.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0), {
			timeout: 30000
		})
		.toBe(true);
	await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
	await page.getByRole('button', { name: '開啟聲音', exact: true }).click();
	await expect
		.poll(() => video.evaluate((v: HTMLVideoElement) => !v.muted && !v.paused && v.volume > 0))
		.toBe(true);
	await expect(page.locator('.film-sound')).toBeHidden();
	await frame.getByRole('button', { name: /^(Mute(?: \(m\))?|靜音.*)$/ }).click();
	await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
	// Pause the real media element; startup retries must not resume it.
	await video.evaluate((v: HTMLVideoElement) => v.pause());
	await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
	await expect(page.locator('.prototype-story')).toHaveAttribute(
		'data-about-film-retrying',
		'false'
	);
	await page.locator('.about-copy h2').click();
	await page.keyboard.press('Shift');
	await page.waitForTimeout(1300);
	expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
	expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
});

test('vertical gestures step through products and release to the next chapter', async ({
	page
}) => {
	await page.goto('/?motion=on#products');
	await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
	const top = await page.evaluate(() => scrollY);
	await page.mouse.move(600, 450);
	for (let index = 1; index < 4; index++) {
		await page.mouse.wheel(0, 100);
		await expect(page.locator(`[data-product-index="${index}"]`)).toBeVisible();
		await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-animating', 'false');
		expect(await page.evaluate(() => scrollY)).toBe(top);
	}
	// At the final product the gesture releases the lock; following scroll reaches FAQ.
	await page.mouse.wheel(0, 100);
	await page.mouse.wheel(0, 1500);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top);
});

test('all products keep the same phone size and center the development sticker', async ({
	page
}) => {
	test.setTimeout(90000);
	for (const viewport of [
		{ width: 1440, height: 900 },
		{ width: 768, height: 1024 },
		{ width: 412, height: 778 },
		{ width: 390, height: 844 },
		{ width: 320, height: 568 }
	]) {
		await page.setViewportSize(viewport);
		for (const prefix of ['', '/en']) {
			await page.goto(`${prefix}/?motion=on#products`);
			await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
			await page.evaluate(() => document.fonts.ready);
			const sizes = [];
			for (let index = 0; index < 4; index++) {
				await page.locator(`[data-select-product="${index}"]`).click();
				await page
					.locator(`[data-product-index="${index}"]`)
					.evaluate((element) =>
						Promise.all(element.getAnimations().map((animation) => animation.finished))
					);

				const box = await page.locator('.device-phone').boundingBox();
				if (!box) throw new Error('Missing phone');
				sizes.push(box);
			}
			for (const box of sizes) {
				expect
					.soft(Math.abs(box.width - sizes[0].width), `${viewport.width}/${prefix} phone width`)
					.toBeLessThan(1);
				expect
					.soft(Math.abs(box.height - sizes[0].height), `${viewport.width}/${prefix} phone height`)
					.toBeLessThan(1);
			}
			if (process.env.VISUAL_AUDIT_SCREENSHOTS) {
				await page.screenshot({
					path: `${process.env.VISUAL_AUDIT_SCREENSHOTS}/maps-${viewport.width}-${prefix ? 'en' : 'zh-tw'}.png`,
					animations: 'disabled'
				});
			}
			if (viewport.width <= 900) {
				const delta = await page.locator('[data-product-index="3"]').evaluate((copy) => {
					const sticker = copy
						.querySelector('.native-product-content > p:last-of-type')!
						.getBoundingClientRect();
					const parent = copy.getBoundingClientRect();
					return Math.abs(sticker.x + sticker.width / 2 - parent.x - parent.width / 2);
				});
				expect.soft(delta, `${viewport.width}/${prefix} centered sticker`).toBeLessThan(1);
			}
		}
	}
});

test('About retains vision cards, film, milestone path and wish hand-off in both locales', async ({
	page
}) => {
	for (const prefix of ['', '/en']) {
		await page.goto(`${prefix}/about/`);
		await expect(page.locator('.about-head h1')).toBeVisible();
		await expect(page.locator('.vision-card')).toHaveCount(3);
		await expect(page.locator('.film-frame iframe')).toHaveAttribute('src', /youtube-nocookie/);
		await expect(page.locator('.milestone')).toHaveCount(5);
		await page.locator('.milestone-section').scrollIntoViewIfNeeded();
		await expect(page.locator('.milestone-section')).toHaveClass(/drawn/);
		await expect(page.locator('.about-wish-link')).toHaveAttribute('href', '/wishpool/');
	}
});

test('products retain multiple screenshots, dark variants and accessible controls', async ({
	page
}) => {
	await page.goto('/#products');
	await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
	const firstScreens = page.locator('[data-product-image="0"]');
	await expect(firstScreens.locator('[data-appearance="light"]')).toHaveCount(4);
	await expect(firstScreens.locator('[data-appearance="dark"]')).toHaveCount(4);
	await page.locator('.theme-toggle:visible').click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await expect(firstScreens.locator('[data-appearance="dark"].active')).toBeVisible();
	await page.locator('[data-product-direction="1"]').click();
	await expect(page.locator('[data-product-index="1"]')).toBeVisible();
	await expect(page.locator('[data-product-index="0"]')).toBeHidden();
	await expect(page.locator('[data-select-product="1"]')).toHaveAttribute('aria-pressed', 'true');
	await page.locator('[data-select-product="3"]').click();
	await expect(page.locator('[data-product-index="3"]')).toBeVisible();
});

test('each FAQ opens natively and remains reachable in the phone notebook', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/en/#faq');
	await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
	for (const details of await page.locator('.faq-item').all()) {
		const question = details.locator('summary');
		await question.scrollIntoViewIfNeeded();
		if (!(await details.evaluate((e) => (e as HTMLDetailsElement).open))) await question.click();
		await expect(details).toHaveAttribute('open', '');
		await expect(details.locator('.faq-answer')).toBeVisible();
	}
	await expect(page.locator('.faq-item[open]')).toHaveCount(1);
});

test('locale links keep the current chapter across same-page navigation and Back', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/?motion=on');
	await page.locator('.skip-story').click();
	const english = page.locator('#topbar-menu [data-locale-switch="en"]');
	await expect(english).toHaveAttribute('href', '/en/#about');
	await page.goto('/?motion=on#products');
	await expect(english).toHaveAttribute('href', '/en/#products');
	await page.goBack();
	await expect(english).toHaveAttribute('href', '/en/#about');
	await page.locator('.menu-toggle').click();
	await english.click();
	await expect(page).toHaveURL(/\/en\/#about$/);
});

test('mobile menu provides locale and appearance controls', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	await page.locator('.menu-toggle').click();
	await page.locator('#topbar-menu .theme-toggle').click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await page.locator('#topbar-menu [data-locale-switch="en"]').click();
	await expect(page).toHaveURL(/\/en\//);
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('native pages and articles have a title, correct status and bounded content', async ({
	page
}) => {
	for (const route of [
		'/about/',
		'/en/about/',
		'/devlog/',
		'/comics/',
		'/comics/ep-01/',
		'/news/'
	]) {
		const response = await page.goto(route);
		expect(response?.status(), route).toBe(200);
		await expect(page.locator('main h1'), route).toBeVisible();
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
			route
		).toBe(0);
	}
	const missing = await page.goto('/does-not-exist-native-test/');
	expect(missing?.status()).toBe(404);
});

test('reading pages link their sections, keep neighbours in the collection and name tags', async ({
	page
}) => {
	await page.goto('/devlog/');
	const tabs = page.locator('.reading-tabs');
	await expect(tabs.locator('[aria-current="page"]')).toHaveText('開發日誌');
	await expect(tabs.getByRole('link', { name: '最新消息' })).toHaveAttribute('href', '/news/');
	await page.locator('.native-post-card a').first().click();
	await expect(page.locator('.article-back')).toHaveAttribute('href', '/devlog/');
	for (const link of await page.locator('.post-nav-link').all())
		expect(await link.getAttribute('href')).toMatch(/\/devlog\//);
	const tag = page.locator('.article-tag').first();
	const name = await tag.innerText();
	await tag.click();
	await expect(page.locator('main h1')).toHaveText(name);
});

test('Escape only moves focus while the phone menu is open', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/news/');
	const toggle = page.locator('.menu-toggle');
	await page.keyboard.press('Escape');
	await expect(toggle).not.toBeFocused();
	await toggle.click();
	await expect(toggle).toHaveAttribute('aria-expanded', 'true');
	await page.keyboard.press('Escape');
	await expect(page.locator('#topbar-menu')).toBeHidden();
	await expect(toggle).toBeFocused();
});

test('the menu marks only the home chapter on screen', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	const current = page.locator('.topbar-nav [aria-current]');
	await page.goto('/?motion=on');
	await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
	await expect(current).toHaveCount(0);
	await page.locator('.topbar-nav').getByRole('link', { name: 'FAQ' }).click();
	await expect(current).toHaveText('FAQ');
	await expect(page.locator('.topbar-controls [data-locale-switch="en"]')).toHaveAttribute(
		'href',
		'/en/#faq'
	);
	await page.goto('/news/');
	await expect(current).toHaveText('最新消息');
});

test('the opening is artwork only, whole on phones and laptops', async ({ page }) => {
	for (const size of [
		{ width: 390, height: 844 },
		{ width: 1440, height: 900 }
	])
		for (const path of ['/', '/en/', '/?motion=on', '/en/?motion=on']) {
			const label = `${path} ${size.width}`;
			await page.setViewportSize(size);
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await page.goto(path);
			await expect(page.locator('.scroll-hint')).toBeHidden();
			await expect(page.locator('.hero-copy')).toHaveClass(/sr-only/);
			// The story clips sideways overflow, so page width alone cannot reveal a cut machine.
			const box = (await page.locator('.gacha-machine').boundingBox())!;
			expect.soft(box.x, label).toBeGreaterThanOrEqual(0);
			expect.soft(box.x + box.width, label).toBeLessThanOrEqual(size.width);
		}
});

test('sticker buttons stay legible in both appearances', async ({ page }) => {
	for (const theme of ['light', 'dark']) {
		await page.addInitScript((value) => localStorage.setItem('nycu-life-theme', value), theme);
		await page.goto('/products/');
		await expect(page.locator('.product-entry-body > p a').first()).toHaveCSS(
			'color',
			'rgb(255, 255, 255)'
		);
	}
});

test('closed openings fold to one line each and open on request', async ({ page }) => {
	await page.goto('/?motion=on#join');
	await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
	const toggle = page.locator('.join-toggle');
	const detail = page.locator('.join-card-desc > p:nth-child(3)').first();
	await expect(page.locator('.join-news')).toHaveAttribute('href', '/news/');
	await expect(detail).toBeHidden();
	await toggle.click();
	await expect(toggle).toHaveAttribute('aria-expanded', 'true');
	await expect(detail).toBeVisible();
});

test('the English machine speaks English', async ({ page, request }) => {
	await page.goto('/en/');
	const art = await page.locator('.gacha-machine source').first().getAttribute('srcset');
	expect(art).toContain('gacha-mobile-en.svg');
	const svg = await (await request.get(art!)).text();
	expect(svg).toContain('Endless notices');
	expect(svg).toContain('Missing buses');
});

test('expanded openings stay inside the pinned stage on wide screens', async ({ page }) => {
	test.setTimeout(60000);
	for (const size of [
		{ width: 768, height: 1024 },
		{ width: 1280, height: 720 }
	])
		for (const prefix of ['', '/en']) {
			const label = `${size.width}${prefix}`;
			await page.setViewportSize(size);
			await page.goto(`${prefix}/?motion=on#join`);
			await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
			await page.locator('.join-toggle').click();
			// The same cards are always open while recruiting.
			if (size.width === 768)
				await page
					.locator('#join')
					.evaluate((scene: HTMLElement) => (scene.dataset.recruiting = 'open'));
			const reach = await page.locator('#join').evaluate((scene) => {
				const stage = scene.closest('.story-stage')!.getBoundingClientRect();
				const list = scene.querySelector('.join-cards')!;
				const box = list.getBoundingClientRect();
				const scrolls = /auto|scroll/.test(getComputedStyle(list).overflowY);
				const head = scene.querySelector('.join-head')!.getBoundingClientRect();
				const last = list.lastElementChild!.getBoundingClientRect();
				return {
					head: Math.round(head.top - stage.top),
					bottom: Math.round(
						stage.bottom - (scrolls ? box.bottom : Math.max(box.bottom, last.bottom))
					)
				};
			});
			expect.soft(reach.head, `${label}: heading`).toBeGreaterThanOrEqual(-1);
			expect.soft(reach.bottom, `${label}: last card`).toBeGreaterThanOrEqual(-1);
		}
});

// Real gestures: `scrollTo` would skip the hand-over between a chapter and the page.
const swiper = async (page: Page) => {
	const client = await page.context().newCDPSession(page);
	const { width, height } = page.viewportSize()!;
	return async (distance: number) => {
		await client.send('Input.synthesizeScrollGesture', {
			x: width / 2,
			y: height * 0.6,
			yDistance: -distance,
			speed: 1200,
			gestureSourceType: 'touch'
		});
		await page.waitForTimeout(150);
	};
};
const footerInView = (page: Page) =>
	page
		.locator('#prototype-footer')
		.evaluate((footer) => footer.getBoundingClientRect().top < innerHeight);

for (const size of [
	{ width: 375, height: 553 },
	{ width: 360, height: 640 },
	{ width: 390, height: 664 }
])
	for (const prefix of ['', '/en'])
		test(`openings are complete on a ${size.width}×${size.height} phone${prefix}`, async ({
			browser
		}) => {
			test.setTimeout(60000);
			const context = await browser.newContext({ viewport: size, isMobile: true, hasTouch: true });
			const page = await context.newPage();
			for (const opened of [false, true]) {
				await page.goto('about:blank');
				await page.goto(`${process.env.GHOST_THEME_TEST_URL}${prefix}/?motion=on#join`);
				await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
				if (opened) await page.locator('.join-toggle').click();
				const label = opened ? 'open' : 'folded';
				const bar = (await page.locator('.topbar').boundingBox())!.height;
				const eyebrow = (await page.locator('#join .eyebrow').boundingBox())!;
				expect.soft(eyebrow.y, `${label}: starts below the header`).toBeGreaterThanOrEqual(bar);
				const head = (await page.locator('#join .join-head').boundingBox())!;
				const cards = (await page.locator('#join .join-cards').boundingBox())!;
				expect
					.soft(cards.y, `${label}: cards start below the heading`)
					.toBeGreaterThanOrEqual(head.y + head.height);

				const swipe = await swiper(page);
				const strip = page.locator('#join .join-cards');
				if (opened) {
					const client = await context.newCDPSession(page);
					// Bring the horizontal strip on screen before swiping across it.
					while ((await strip.boundingBox())!.y > size.height - 60) await swipe(90);
					const y = Math.round((await strip.boundingBox())!.y + 40);
					for (let i = 1; i < (await strip.locator('.join-card').count()); i++) {
						await client.send('Input.synthesizeScrollGesture', {
							x: size.width * 0.9,
							y,
							xDistance: -size.width * 0.8,
							speed: 1000,
							gestureSourceType: 'touch'
						});
					}
				}
				let lastSeen = false;
				let reachedFooter = false;
				for (let i = 0; i < 25 && !reachedFooter; i += 1) {
					lastSeen ||= await page
						.locator('#join .join-card')
						.last()
						.evaluate((card) => {
							const box = card.getBoundingClientRect();
							const bar = document.querySelector('.topbar')!.getBoundingClientRect();
							return (
								box.left >= -1 &&
								box.right <= innerWidth + 1 &&
								box.top >= bar.bottom - 1 &&
								box.bottom <= innerHeight + 1
							);
						});
					await swipe(110);
					reachedFooter = await footerInView(page);
				}
				expect.soft(lastSeen, `${label}: last card comes fully into view`).toBe(true);
				expect.soft(reachedFooter, `${label}: scrolling goes on to the footer`).toBe(true);

				// Coming back through the menu starts at the heading again.
				await page.locator('.menu-toggle').click();
				await page.locator('#topbar-menu .nav a[href$="#join"]').first().click();
				await expect(page.locator('.prototype-story')).toHaveAttribute(
					'data-story-step-name',
					'join'
				);
				const again = (await page.locator('#join .eyebrow').boundingBox())!;
				expect
					.soft(again.y, `${label}: menu link starts below the header`)
					.toBeGreaterThanOrEqual(bar);
			}
			await context.close();
		});

test('the FAQ hands the wheel and the thumb on to the page', async ({ browser }) => {
	test.setTimeout(60000);
	const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
	await desktop.goto(`${process.env.GHOST_THEME_TEST_URL}/?motion=on#faq`);
	const story = desktop.locator('.prototype-story');
	await expect(story).toHaveAttribute('data-story-ready', 'true');
	await desktop.mouse.move(720, 450);
	for (let i = 0; i < 45 && !(await footerInView(desktop)); i += 1) {
		await desktop.mouse.wheel(0, 120);
		await desktop.waitForTimeout(40);
	}
	expect(await footerInView(desktop), 'wheel over the notebook').toBe(true);
	await desktop.close();

	const context = await browser.newContext({
		viewport: { width: 360, height: 640 },
		isMobile: true,
		hasTouch: true
	});
	const phone = await context.newPage();
	await phone.goto(`${process.env.GHOST_THEME_TEST_URL}/en/?motion=on#faq`);
	await expect(phone.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
	const swipe = await swiper(phone);
	let lastSeen = false;
	for (let i = 0; i < 25 && !(await footerInView(phone)); i += 1) {
		// The pad is longer than this screen: its own scroll comes first, then the page's.
		lastSeen ||= await phone
			.locator('.faq-item summary')
			.last()
			.evaluate((question) => question.getBoundingClientRect().bottom <= innerHeight + 1);
		await swipe(220);
	}
	expect(lastSeen, 'last question comes into view').toBe(true);
	expect(await footerInView(phone), 'swipe on the pad').toBe(true);
	await context.close();
});

test('phones offer the download once: in the bar, or in the menu where the bar is full', async ({
	page
}) => {
	for (const [width, inBar] of [
		[390, true],
		[375, true],
		[360, false]
	] as const) {
		await page.setViewportSize({ width, height: 664 });
		await page.goto('/');
		await page.locator('.menu-toggle').click();
		await expect(page.locator('.download-link')).toBeVisible({ visible: inBar });
		await expect(page.locator('.menu-download')).toBeVisible({ visible: !inBar });
	}
});

test('an embed in first place keeps a normal column', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/news/');
	const first = page.locator('.news-item').first();
	await first.evaluate((item) => item.classList.add('news-item-social'));
	expect((await first.boundingBox())!.width).toBeGreaterThan(300);
});

test('the FAQ is written on the designer notebook at every size', async ({ page }) => {
	for (const size of [
		{ width: 360, height: 640 },
		{ width: 390, height: 844 },
		{ width: 768, height: 1024 },
		{ width: 1440, height: 900 }
	]) {
		await page.setViewportSize(size);
		await page.goto('/en/?motion=on#faq');
		await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
		const art = page.locator('.notebook-art');
		await expect(art).toBeVisible();
		await expect(art).toHaveAttribute('src', /faq-notebook\.svg/);
		const board = (await art.boundingBox())!;
		const text = (await page.locator('.faq-list').boundingBox())!;
		const label = `${size.width}`;
		// Uniform scaling only: the artwork is 1158.2 × 910, turned on phones and tablets.
		const ratio = Math.max(board.width, board.height) / Math.min(board.width, board.height);
		expect.soft(Math.abs(ratio - 1.2728), `${label}: proportions`).toBeLessThan(0.02);
		expect.soft(text.x, `${label}: text on screen`).toBeGreaterThanOrEqual(0);
		expect.soft(text.x + text.width, `${label}: text on screen`).toBeLessThanOrEqual(size.width);
		expect.soft(text.x, `${label}: text on the sheet`).toBeGreaterThan(board.x);
		expect.soft(text.y + text.height).toBeLessThan(board.y + board.height);
	}
});

for (const size of [
	{ width: 768, height: 600 },
	{ width: 932, height: 430 },
	{ width: 667, height: 375 }
])
	test(`the pinned product dots stay tappable at ${size.width}×${size.height}`, async ({
		page
	}) => {
		await page.setViewportSize(size);
		await page.goto('/en/?motion=on#products');
		await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
		await expect(page.locator('.product-tabs')).toHaveCount(0);
		const dots = page.locator('.product-dots button');
		await expect(dots).toHaveCount(4);
		for (const index of [1, 2, 3, 0]) {
			const dot = dots.nth(index);
			await expect(dot).toBeInViewport({ ratio: 1 });
			await dot.click();
			await expect(page.locator('.product-copy h2').nth(index)).toBeVisible();
			await expect(dot).toHaveAttribute('aria-pressed', 'true');
			await expect(
				page.locator('.product-copy').nth(index).locator('.native-product-content > p').last()
			).toBeInViewport({ ratio: 1 });
		}
	});

test('the last FAQ answer is readable on a pinned landscape phone', async ({ page }) => {
	await page.setViewportSize({ width: 667, height: 375 });
	await page.goto('/en/?motion=on#faq');
	await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-ready', 'true');
	const list = page.locator('.faq-list');
	await expect(list).toBeInViewport({ ratio: 1 });
	await list.locator('summary').last().click();
	await list.evaluate((el) => (el.scrollTop = el.scrollHeight));
	await expect(list.locator('.faq-answer a').last()).toBeInViewport({ ratio: 1 });
	await expect(page.locator('.prototype-story')).toHaveAttribute('data-story-step-name', 'faq');
});

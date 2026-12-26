import { expect, test, type Page } from '@playwright/test';

const adminWishes = [
	{
		id: '00000000-0000-4000-8000-000000000001',
		title: '請聯絡 0912345678 一起做專案',
		detail: '這則內容包含可能的私人資訊，需要先審核。',
		category: 'other',
		supportCount: 1,
		supportedByMe: false,
		createdAt: '2026-08-30T08:30:00Z'
	},
	{
		id: '00000000-0000-4000-8000-000000000002',
		title: '希望校車能顯示即時擁擠度',
		detail: '',
		category: 'transport',
		status: 'fulfilled',
		reply: '校車擁擠度已經在 App 的交通分頁上線，謝謝大家的 +1！',
		repliedAt: '2026-10-02T04:00:00Z',
		fulfilledAt: '2026-10-01T08:00:00Z',
		supportCount: 31,
		supportedByMe: false,
		createdAt: '2026-08-29T06:15:00Z'
	}
] as const;

test('signed-out administrators are sent to NYCU LIFE OAuth without a browser token field', async ({
	page
}) => {
	await page.route('**/api/wishes/auth/me', (route) =>
		route.fulfill({ json: { data: { authenticated: false } } })
	);

	await page.goto('/wishpool/admin/');
	await expect(page.getByRole('heading', { level: 1, name: '許願池管理' })).toBeVisible();
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
	await expect(page.getByRole('link', { name: '使用 NYCU LIFE 登入' })).toHaveAttribute(
		'href',
		'/api/wishes/auth/login'
	);
	await expect(page.locator('input[type="password"]')).toHaveCount(0);
	await expect(page.getByText('這個頁面不會看到或保存你的密碼')).toBeVisible();
});

test('OAuth session moderates, switches lists, and signs out without authorization headers', async ({
	page
}) => {
	const requests: Array<{
		method: string;
		path: string;
		authorization: string;
		body: string | null;
	}> = [];
	await page.route('**/api/wishes/auth/me', (route) =>
		route.fulfill({
			json: {
				data: {
					authenticated: true,
					user: { subject: 'authentik-user-id', name: '測試管理員' }
				}
			}
		})
	);
	await page.route('**/api/wishes/auth/logout', async (route) => {
		const request = route.request();
		requests.push({
			method: request.method(),
			path: new URL(request.url()).pathname,
			authorization: request.headers().authorization ?? '',
			body: request.postData()
		});
		await route.fulfill({ json: { data: { authenticated: false } } });
	});
	await page.route('**/api/wishes/admin**', async (route) => {
		const request = route.request();
		const url = new URL(request.url());
		requests.push({
			method: request.method(),
			path: `${url.pathname}${url.search}`,
			authorization: request.headers().authorization ?? '',
			body: request.postData()
		});
		if (request.method() === 'PATCH') {
			await route.fulfill({ json: { data: adminWishes[0] } });
			return;
		}
		const visibility = url.searchParams.get('visibility');
		await route.fulfill({
			json: { data: visibility === 'pending' ? adminWishes : [adminWishes[1]] }
		});
	});

	await page.goto('/wishpool/admin/');
	await expect(page.getByText('已登入許願池管理')).toBeVisible();
	await expect(page.getByText('測試管理員 / 由 NYCU LIFE SSO 驗證')).toBeVisible();
	await expect(page.getByText(adminWishes[0].title)).toBeVisible();
	await page
		.locator('.admin-card')
		.filter({ hasText: adminWishes[0].title })
		.getByRole('button', { name: '下架' })
		.click();
	await expect(page.getByText('願望已下架，不會再出現在公開許願池。')).toBeVisible();
	await expect(page.getByText(adminWishes[0].title)).toHaveCount(0);

	await page.getByRole('tab', { name: '公開中' }).click();
	await expect(page.getByText(adminWishes[1].title)).toBeVisible();
	await page.getByRole('button', { name: '登出' }).click();
	await expect(page.getByRole('link', { name: '使用 NYCU LIFE 登入' })).toBeVisible();

	expect(requests).toEqual(
		expect.arrayContaining([
			expect.objectContaining({
				method: 'GET',
				path: '/api/wishes/admin?visibility=pending',
				authorization: ''
			}),
			expect.objectContaining({
				method: 'PATCH',
				path: `/api/wishes/admin/${adminWishes[0].id}`,
				authorization: '',
				body: '{"visibility":"hidden"}'
			}),
			expect.objectContaining({
				method: 'POST',
				path: '/api/wishes/auth/logout',
				authorization: ''
			})
		])
	);
});

test('admins mark wishes fulfilled, reopen them, and write or clear the team reply', async ({
	page
}) => {
	const patches: string[] = [];
	const listPaths: string[] = [];
	let current = {
		...adminWishes[0],
		status: 'open',
		reply: '',
		repliedAt: null,
		fulfilledAt: null
	};
	await page.route('**/api/wishes/auth/me', (route) =>
		route.fulfill({
			json: {
				data: { authenticated: true, user: { subject: 'authentik-user-id', name: '測試管理員' } }
			}
		})
	);
	await page.route('**/api/wishes/admin**', async (route) => {
		const request = route.request();
		const url = new URL(request.url());
		if (request.method() === 'PATCH') {
			const body = request.postData() ?? '';
			patches.push(body);
			const update = JSON.parse(body) as { status?: string; reply?: string };
			current = {
				...current,
				...(update.status ? { status: update.status } : {}),
				...(update.reply !== undefined ? { reply: update.reply } : {})
			};
			await route.fulfill({ json: { data: current } });
			return;
		}
		listPaths.push(`${url.pathname}${url.search}`);
		const status = url.searchParams.get('status');
		await route.fulfill({
			json: { data: status === 'fulfilled' ? [adminWishes[1]] : [current] }
		});
	});

	await page.goto('/wishpool/admin/');
	const card = page.locator('.admin-card').filter({ hasText: adminWishes[0].title });
	// In the review queue, replying and status changes sit behind 「更多」.
	await card.getByText('更多', { exact: true }).click();
	await card.getByRole('button', { name: '撰寫回覆' }).click();
	await card.getByRole('textbox', { name: '團隊回覆' }).fill('  謝謝建議，我們會評估！  ');
	await expect(card.getByText('15 / 1000')).toBeVisible();
	await card.getByRole('button', { name: '儲存回覆' }).click();
	await expect(page.getByText('團隊回覆已儲存。')).toBeVisible();
	await expect(card.locator('.reply-preview')).toContainText('謝謝建議，我們會評估！');

	await card.getByRole('button', { name: '標記為已實現' }).click();
	await expect(page.getByText('已標記為已實現')).toBeVisible();
	await expect(card.getByText('✓ 已實現')).toBeVisible();
	// Reopening cannot restore the fulfilled date, so it asks first and offers no undo.
	page.once('dialog', (dialog) => dialog.dismiss());
	await card.getByRole('button', { name: '重新開啟' }).click();
	await expect(card.getByText('✓ 已實現')).toBeVisible();
	page.once('dialog', (dialog) => dialog.accept());
	await card.getByRole('button', { name: '重新開啟' }).click();
	await expect(page.getByText('願望已重新開啟。')).toBeVisible();
	await expect(page.getByRole('button', { name: '復原' })).toHaveCount(0);

	await card.getByRole('button', { name: '編輯回覆' }).click();
	await card.getByRole('button', { name: '清除回覆' }).click();
	await expect(page.getByText('團隊回覆已清除。')).toBeVisible();
	await expect(card.locator('.reply-preview')).toHaveCount(0);

	await page.getByRole('combobox', { name: '處理狀態' }).selectOption('fulfilled');
	await expect(page.getByText(adminWishes[1].title)).toBeVisible();
	await expect(page.getByText(adminWishes[0].title)).toHaveCount(0);

	expect(patches).toEqual([
		'{"reply":"謝謝建議，我們會評估！"}',
		'{"status":"fulfilled"}',
		'{"status":"open"}',
		'{"reply":""}'
	]);
	expect(listPaths).toEqual([
		'/api/wishes/admin?visibility=pending',
		'/api/wishes/admin?visibility=pending&status=fulfilled'
	]);
});

test('expired OAuth sessions fail closed and return to sign-in', async ({ page }) => {
	await page.route('**/api/wishes/auth/me', (route) =>
		route.fulfill({
			json: {
				data: {
					authenticated: true,
					user: { subject: 'authentik-user-id', name: '測試管理員' }
				}
			}
		})
	);
	await page.route('**/api/wishes/admin**', (route) =>
		route.fulfill({
			status: 401,
			json: { error: { message: 'admin authorization required' } }
		})
	);

	await page.goto('/wishpool/admin/');
	await expect(page.getByRole('alert')).toHaveText('登入已失效，請重新使用 NYCU LIFE 帳號登入。');
	await expect(page.getByRole('link', { name: '使用 NYCU LIFE 登入' })).toBeVisible();
	await expect(page.getByText('已登入許願池管理')).toHaveCount(0);
});

test('OAuth callback failures explain authorization denial without keeping the error in the URL', async ({
	page
}) => {
	await page.route('**/api/wishes/auth/me', (route) =>
		route.fulfill({ json: { data: { authenticated: false } } })
	);

	await page.goto('/wishpool/admin/?auth=denied');
	await expect(page.getByRole('alert')).toHaveText('NYCU LIFE 帳號沒有完成登入授權，請重新登入。');
	await expect(page).toHaveURL('/wishpool/admin/');
});

test('admin workspace stays readable in locale, appearance, and viewport matrix', async ({
	page
}) => {
	test.slow();
	await page.route('**/api/wishes/auth/me', (route) =>
		route.fulfill({
			json: {
				data: {
					authenticated: true,
					user: { subject: 'authentik-user-id', name: 'Matrix Admin' }
				}
			}
		})
	);
	await page.route('**/api/wishes/admin**', (route) =>
		route.fulfill({ json: { data: adminWishes } })
	);
	const screenshotDirectory = process.env.VISUAL_AUDIT_SCREENSHOTS;
	for (const viewport of [
		{ name: 'desktop', width: 1440, height: 900 },
		{ name: 'tablet', width: 768, height: 1024 },
		{ name: 'phone', width: 390, height: 844 }
	]) {
		await page.setViewportSize(viewport);
		for (const locale of ['zh-tw', 'en'] as const) {
			for (const theme of ['light', 'dark'] as const) {
				await page.goto('/wishpool/admin/');
				await page.evaluate(
					({ locale, theme }) => {
						document.cookie = `PARAGLIDE_LOCALE=${locale}; path=/`;
						localStorage.setItem('nycu-life-theme', theme);
					},
					{ locale, theme }
				);
				await page.reload();
				const workspace = page.locator('#wish-admin');
				await expect(workspace.locator('.admin-card')).toHaveCount(2);
				await page.evaluate(() => {
					document.documentElement.style.scrollBehavior = 'auto';
					window.scrollTo(0, 0);
				});
				await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
				const result = await workspace.evaluate((element) => {
					const bounds = element.getBoundingClientRect();
					const heading = element.querySelector('h1')?.getBoundingClientRect();
					const banner = document.querySelector('.topbar')?.getBoundingClientRect();
					return {
						centerOffset: Math.abs(bounds.left - (innerWidth - bounds.right)),
						clipped: Array.from(
							element.querySelectorAll<HTMLElement>(
								'.admin-toolbar, .admin-controls, .admin-card, .visibility-tabs'
							)
						).filter(
							(node) =>
								node.scrollWidth > node.clientWidth + 2 || node.scrollHeight > node.clientHeight + 2
						).length,
						headingObscured: Boolean(heading && banner && heading.top < banner.bottom - 2),
						overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
					};
				});
				const label = `${viewport.name}/${locale}/${theme}`;
				expect.soft(result.centerOffset, `${label}: centred page`).toBeLessThanOrEqual(1);
				expect.soft(result.clipped, `${label}: clipped controls`).toBe(0);
				expect.soft(result.headingObscured, `${label}: sticky header overlap`).toBe(false);
				expect.soft(result.overflow, `${label}: horizontal overflow`).toBe(0);
				if (screenshotDirectory) {
					await workspace.screenshot({
						path: `${screenshotDirectory}/wish-admin-${viewport.name}-${locale}-${theme}.png`,
						animations: 'disabled'
					});
				}
			}
		}
	}
});

const signIn = (page: Page) =>
	page.route('**/api/wishes/auth/me', (route) =>
		route.fulfill({
			json: {
				data: { authenticated: true, user: { subject: 'authentik-user-id', name: '測試管理員' } }
			}
		})
	);

test('a hidden wish can be put back where it was', async ({ page }) => {
	const patches: string[] = [];
	await signIn(page);
	await page.route('**/api/wishes/admin**', (route) => {
		if (route.request().method() !== 'PATCH') return route.fulfill({ json: { data: adminWishes } });
		patches.push(route.request().postData() ?? '');
		return route.fulfill({ json: { data: adminWishes[0] } });
	});
	await page.goto('/wishpool/admin/');
	const titles = page.locator('.admin-card h3');
	await expect(titles).toHaveText(adminWishes.map((wish) => wish.title));
	await page.locator('.admin-card').first().getByRole('button', { name: '下架' }).click();
	await expect(titles).toHaveText([adminWishes[1].title]);
	await page.getByRole('button', { name: '復原' }).click();
	await expect(titles).toHaveText(adminWishes.map((wish) => wish.title));
	await expect(page.getByRole('button', { name: '復原' })).toHaveCount(0);
	expect(patches).toEqual(['{"visibility":"hidden"}', '{"visibility":"pending"}']);
});

for (const switchTab of [false, true])
	test(`an unsaved reply survives an expired session (switch tabs: ${switchTab})`, async ({
		page
	}) => {
		let release!: () => void;
		const saving = new Promise<void>((resolve) => (release = resolve));
		await signIn(page);
		await page.route('**/api/wishes/admin**', async (route) => {
			if (route.request().method() === 'PATCH') await saving;
			return route.request().method() === 'PATCH'
				? route.fulfill({
						status: 401,
						json: { error: { message: 'admin authorization required' } }
					})
				: route.fulfill({ json: { data: adminWishes } });
		});
		await page.goto('/wishpool/admin/');
		await page.getByRole('tab', { name: '公開中' }).click();
		const card = page.locator('.admin-card').first();
		await card.getByRole('button', { name: /撰寫回覆|編輯回覆/ }).click();
		await card.getByRole('textbox', { name: '團隊回覆' }).fill('我們下週會公布時程。');
		await card.getByRole('button', { name: '儲存回覆' }).click();
		if (switchTab) {
			await page.getByRole('tab', { name: '待審核' }).click();
			await expect(page.getByRole('textbox', { name: '團隊回覆' })).toHaveCount(0);
		}
		release();
		await expect(page.getByRole('alert')).toContainText('登入已失效');
		await expect(page.getByText('寫到一半的回覆已保留')).toBeVisible();

		// Signing in again returns to this page in the same tab.
		await page.reload();
		await expect(page.getByRole('tab', { name: '公開中' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(page.getByRole('textbox', { name: '團隊回覆' })).toHaveValue(
			'我們下週會公布時程。'
		);
		expect(await page.evaluate(() => sessionStorage.getItem('nycu-wish-reply-draft'))).toBeNull();
	});

for (const timing of ['before', 'after'])
	test(`undo works when switching tabs ${timing} the save finishes`, async ({ page }) => {
		const patches: string[] = [];
		let release: (() => void) | undefined;
		const saved = new Promise<void>((resolve) => (release = resolve));
		let state = 'pending';
		await signIn(page);
		await page.route('**/api/wishes/admin**', async (route) => {
			const url = new URL(route.request().url());
			if (route.request().method() === 'PATCH') {
				patches.push(route.request().postData() ?? '');
				if (patches.length === 1) await saved;
				state = JSON.parse(patches.at(-1)!).visibility;
				return route.fulfill({ json: { data: adminWishes[0] } });
			}
			const list = url.searchParams.get('visibility');
			return route.fulfill({
				json: {
					data: list === state ? [adminWishes[0]] : list === 'published' ? [adminWishes[1]] : []
				}
			});
		});
		await page.goto('/wishpool/admin/');
		await page.getByRole('button', { name: '核准公開' }).click();
		if (timing === 'after') {
			release?.();
			await expect(page.getByRole('button', { name: '復原' })).toBeVisible();
		}
		await page.getByRole('tab', { name: '公開中' }).click();
		const titles = page.locator('.admin-card h3');
		if (timing === 'before') {
			await expect(titles).toHaveText([adminWishes[1].title]);
			release?.();
		}
		await expect(titles).toHaveText([adminWishes[0].title]);
		if (timing === 'after') await page.getByRole('button', { name: '重新整理' }).click();
		await page.getByRole('button', { name: '復原' }).click();
		await expect(titles).toHaveText([adminWishes[1].title]);
		expect(patches).toEqual(['{"visibility":"published"}', '{"visibility":"pending"}']);
	});

test('looking for a kept reply never overrides the admin or loses the text', async ({ page }) => {
	const key = 'nycu-wish-reply-draft';
	const kept = {
		id: adminWishes[0].id,
		text: '寫到一半的回覆',
		visibility: 'pending',
		status: 'all'
	};
	let release: (() => void) | undefined;
	const slow = new Promise<void>((resolve) => (release = resolve));
	let missing = false;
	await signIn(page);
	await page.addInitScript(({ key, kept }) => sessionStorage.setItem(key, JSON.stringify(kept)), {
		key,
		kept
	});
	await page.route('**/api/wishes/admin**', async (route) => {
		const list = new URL(route.request().url()).searchParams.get('visibility');
		if (missing) return route.fulfill({ json: { data: [] } });
		if (list === 'pending') await slow;
		return route.fulfill({
			json: {
				data: list === 'pending' ? [adminWishes[0]] : list === 'published' ? [adminWishes[1]] : []
			}
		});
	});
	// The admin moves on while the draft's list is still loading.
	await page.goto('/wishpool/admin/');
	await page.getByRole('tab', { name: '公開中' }).click();
	await expect(page.locator('.admin-card h3')).toHaveText([adminWishes[1].title]);
	release?.();
	await expect(page.getByRole('tab', { name: '公開中' })).toHaveAttribute('aria-selected', 'true');
	expect(await page.evaluate((k) => sessionStorage.getItem(k), key)).toContain(kept.text);
	await page.getByRole('tab', { name: '待審核' }).click();
	await expect(page.getByRole('textbox', { name: '團隊回覆' })).toHaveValue(kept.text);

	// Not found anywhere: say so and keep the text.
	missing = true;
	await page.reload();
	await expect(page.getByText('目前的清單裡找不到這則願望')).toContainText(kept.text);
	expect(await page.evaluate((k) => sessionStorage.getItem(k), key)).toContain(kept.text);
});

test('a refresh retires undo when another moderator changed the same reply', async ({ page }) => {
	await signIn(page);
	let reply = '';
	await page.route('**/api/wishes/admin**', (route) => {
		const patch = route.request().method() === 'PATCH';
		if (patch) reply = route.request().postDataJSON().reply;
		const wish = { ...adminWishes[0], reply };
		return route.fulfill({ json: { data: patch ? wish : [wish] } });
	});
	await page.goto('/wishpool/admin/');
	await page.getByRole('tab', { name: '公開中' }).click();
	await page.getByRole('button', { name: '撰寫回覆' }).click();
	await page.getByRole('textbox', { name: '團隊回覆' }).fill('第一則回覆');
	await page.getByRole('button', { name: '儲存回覆' }).click();
	const undo = page.getByRole('button', { name: '復原' });
	await expect(undo).toBeVisible();
	const refresh = page.getByRole('button', { name: '重新整理' });
	await refresh.click();
	await expect(undo).toBeEnabled();
	reply = '另一位管理員的新回覆';
	await refresh.click();
	await expect(page.locator('.reply-preview')).toContainText(reply);
	await expect(undo).toHaveCount(0);
});

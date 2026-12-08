import { afterEach, describe, expect, it, vi } from 'vitest';
import { listWishes, type Wish } from './wishes';

afterEach(() => vi.unstubAllGlobals());

const json = (body: unknown) =>
	new Response(JSON.stringify(body), {
		status: 200,
		headers: { 'Content-Type': 'application/json' }
	});

describe('public wish API', () => {
	it('lists open wishes by default and fulfilled wishes on request', async () => {
		const fulfilled = {
			id: 'wish-1',
			title: '希望校車可以看到即時位置',
			detail: '',
			category: 'transport',
			status: 'fulfilled',
			reply: '已上線！',
			repliedAt: '2026-10-02T04:00:00Z',
			fulfilledAt: '2026-10-01T08:00:00Z',
			supportCount: 3,
			supportedByMe: false,
			createdAt: '2026-08-12T10:00:00Z'
		};
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(json({ data: [] }))
			.mockResolvedValueOnce(json({ data: [fulfilled] }));
		vi.stubGlobal('fetch', fetchMock);

		await expect(listWishes()).resolves.toEqual({ wishes: [], total: 0 });
		await expect(listWishes('fulfilled')).resolves.toEqual({ wishes: [fulfilled], total: 1 });
		expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
			'/api/wishes?status=open',
			'/api/wishes?status=fulfilled'
		]);
	});

	it('walks older pages until the requested count is loaded', async () => {
		const wish = (index: number): Wish => ({
			id: `wish-${index}`,
			title: `願望 ${index}`,
			detail: '',
			category: 'life',
			supportCount: 1,
			supportedByMe: false,
			createdAt: '2026-08-12T10:00:00Z'
		});
		const all = Array.from({ length: 130 }, (_, index) => wish(index));
		const fetchMock = vi.fn(async (url: string) => {
			const params = new URL(url, 'https://nycu.life').searchParams;
			const limit = Number(params.get('limit') ?? 24);
			const offset = Number(params.get('offset') ?? 0);
			return json({ data: all.slice(offset, offset + limit), meta: { total: all.length } });
		});
		vi.stubGlobal('fetch', fetchMock);

		const firstPage = await listWishes('open');
		expect(firstPage.wishes).toHaveLength(24);
		expect(firstPage.total).toBe(130);

		fetchMock.mockClear();
		const more = await listWishes('open', undefined, 120);
		expect(more.wishes.map((item) => item.id)).toEqual(all.slice(0, 120).map((item) => item.id));
		expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
			'/api/wishes?status=open&limit=100&offset=0',
			'/api/wishes?status=open&limit=20&offset=100'
		]);

		fetchMock.mockClear();
		await listWishes('open', undefined, 24, 'popular');
		expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
			'/api/wishes?status=open&sort=popular'
		]);

		const everything = await listWishes('open', undefined, 500);
		expect(everything.wishes).toHaveLength(130);
	});
});

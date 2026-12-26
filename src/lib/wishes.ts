export const wishCategories = ['life', 'transport', 'learning', 'space', 'other'] as const;
export type WishCategory = (typeof wishCategories)[number];

export const wishStatuses = ['open', 'fulfilled'] as const;
export type WishStatus = (typeof wishStatuses)[number];

export type Wish = {
	id: string;
	title: string;
	detail: string;
	category: WishCategory;
	/** Processing status; older API responses omit it, which means `open`. */
	status?: WishStatus;
	/** Team reply; an empty string (or absent) means no reply yet. */
	reply?: string;
	repliedAt?: string | null;
	fulfilledAt?: string | null;
	supportCount: number;
	supportedByMe: boolean;
	createdAt: string;
};

type WishListResponse = { data: Wish[]; meta?: { total?: number } };
type WishResponse = { data: Wish; meta?: { pending?: boolean } };
type SupportResponse = { data: { supported: boolean; supportCount: number } };

/** Carries the HTTP status, so the page can explain a failure in the visitor's language. */
export class WishRequestError extends Error {
	constructor(
		message: string,
		readonly status: number
	) {
		super(message);
		this.name = 'WishRequestError';
	}
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(path, {
		...init,
		headers: {
			Accept: 'application/json',
			...(init?.body ? { 'Content-Type': 'application/json' } : {}),
			...init?.headers
		}
	});
	const payload = (await response.json().catch(() => null)) as
		| T
		| { error?: { message?: string } }
		| null;
	if (!response.ok) {
		const message =
			payload && typeof payload === 'object' && 'error' in payload && payload.error?.message
				? payload.error.message
				: `Wish API returned ${response.status}`;
		throw new WishRequestError(message, response.status);
	}
	return payload as T;
}

export const wishSorts = ['newest', 'popular'] as const;
/** `newest` lists the latest wishes first; `popular` the most supported. */
export type WishSort = (typeof wishSorts)[number];

/** Wishes the board shows first, and adds with every "load more". */
export const wishPageSize = 24;
/** The API's cap on `limit`. */
const maxWishPageSize = 100;

export type WishList = {
	wishes: Wish[];
	/** Every published wish with this status, including pages not loaded yet. */
	total: number;
};

/**
 * Loads the newest `count` wishes, walking the API's pages. An API that does
 * not report a total (older deployments) is treated as having a single page.
 */
export async function listWishes(
	status: WishStatus = 'open',
	signal?: AbortSignal,
	count: number = wishPageSize,
	sort: WishSort = 'newest'
): Promise<WishList> {
	const order = sort === 'newest' ? '' : `&sort=${encodeURIComponent(sort)}`;
	const byId = new Map<string, Wish>();
	let total = 0;
	let offset = 0;
	while (offset < count) {
		const limit = Math.min(count - offset, maxWishPageSize);
		const paging = offset === 0 && limit === wishPageSize ? '' : `&limit=${limit}&offset=${offset}`;
		const response = await request<WishListResponse>(
			`/api/wishes?status=${encodeURIComponent(status)}${order}${paging}`,
			{ signal }
		);
		// Pages can overlap when the pool changes between requests.
		for (const wish of response.data) if (!byId.has(wish.id)) byId.set(wish.id, wish);
		offset += response.data.length;
		total = Math.max(response.meta?.total ?? 0, byId.size);
		if (response.data.length < limit || offset >= total) break;
	}
	return { wishes: [...byId.values()], total };
}

export async function createWish(input: {
	title: string;
	detail: string;
	category: WishCategory;
}): Promise<{ wish: Wish; pending: boolean }> {
	const response = await request<WishResponse>('/api/wishes', {
		method: 'POST',
		body: JSON.stringify(input)
	});
	return { wish: response.data, pending: response.meta?.pending === true };
}

export async function toggleWishSupport(id: string): Promise<SupportResponse['data']> {
	const response = await request<SupportResponse>(`/api/wishes/${encodeURIComponent(id)}/support`, {
		method: 'POST'
	});
	return response.data;
}

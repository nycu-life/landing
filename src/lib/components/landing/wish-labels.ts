import { m } from '$lib/paraglide/messages';
import type { WishCategory } from '$lib/wishes';

export const categoryLabel = (value: WishCategory | 'all') =>
	({
		all: m.wish_category_all,
		life: m.wish_category_life,
		transport: m.wish_category_transport,
		learning: m.wish_category_learning,
		space: m.wish_category_space,
		other: m.wish_category_other
	})[value]();

export const supportCountLabel = (count: number) =>
	count === 1 ? m.wish_support_one() : m.wish_support_count({ count });

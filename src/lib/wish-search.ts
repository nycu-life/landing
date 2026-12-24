import type { Wish } from './wishes';

const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase();

/** Every word of the query must appear in the wish's title, detail or team reply. */
export function matchesWish(wish: Wish, query: string): boolean {
	const words = normalize(query).split(/\s+/).filter(Boolean);
	const text = normalize(`${wish.title} ${wish.detail} ${wish.reply ?? ''}`);
	return words.every((word) => text.includes(word));
}

/* Phrases nearly every wish starts or ends with; they say nothing about its topic. */
const FILLER =
	/希望|想要|想知道|可不可以|可以|能不能|能夠|請問|有沒有|是否|現在|一個|增加|提供|the|and|for|with|wish|want|please|could|can/g;

/** Topic fragments: pairs of neighbouring Chinese characters and whole Latin words. */
function fragments(value: string): Set<string> {
	const found = new Set<string>();
	for (const run of normalize(value)
		.replace(FILLER, ' ')
		.match(/\p{Script=Han}+|[a-z0-9]+/gu) ?? []) {
		if (/^[a-z0-9]/.test(run)) {
			if (run.length > 2) found.add(run);
			continue;
		}
		for (let i = 0; i < run.length - 1; i += 1) found.add(run.slice(i, i + 2));
	}
	return found;
}

/** Wishes that look like the one being typed, closest first. */
export function similarWishes(title: string, wishes: Wish[], limit = 2): Wish[] {
	const typed = fragments(title);
	if (typed.size < 2) return [];
	return wishes
		.map((wish) => {
			const other = fragments(wish.title);
			const shared = [...typed].filter((part) => other.has(part)).length;
			return { wish, shared, score: shared / Math.min(typed.size, other.size || 1) };
		})
		.filter(({ shared, score }) => shared >= 2 && score >= 0.3)
		.sort((a, b) => b.score - a.score || b.wish.supportCount - a.wish.supportCount)
		.slice(0, limit)
		.map(({ wish }) => wish);
}

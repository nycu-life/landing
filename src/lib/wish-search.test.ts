import { describe, expect, it } from 'vitest';
import { matchesWish, similarWishes } from './wish-search';
import type { Wish } from './wishes';

const wish = (id: string, title: string, detail = '', supportCount = 1): Wish => ({
	id,
	title,
	detail,
	category: 'life',
	supportCount,
	supportedByMe: false,
	createdAt: '2026-08-29T10:00:00Z'
});

describe('matchesWish', () => {
	it('looks at the title, detail and reply, ignoring case and full-width forms', () => {
		const item = { ...wish('1', '健身房人數', '出發前先看'), reply: '已串接 App' };
		expect(matchesWish(item, '健身房')).toBe(true);
		expect(matchesWish(item, '出發')).toBe(true);
		expect(matchesWish(item, 'ａｐｐ')).toBe(true);
		expect(matchesWish(item, '校車')).toBe(false);
	});
	it('requires every word and accepts an empty query', () => {
		expect(matchesWish(wish('1', '校車擁擠度'), '校車 擁擠')).toBe(true);
		expect(matchesWish(wish('1', '校車擁擠度'), '校車 位置')).toBe(false);
		expect(matchesWish(wish('1', '校車'), '  ')).toBe(true);
	});
});

describe('similarWishes', () => {
	const wishes = [
		wish('gym', '想知道健身房現在有多少人'),
		wish('bus', '希望校車能顯示即時擁擠度'),
		wish('room', '希望可以預約討論室')
	];
	it('finds the same topic in different words', () => {
		expect(similarWishes('健身房人數可以線上看嗎', wishes).map((w) => w.id)).toEqual(['gym']);
		expect(similarWishes('校車擁擠度', wishes).map((w) => w.id)).toEqual(['bus']);
	});
	it('does not match on filler phrases or very short text', () => {
		expect(similarWishes('希望可以有新的飲水機', wishes)).toEqual([]);
		expect(similarWishes('校', wishes)).toEqual([]);
	});
	it('returns the most supported of equally close wishes first, up to the limit', () => {
		const same = [wish('a', '圖書館座位', '', 2), wish('b', '圖書館座位', '', 9)];
		expect(similarWishes('圖書館座位預約', same, 1).map((w) => w.id)).toEqual(['b']);
	});
});

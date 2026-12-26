#!/usr/bin/env node
import { readFile, writeFile, mkdir, cp, rm, readdir } from 'node:fs/promises';
import path from 'node:path';
import { zipSync } from 'fflate';
import { build } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'theme');
const output = path.join(root, 'dist/ghost-theme');
const read = (file) => readFile(path.join(source, file), 'utf8');
const escape = (s) =>
	s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
await rm(output, { recursive: true, force: true });
await mkdir(path.join(output, 'assets'), { recursive: true });
const styles = ['src/routes/layout.css'];
for (const component of [
	'src/lib/components/landing/TopBar.svelte',
	'src/lib/components/landing/LocaleSwitch.svelte',
	'src/lib/components/landing/PrototypeStory.svelte',
	'src/routes/+page.svelte',
	'src/lib/components/landing/SiteFooter.svelte',
	'src/routes/devlog/+page.svelte',
	'src/routes/devlog/[slug]/+page.svelte',
	'src/routes/about/+page.svelte'
]) {
	const text = await readFile(path.join(root, component), 'utf8');
	let css = text.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1].replace(/:global\(([^)]+)\)/g, '$1');
	if (component.endsWith('/PrototypeStory.svelte'))
		css = css.replace(/\.faq-item button/g, ':is(.faq-item button, .faq-item summary)');
	// Svelte scoped the About artwork classes. Keep that isolation in the native theme.
	if (component === 'src/routes/about/+page.svelte')
		css = css.replace(/\.wish-(art|copy|card|link)\b/g, '.about-wish-$1');
	styles.push(css);
}
const generatedCss = path.join(source, '.generated.css');
await writeFile(
	generatedCss,
	`@import '../${styles.shift()}';\n@source './**/*.hbs';\n${styles.join('\n')}\n${await read('site.css')}`
);
try {
	await build({
		configFile: false,
		// Ghost serves this CSS and its bundled fonts from the same /assets directory.
		base: './',
		plugins: [tailwindcss()],
		build: {
			outDir: path.join(output, 'assets'),
			emptyOutDir: false,
			cssCodeSplit: true,
			rollupOptions: {
				input: generatedCss,
				output: {
					assetFileNames: (asset) =>
						asset.names.some((n) => n.endsWith('.css')) ? 'site.css' : '[name]-[hash][extname]'
				}
			}
		}
	});
} finally {
	await rm(generatedCss, { force: true });
}
await cp(path.join(root, 'static'), path.join(output, 'assets'), { recursive: true });
// The three speech bubbles in the machine artwork are Chinese lettering. The English theme
// keeps the drawing and sets its own words in the same places ([centre x, centre y, size]).
const BUBBLES = {
	公告信字: [['Endless notices']],
	公車字: [['Missing buses']],
	通識課字: [['Courses', 'always full']]
};
const BUBBLE_TEXT = {
	mobile: { 公告信字: [600, 737, 48], 公車字: [370, 1140, 34], 通識課字: [963, 789, 42] },
	tablet: { 公告信字: [598, 738, 38], 公車字: [400, 1026, 28], 通識課字: [1003, 727, 33] },
	desktop: { 公告信字: [1075, 453, 38], 公車字: [961, 722, 28], 通識課字: [1680, 406, 33] }
};
for (const [variant, places] of Object.entries(BUBBLE_TEXT)) {
	let art = await readFile(path.join(root, `static/story/designer/gacha-${variant}.svg`), 'utf8');
	for (const [id, [x, y, size]] of Object.entries(places)) {
		const [lines] = BUBBLES[id];
		const text = lines
			.map(
				(line, index) =>
					`<text x="${x}" y="${y + (index - (lines.length - 1) / 2) * size * 1.2}" dominant-baseline="central" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${size}" fill="#bb2e31">${line}</text>`
			)
			.join('');
		const lettering = new RegExp(
			`(<g id="_${id}"[^>]*>\\s*<path[^>]*/>\\s*)<g class="[^"]*">[\\s\\S]*?</g>`
		);
		if (!lettering.test(art)) throw new Error(`gacha-${variant}.svg: bubble ${id} not found.`);
		art = art.replace(lettering, `$1${text}`);
	}
	await writeFile(path.join(output, `assets/story/designer/gacha-${variant}-en.svg`), art);
}
await writeFile(
	path.join(output, 'assets/site.js'),
	`${await read('site.js')}\n${await read('story.js')}\n${await read('about.js')}`
);
for (const file of ['package.json', 'default.hbs', 'routes.yaml'])
	await cp(path.join(source, file), path.join(output, file));
await mkdir(path.join(output, 'partials'), { recursive: true });
for (const file of ['card', 'store-play', 'store-apple', 'appearance'])
	await cp(path.join(source, `partials/${file}.hbs`), path.join(output, `partials/${file}.hbs`));

for (const locale of ['zh-tw', 'en']) {
	const english = locale === 'en';
	const copy = JSON.parse(await readFile(path.join(root, `messages/${locale}.json`), 'utf8'));
	const values = {
		locale,
		lang: locale,
		prefix: english ? '/en' : '',
		otherHome: english ? '/' : '/en/',
		otherLocale: english ? 'zh-tw' : 'en',
		otherLabel: english ? '繁中' : 'EN',
		introTitle: JSON.stringify(`${copy.story_about_title_1} ${copy.story_about_title_2}`),
		zhCurrent: english ? 'false' : 'true',
		enCurrent: english ? 'true' : 'false',
		navigation: english ? '{{navigation type="secondary"}}' : '{{navigation}}',
		previousProduct: english ? 'Previous product' : '上一個產品',
		nextProduct: english ? 'Next product' : '下一個產品',
		enableFilmSound: english ? 'Play with sound' : '開啟聲音',
		// Articles (dev log, comics, news) are written in Chinese only; English covers
		// the home and About pages and never links to an English article list.
		devlogMore: english
			? ''
			: `<p class="milestone-more"><a href="/devlog/">${escape(copy.about_milestone_devlog_link)} →</a></p>`,
		sectionEyebrow: escape(copy.eyebrow_devlog),
		sectionTitle: copy.devlog_page_title,
		sectionDescription: copy.devlog_page_lede,
		emptyTitle: copy.devlog_empty_title,
		emptyBody: copy.devlog_empty_body,
		emptyHref: '/about/#milestones',
		emptyCta: copy.devlog_empty_cta,
		sectionExtra: '',
		artLocale: english ? '-en' : '',
		gridClass: 'is-featured',
		minute: escape(copy.article_minute),
		minutes: escape(copy.article_minutes)
	};
	const render = (input, overrides = {}) => {
		const result = input
			.replace(
				/\[\[(\w+)\]\]/g,
				(_, key) =>
					overrides[key] ??
					values[key] ??
					(() => {
						throw new Error(`Missing theme value: ${key}`);
					})()
			)
			.replace(/\{\{copy\s+["']([^"']+)["']\s*\}\}/g, (_, key) => {
				if (typeof copy[key] !== 'string') throw new Error(`Missing translation: ${locale}/${key}`);
				return escape(copy[key]);
			});
		if (/\{\{copy\b|\[\[\w+\]\]/.test(result))
			throw new Error(`Unresolved theme translation marker for ${locale}.`);
		return result;
	};
	/** 最新消息 / 開發日誌 / 漫畫 switcher, with the current section marked. */
	const readingTabs = async (current, marks = {}) =>
		render(await read('partials/reading-tabs.hbs'), {
			...Object.fromEntries(
				['news', 'devlog', 'comics'].map((section) => [
					`${section}Current`,
					section === current ? ' aria-current="page"' : ''
				])
			),
			// Comics stay unlinked until an episode exists, except on their own page.
			comicsOpen:
				current === 'comics'
					? ''
					: '{{#get "posts" filter="tag:[hash-comics,comics]" limit="1" fields="id"}}{{#if posts}}',
			comicsClose: current === 'comics' ? '' : '{{/if}}{{/get}}',
			...marks
		});
	await mkdir(path.join(output, `partials/${locale}`), { recursive: true });
	for (const partial of ['home', 'header', 'footer', 'machine'])
		await writeFile(
			path.join(output, `partials/${locale}/${partial}.hbs`),
			render(await read(`partials/${partial}.hbs`))
		);
	for (const file of english
		? ['home', 'page', 'about', 'products']
		: ['home', 'page', 'index', 'about', 'products', 'post'])
		await writeFile(
			path.join(output, `${file}${english ? '-en' : ''}.hbs`),
			render(await read(`${file}.hbs`), { readingTabs: english ? '' : await readingTabs('devlog') })
		);
	// Custom templates are selectable for normal English Pages in Admin.
	await writeFile(path.join(output, `custom-${locale}.hbs`), render(await read('page.hbs')));
	if (english) continue;
	await writeFile(
		path.join(output, 'comics.hbs'),
		render(await read('index.hbs'), {
			readingTabs: await readingTabs('comics'),
			gridClass: 'is-comics',
			// A series is read from its beginning; the list itself is newest first.
			sectionExtra: `{{#get "posts" filter="tag:[hash-comics,comics]" order="published_at asc" limit="1"}}{{#foreach posts}}<a class="section-start" href="{{url}}">${escape(copy.comics_start)} <span aria-hidden="true">→</span></a>{{/foreach}}{{/get}}`,
			sectionEyebrow: escape(copy.eyebrow_comics),
			sectionTitle: copy.comics_title,
			sectionDescription: copy.comics_lede,
			emptyTitle: copy.comics_empty_title,
			emptyBody: copy.comics_empty_body,
			emptyHref: '/devlog/',
			emptyCta: copy.comics_empty_cta
		})
	);
	await writeFile(
		path.join(output, 'news.hbs'),
		render(await read('news.hbs'), { readingTabs: await readingTabs('news') })
	);
	// Without these, Ghost falls back to index.hbs and titles every tag 「開發日誌」.
	for (const kind of ['tag', 'author'])
		await writeFile(
			path.join(output, `${kind}.hbs`),
			render(await read('index.hbs'), {
				// A topic belongs to the section of its newest post.
				readingTabs: await readingTabs('', {
					newsCurrent:
						'{{#foreach posts}}{{#if @first}}{{#has tag="#devlog, devlog, #comics, comics"}}{{else}} aria-current="true"{{/has}}{{/if}}{{/foreach}}',
					devlogCurrent:
						'{{#foreach posts}}{{#if @first}}{{#has tag="#comics, comics"}}{{else}}{{#has tag="#devlog, devlog"}} aria-current="true"{{/has}}{{/has}}{{/if}}{{/foreach}}'
				}),
				gridClass: '',
				sectionEyebrow: escape(copy[`eyebrow_${kind}`]),
				sectionTitle: `{{#${kind}}}{{name}}{{/${kind}}}`,
				sectionDescription: `{{#${kind}}}{{#if ${kind === 'tag' ? 'description' : 'bio'}}}{{${kind === 'tag' ? 'description' : 'bio'}}}{{else}}${escape(copy[`${kind}_lede`])}{{/if}}{{/${kind}}}`,
				emptyTitle: copy.tag_empty_title,
				emptyBody: copy.tag_empty_body,
				emptyHref: '/news/',
				emptyCta: copy.news_title
			})
		);
	// Ghost's {{pagination}} helper uses this partial instead of its English default.
	await writeFile(
		path.join(output, 'partials/pagination.hbs'),
		render(await read('partials/pagination.hbs'))
	);
	// Ghost renders error.hbs for every locale; articles and errors are Chinese first.
	await writeFile(path.join(output, 'error.hbs'), render(await read('error.hbs')));
}
await rm(path.join(root, 'dist/nycu-life.zip'), { force: true });
const archive = {};
async function collect(directory) {
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const file = path.join(directory, entry.name);
		if (entry.isDirectory()) await collect(file);
		else
			archive[path.relative(output, file).split(path.sep).join('/')] = new Uint8Array(
				await readFile(file)
			);
	}
}
await collect(output);
await writeFile(path.join(root, 'dist/nycu-life.zip'), zipSync(archive));
console.log('Built dist/nycu-life.zip (Ghost theme); no credentials or CMS connection used.');

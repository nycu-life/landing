// Ghost sends complete HTML. This script enhances the designer's scroll story;
// it never fetches the Content API or renders the site's content in the browser.
const root = document.documentElement;
const english = root.lang === 'en';
document.cookie = `PARAGLIDE_LOCALE=${english ? 'en' : 'zh-tw'}; path=/; SameSite=Lax`;
const themeButtons = document.querySelectorAll('.theme-toggle');
const syncThemeButtons = () => {
	const dark = root.dataset.theme === 'dark';
	for (const button of themeButtons) {
		button.setAttribute('aria-pressed', String(dark));
		button.setAttribute('aria-label', dark ? button.dataset.labelLight : button.dataset.labelDark);
	}
};
syncThemeButtons();
for (const button of themeButtons)
	button.addEventListener('click', () => {
		root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
		try {
			localStorage.setItem('nycu-life-theme', root.dataset.theme);
		} catch {
			/* Optional persistence. */
		}
		syncThemeButtons();
	});
// Ghost marks only the exact menu URL; articles also belong to their collection
// (/devlog/<slug>/ → 開發日誌). aria-current carries the state the styles show.
for (const link of document.querySelectorAll('.topbar-nav .nav a, .topbar-menu .nav a')) {
	const path = new URL(link.href, location.href).pathname;
	// Ghost also calls every #chapter link of the open page current; the home story marks
	// the one chapter on screen instead (theme/story.js).
	const current =
		!link.hash &&
		(link.closest('.nav-current') ||
			(path !== '/' && path !== '/en/' && location.pathname.startsWith(path)));
	if (current && new URL(link.href, location.href).origin === location.origin)
		link.setAttribute('aria-current', 'page');
}
// The products page belongs to the 產品 menu item even when that links to the home chapter.
if (/^\/(?:en\/)?products\/$/.test(location.pathname))
	for (const link of document.querySelectorAll('.topbar .nav a'))
		if (link.hash === '#products') link.setAttribute('aria-current', 'page');

// Chinese has no spaces, so a heading can break inside a word (「對／比」). Mark the word
// boundaries and let the browser break only there.
if (!english && window.Intl?.Segmenter) {
	const words = new Intl.Segmenter('zh-Hant', { granularity: 'word' });
	const phrase = (node) => {
		const parts = [...words.segment(node.data)].map((part) => part.segment);
		if (parts.length < 2) return;
		const pieces = document.createDocumentFragment();
		parts.forEach((part, index) => {
			// Never offer a break before closing punctuation or after an opening bracket.
			if (index && !/^[\p{P}\s]/u.test(part) && !/[\p{Ps}\p{Pi}]$/u.test(parts[index - 1]))
				pieces.append(document.createElement('wbr'));
			pieces.append(part);
		});
		node.replaceWith(pieces);
	};
	for (const heading of document.querySelectorAll(
		'.article-title, .native-post-copy h2, .page-title, .section-title, .join-card-hook, .faq-question-text, .wish-invite h2'
	)) {
		for (const node of [...heading.childNodes]) if (node.nodeType === Node.TEXT_NODE) phrase(node);
		heading.classList.add('phrased');
	}
}

// While recruiting is closed the openings fold to one line each; the full text is a tap
// away. Without JavaScript every card stays open.
const roleToggle = document.querySelector('.join-toggle');
if (roleToggle) {
	const scene = roleToggle.closest('.join-scene');
	const fold = (folded) => {
		scene.classList.toggle('roles-folded', folded);
		roleToggle.setAttribute('aria-expanded', String(!folded));
		roleToggle.textContent = folded ? roleToggle.dataset.labelShow : roleToggle.dataset.labelHide;
	};
	roleToggle.hidden = false;
	fold(true);
	roleToggle.addEventListener('click', () => fold(!scene.classList.contains('roles-folded')));
}

// A cover that cannot load becomes the tagged brand cover instead of an empty block.
for (const cover of document.querySelectorAll('img.native-post-cover')) {
	const replace = () => {
		const fallback = document.createElement('span');
		fallback.className = 'native-post-cover native-post-cover-fallback';
		fallback.setAttribute('aria-hidden', 'true');
		const label = document.createElement('span');
		label.textContent =
			cover.closest('.native-post-card')?.querySelector('.post-chip')?.textContent ?? 'NYCU LIFE';
		fallback.append(label);
		cover.replaceWith(fallback);
	};
	// Some browsers report a size-less SVG as 0 wide although it loaded, so ask again.
	if (cover.complete && cover.currentSrc && !cover.naturalWidth) {
		const probe = new Image();
		probe.onerror = replace;
		probe.src = cover.currentSrc;
	} else cover.addEventListener('error', replace, { once: true });
}

const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('#topbar-menu');
const setMenu = (open) => {
	if (!menu || !menuButton) return;
	menu.hidden = !open;
	menuButton.setAttribute('aria-expanded', String(open));
	menuButton.setAttribute(
		'aria-label',
		open ? menuButton.dataset.labelClose : menuButton.dataset.labelOpen
	);
};
menuButton?.addEventListener('click', () => setMenu(menu.hidden));
menu?.addEventListener('click', (event) => {
	if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('click', (event) => {
	if (menu && !menu.hidden && !event.target.closest('.topbar')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
	// Only an open menu owns Escape; otherwise focus would jump to the menu button.
	if (event.key !== 'Escape' || !menu || menu.hidden) return;
	setMenu(false);
	menuButton.focus();
});
const syncLocaleLinks = () => {
	const current = location.pathname.replace(/^\/en(?=\/)/, '');
	// Only these pages have both locales. Articles keep the default home links.
	if (!['/', '/about/', '/products/'].includes(current)) return;
	for (const link of document.querySelectorAll('[data-locale-switch]'))
		link.href = `${link.dataset.localeSwitch === 'en' ? '/en' : ''}${current}${location.hash}`;
};
syncLocaleLinks();
window.addEventListener('hashchange', syncLocaleLinks);

// Ghost resizes and re-encodes its own uploads on request (theme image_sizes), so
// phone screenshots arrive as small WebP files instead of 1+ MB PNGs.
const GHOST_WIDTHS = [320, 600, 960];
const ghostImage = (url, width) => {
	const match = /^(.*\/content\/images\/)(?!size\/)(.+\.(?:png|jpe?g|webp))$/i.exec(url ?? '');
	return match ? `${match[1]}size/w${width}/format/webp/${match[2]}` : url;
};
const ghostSrcset = (url) =>
	ghostImage(url, 600) === url
		? ''
		: GHOST_WIDTHS.map((w) => `${ghostImage(url, w)} ${w}w`).join(', ');
/** Point an <img> at a resized Ghost image; returns false when nothing changed. */
const setGhostImage = (img, url, sizes) => {
	const srcset = ghostSrcset(url);
	if (srcset) {
		img.sizes = sizes;
		img.srcset = srcset;
	} else img.removeAttribute('srcset');
	img.src = srcset ? ghostImage(url, 600) : url;
};
/** The light/dark screenshot sources an entry's caption-tagged image cards describe. */
const captionedShots = (container) =>
	[...container.querySelectorAll('figure img')].map((img) => ({
		url: img.getAttribute('src'),
		alt: img.alt,
		appearance:
			img.closest('figure').querySelector('figcaption')?.textContent.trim().toLowerCase() === 'dark'
				? 'dark'
				: 'light'
	}));

// Products page: a "Dark" captioned image card replaces the screenshot in dark mode.
// The server renders the light screenshot lazily; in dark mode the inline script at
// the end of the catalogue removes its source before layout, so only one is fetched.
const productEntries = document.querySelectorAll('[data-product-entry]');
if (productEntries.length) {
	const pickProductShots = () => {
		const dark = document.documentElement.dataset.theme === 'dark';
		for (const entry of productEntries) {
			const shot = entry.querySelector('.product-entry-shot img');
			const darkShot = captionedShots(entry.querySelector('.product-entry-body')).find(
				(s) => s.appearance === 'dark'
			);
			if (!shot || !darkShot) continue;
			shot.dataset.lightSrc ??= shot.dataset.original;
			const wanted = dark ? darkShot.url : shot.dataset.lightSrc;
			if (shot.dataset.current !== wanted) {
				shot.dataset.current = wanted;
				setGhostImage(shot, wanted, shot.sizes);
			}
		}
	};
	pickProductShots();
	new MutationObserver(pickProductShots).observe(document.documentElement, {
		attributes: true,
		attributeFilter: ['data-theme']
	});
}

// Instagram and Threads posts: the editor pastes a post link on its own line (or a
// bookmark card) and the page shows the network's official embed. On /news/ a post
// whose body is only such a link appears as the embed instead of a text card.
const SOCIAL_POSTS = [
	{
		network: 'instagram',
		pattern: /^https?:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/i,
		permalink: (match) => `https://www.instagram.com/${match[1].toLowerCase()}/${match[2]}/`,
		script: 'https://www.instagram.com/embed.js',
		process: () => window.instgrm?.Embeds.process()
	},
	{
		network: 'threads',
		pattern: /^https?:\/\/(?:www\.)?threads\.(?:com|net)\/@([\w.]+)\/post\/([\w-]+)/i,
		permalink: (match) => `https://www.threads.com/@${match[1]}/post/${match[2]}`,
		script: 'https://www.threads.com/embed.js',
		// Threads' script scans the page once when it loads; reloading it embeds later blockquotes.
		process: null
	}
];
const socialPost = (href) => {
	for (const kind of SOCIAL_POSTS) {
		const match = kind.pattern.exec(href ?? '');
		if (match) return { kind, url: kind.permalink(match) };
	}
	return null;
};
const OFFICIAL_EMBEDS = 'blockquote.instagram-media, blockquote.text-post-media';
/** The social post link an element stands for, when the element is nothing else. */
const standaloneSocialLink = (element) => {
	if (element.matches('.kg-bookmark-card'))
		return socialPost(element.querySelector('a.kg-bookmark-container')?.href);
	if (element.matches('p')) {
		const link = element.querySelector('a');
		if (
			link &&
			element.children.length === 1 &&
			element.textContent.trim() === link.textContent.trim()
		)
			return socialPost(link.href);
	}
	return null;
};
const socialEmbed = ({ kind, url }) => {
	const figure = document.createElement('figure');
	figure.className = `social-embed social-embed-${kind.network}`;
	const quote = document.createElement('blockquote');
	const link = document.createElement('a');
	link.href = url;
	link.target = '_blank';
	link.rel = 'noopener noreferrer';
	link.textContent = url;
	quote.append(link);
	if (kind.network === 'instagram') {
		quote.className = 'instagram-media';
		quote.dataset.instgrmPermalink = url;
		quote.dataset.instgrmVersion = '14';
	} else {
		quote.className = 'text-post-media';
		quote.dataset.textPostPermalink = url;
		quote.dataset.textPostVersion = '0';
	}
	figure.append(quote);
	return figure;
};
/** Replace standalone social links inside `container`; returns the networks converted. */
const embedSocialLinks = (container) => {
	const used = new Set();
	for (const element of container.querySelectorAll(':scope > p, :scope > .kg-bookmark-card')) {
		const post = standaloneSocialLink(element);
		if (!post) continue;
		element.replaceWith(socialEmbed(post));
		used.add(post.kind.network);
	}
	return used;
};
const loadSocialScripts = (networks) => {
	for (const kind of SOCIAL_POSTS) {
		if (!networks.has(kind.network)) continue;
		const loaded = document.querySelector(`script[src="${kind.script}"]`);
		if (loaded && kind.process) {
			kind.process();
			continue;
		}
		loaded?.remove();
		const script = document.createElement('script');
		script.src = kind.script;
		script.async = true;
		document.body.append(script);
	}
};
const socialNetworks = new Set();
for (const body of document.querySelectorAll('.article-page .gh-content'))
	for (const network of embedSocialLinks(body)) socialNetworks.add(network);
for (const item of document.querySelectorAll('[data-news-item]')) {
	const template = item.querySelector('template[data-news-content]');
	const body = template?.content;
	template?.remove();
	if (!body) continue;
	// Ghost HTML cards keep the network's own <script>; the page loads it once instead.
	for (const script of body.querySelectorAll('script')) script.remove();
	const blocks = [...body.children].filter(
		(element) => !(element.matches('p') && !element.textContent.trim() && !element.children.length)
	);
	if (blocks.length !== 1) continue;
	const post = standaloneSocialLink(blocks[0]);
	const official = blocks[0].matches(OFFICIAL_EMBEDS)
		? blocks[0]
		: blocks[0].querySelector(OFFICIAL_EMBEDS);
	if (!post && !official) continue;
	item.replaceChildren(post ? socialEmbed(post) : blocks[0]);
	item.classList.add('news-item-social');
	if (post) socialNetworks.add(post.kind.network);
	else socialNetworks.add(official.matches('.instagram-media') ? 'instagram' : 'threads');
}
loadSocialScripts(socialNetworks);

// Team film (home About chapter and /about/): the YouTube player paints only after
// it loads, which leaves an empty block. Show the video's own poster and a play
// mark underneath the iframe until then.
for (const frame of document.querySelectorAll('.team-film, .film-frame')) {
	const src = frame.querySelector('iframe')?.getAttribute('src') ?? '';
	const id = /youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/.exec(src)?.[1];
	if (!id) continue;
	frame.classList.add('has-film-poster');
	const poster = (name) => `https://i.ytimg.com/vi/${id}/${name}.jpg`;
	frame.style.setProperty('--film-poster', `url("${poster('hqdefault')}")`);
	// Most videos also have a 1280px poster; YouTube answers with a 120px grey stub otherwise.
	const large = new Image();
	large.onload = () => {
		if (large.naturalWidth > 480) frame.style.setProperty('--film-poster', `url("${large.src}")`);
	};
	large.src = poster('maxresdefault');
}

// Menu labels like "Dev log (中文)" (Chinese-only articles in the English menu) show
// the language as a small badge instead of a parenthesis.
for (const link of document.querySelectorAll('.topbar .nav a, .footer-explore .nav a')) {
	const match = /^(.*?)\s*\((中文|ZH)\)$/.exec(link.textContent.trim());
	if (!match) continue;
	const badge = document.createElement('span');
	badge.className = 'nav-lang';
	badge.textContent = match[2];
	link.textContent = match[1];
	link.append(badge);
}

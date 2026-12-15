import { isSafeRedirectPath } from '#lib/server/public-data.js';

export const publicSitemapPaths = [
	'/',
	'/tentang',
	'/program',
	'/kegiatan',
	'/berita',
	'/artikel',
	'/galeri',
	'/donasi',
	'/faq',
	'/kontak',
	'/dhamma',
	'/jadwal'
] as const;

function xmlEscape(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

function normalizedOrigin(origin: string): URL {
	const parsed = new URL(origin);
	if (
		(parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
		parsed.username ||
		parsed.password
	) {
		throw new Error('Sitemap origin must be an HTTP(S) origin.');
	}
	return new URL(parsed.origin);
}

export function createSitemapXml(origin: string, paths: Iterable<string>): string {
	const base = normalizedOrigin(origin);
	const locations = new Set<string>();

	for (const path of paths) {
		if (!isSafeRedirectPath(path) || path === '/admin' || path.startsWith('/admin/')) continue;
		locations.add(new URL(path, base).href);
	}

	const entries = [...locations]
		.sort()
		.map((location) => `  <url><loc>${xmlEscape(location)}</loc></url>`)
		.join('\n');

	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		entries,
		'</urlset>',
		''
	].join('\n');
}

export function createRobotsTxt(origin: string): string {
	const sitemapUrl = new URL('/sitemap.xml', normalizedOrigin(origin)).href;
	return `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nSitemap: ${sitemapUrl}\n`;
}

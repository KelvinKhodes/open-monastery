import { describe, expect, it } from 'vitest';
import { getPublicRedirect, isSafeRedirectPath } from './public-data.js';
import { createRobotsTxt, createSitemapXml, publicSitemapPaths } from './seo.js';

function redirectClient(destination: string): NonNullable<Parameters<typeof getPublicRedirect>[0]> {
	const client = {
		from: () => ({
			select: () => ({
				eq: () => ({
					maybeSingle: () => Promise.resolve({ data: { new_path: destination }, error: null })
				})
			})
		})
	};
	return client as unknown as NonNullable<Parameters<typeof getPublicRedirect>[0]>;
}

describe('redirect path validation', () => {
	it('allows same-site relative paths only', () => {
		expect(isSafeRedirectPath('/berita/new-slug')).toBe(true);
		expect(isSafeRedirectPath('/')).toBe(true);
		expect(isSafeRedirectPath('https://attacker.example')).toBe(false);
		expect(isSafeRedirectPath('//attacker.example/path')).toBe(false);
		expect(isSafeRedirectPath('/\\\\attacker.example')).toBe(false);
		expect(isSafeRedirectPath('/path?next=https://attacker.example')).toBe(false);
		expect(isSafeRedirectPath('/path#fragment')).toBe(false);
		expect(isSafeRedirectPath('/%2f%2fattacker.example')).toBe(false);
		expect(isSafeRedirectPath('/same-path', '/same-path')).toBe(false);
	});

	it('rejects unsafe destinations returned by the redirects table', async () => {
		await expect(
			getPublicRedirect(redirectClient('/artikel/new-title'), '/artikel/old-title')
		).resolves.toBe('/artikel/new-title');
		await expect(
			getPublicRedirect(redirectClient('//attacker.example'), '/artikel/old-title')
		).resolves.toBeNull();
	});
});

describe('SEO endpoint document generation', () => {
	it('generates an escaped, deduplicated sitemap with only safe paths', () => {
		const sitemap = createSitemapXml('https://vihara.example', [
			...publicSitemapPaths,
			'/berita/kabar-baik',
			'/berita/kabar-baik',
			'//attacker.example',
			'/admin/users'
		]);

		expect(sitemap).toContain('<loc>https://vihara.example/berita/kabar-baik</loc>');
		expect(sitemap.match(/https:\/\/vihara\.example\/berita\/kabar-baik/g)).toHaveLength(1);
		expect(sitemap).not.toContain('attacker.example');
		expect(sitemap).not.toContain('/admin');
	});

	it('disallows admin crawling and advertises the generated sitemap', () => {
		expect(createRobotsTxt('https://vihara.example')).toBe(
			'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nSitemap: https://vihara.example/sitemap.xml\n'
		);
	});
});

import type { RequestHandler } from './$types';
import { createSitemapXml, publicSitemapPaths } from '#lib/server/seo.js';

type SitemapQuery = PromiseLike<{
	data: { slug: string; type?: string }[] | null;
	error: { message: string } | null;
}>;

async function readSitemapRows(
	label: string,
	query: SitemapQuery
): Promise<{ slug: string; type?: string }[]> {
	try {
		const result = await query;
		if (result.error) {
			console.error(`Sitemap query failed (${label}): ${result.error.message}`);
			return [];
		}
		return result.data ?? [];
	} catch (cause) {
		console.error(`Sitemap query failed (${label}).`, cause);
		return [];
	}
}

export const GET: RequestHandler = async ({ locals, url }) => {
	const paths = new Set<string>(publicSitemapPaths);
	const supabase = locals.supabase;

	if (supabase) {
		const publishedAt = new Date().toISOString();
		const [posts, events, programs, albums] = await Promise.all([
			readSitemapRows(
				'posts',
				supabase
					.from('posts')
					.select('type,slug')
					.eq('status', 'published')
					.is('deleted_at', null)
					.lte('published_at', publishedAt)
			),
			readSitemapRows(
				'events',
				supabase
					.from('events')
					.select('slug')
					.eq('status', 'published')
					.is('deleted_at', null)
					.lte('published_at', publishedAt)
			),
			readSitemapRows(
				'programs',
				supabase
					.from('programs')
					.select('slug')
					.eq('status', 'published')
					.is('deleted_at', null)
					.lte('published_at', publishedAt)
			),
			readSitemapRows(
				'gallery albums',
				supabase
					.from('gallery_albums')
					.select('slug')
					.eq('is_published', true)
					.is('deleted_at', null)
					.lte('published_at', publishedAt)
			)
		]);

		for (const post of posts) {
			const section = post.type === 'news' ? 'berita' : post.type === 'article' ? 'artikel' : null;
			if (section && post.slug) paths.add(`/${section}/${post.slug}`);
		}
		for (const event of events) if (event.slug) paths.add(`/kegiatan/${event.slug}`);
		for (const program of programs) if (program.slug) paths.add(`/program/${program.slug}`);
		for (const album of albums) if (album.slug) paths.add(`/galeri/${album.slug}`);
	}

	return new Response(createSitemapXml(url.origin, paths), {
		headers: { 'Content-Type': 'application/xml; charset=utf-8' }
	});
};

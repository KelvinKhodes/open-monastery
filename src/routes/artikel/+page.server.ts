import type { PageServerLoad } from './$types';
import { listPublicPosts } from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent, url }) => {
	const { settings } = await parent();
	const pageValue = Number(url.searchParams.get('page') ?? '1');
	const pageNumber = Number.isFinite(pageValue)
		? Math.min(1000, Math.max(1, Math.floor(pageValue)))
		: 1;
	const search = (url.searchParams.get('q') ?? '').trim().slice(0, 80);
	const results = await listPublicPosts(locals.supabase, 'article', pageNumber, 10, search);

	return {
		posts: results.slice(0, 10),
		pageNumber,
		search,
		hasMore: results.length > 10,
		settings
	};
};

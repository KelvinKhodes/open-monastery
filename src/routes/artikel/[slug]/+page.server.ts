import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { id } from '#lib/i18n/id.js';
import { getPublicPost, getPublicRedirect } from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent, params }) => {
	const { settings } = await parent();
	const post = await getPublicPost(locals.supabase, 'article', params.slug);
	if (!post) {
		const destination = await getPublicRedirect(locals.supabase, `/artikel/${params.slug}`);
		if (destination) redirect(301, destination);
		error(404, id.public.notFoundArticle);
	}
	return { post, settings };
};

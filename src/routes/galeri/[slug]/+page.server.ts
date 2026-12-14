import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { id } from '#lib/i18n/id.js';
import {
	getPublicAlbum,
	getPublicMedia,
	getPublicRedirect,
	listPublicGalleryItems
} from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent, params }) => {
	const { settings } = await parent();
	const album = await getPublicAlbum(locals.supabase, params.slug);
	if (!album) {
		const destination = await getPublicRedirect(locals.supabase, `/galeri/${params.slug}`);
		if (destination) redirect(301, destination);
		error(404, id.public.notFoundAlbum);
	}
	const items = await listPublicGalleryItems(locals.supabase, album.id);
	const media = await getPublicMedia(
		locals.supabase,
		items.map((item) => item.media_id)
	);
	return { album, items, media, settings };
};

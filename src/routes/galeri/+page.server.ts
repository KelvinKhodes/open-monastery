import type { PageServerLoad } from './$types';
import {
	getPublicMedia,
	listPublicAlbums,
	listPublicGalleryPreviews
} from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { settings } = await parent();
	const albums = await listPublicAlbums(locals.supabase);
	const previews = await listPublicGalleryPreviews(
		locals.supabase,
		albums.map((album) => album.id)
	);
	const previewByAlbum = new Map<string, (typeof previews)[number]>();
	for (const item of previews) {
		if (!previewByAlbum.has(item.album_id)) previewByAlbum.set(item.album_id, item);
	}
	const media = await getPublicMedia(locals.supabase, [
		...albums.map((album) => album.cover_media_id),
		...[...previewByAlbum.values()].map((item) => item.media_id)
	]);
	return { albums, previewByAlbum: Object.fromEntries(previewByAlbum), media, settings };
};

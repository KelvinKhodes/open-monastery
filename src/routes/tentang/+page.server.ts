import type { PageServerLoad } from './$types';
import { getPublicAbout, getPublicMedia } from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { settings } = await parent();
	const about = await getPublicAbout(locals.supabase);
	const media = await getPublicMedia(locals.supabase, [about?.hero_media_id ?? null]);
	return { about, media, settings };
};

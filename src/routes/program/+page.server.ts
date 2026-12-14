import type { PageServerLoad } from './$types';
import { getPublicMedia, listPublicPrograms } from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { settings } = await parent();
	const programs = await listPublicPrograms(locals.supabase);
	const media = await getPublicMedia(
		locals.supabase,
		programs.map((program) => program.cover_media_id)
	);
	return { programs, media, settings };
};

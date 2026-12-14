import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { id } from '#lib/i18n/id.js';
import { getPublicMedia, getPublicProgram, getPublicRedirect } from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent, params }) => {
	const { settings } = await parent();
	const program = await getPublicProgram(locals.supabase, params.slug);
	if (!program) {
		const destination = await getPublicRedirect(locals.supabase, `/program/${params.slug}`);
		if (destination) redirect(301, destination);
		error(404, id.public.notFoundProgram);
	}
	const media = await getPublicMedia(locals.supabase, [program.cover_media_id]);
	return { program, settings, media };
};

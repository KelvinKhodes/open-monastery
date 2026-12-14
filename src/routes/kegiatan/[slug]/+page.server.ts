import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { id } from '#lib/i18n/id.js';
import {
	getPublicEvent,
	getPublicMedia,
	getPublicRedirect,
	getVolunteerStatus
} from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent, params }) => {
	const { settings } = await parent();
	const event = await getPublicEvent(locals.supabase, params.slug);
	if (!event) {
		const destination = await getPublicRedirect(locals.supabase, `/kegiatan/${params.slug}`);
		if (destination) redirect(301, destination);
		error(404, id.public.notFoundEvent);
	}

	const now = new Date();
	const media = await getPublicMedia(locals.supabase, [event.cover_media_id]);
	return {
		event,
		settings,
		volunteerStatus: getVolunteerStatus(event, now),
		media
	};
};

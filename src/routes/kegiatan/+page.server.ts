import type { PageServerLoad } from './$types';
import { getPublicMedia, getVolunteerStatus, listPublicEvents } from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { settings } = await parent();
	const now = new Date();
	const events = await listPublicEvents(locals.supabase);
	const upcoming = events.filter((event) => Date.parse(event.ends_at) >= now.getTime());
	const past = events
		.filter((event) => Date.parse(event.ends_at) < now.getTime())
		.reverse()
		.slice(0, 10);
	const media = await getPublicMedia(locals.supabase, [
		...upcoming.map((event) => event.cover_media_id),
		...past.map((event) => event.cover_media_id)
	]);
	const volunteerStatuses = Object.fromEntries(
		[...upcoming, ...past].map((event) => [event.id, getVolunteerStatus(event, now)])
	);

	return {
		upcoming,
		past,
		volunteerStatuses,
		media,
		settings
	};
};

import type { PageServerLoad } from './$types';
import {
	getVolunteerStatus,
	getPublicAbout,
	getPublicMedia,
	getTodaysQuote,
	listPublicAlbums,
	listPublicEvents,
	listPublicPosts,
	listPublicPrograms,
	listPublicSchedules
} from '#lib/server/public-data.js';

function currentSiteDate(now: Date, timezone: string): Date {
	try {
		const parts = new Intl.DateTimeFormat('en-US', {
			timeZone: timezone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		}).formatToParts(now);
		const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
		return new Date(Date.UTC(value('year'), value('month') - 1, value('day')));
	} catch {
		return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
	}
}

export const load: PageServerLoad = async ({ locals, parent, url }) => {
	const { settings } = await parent();
	const now = new Date();
	const [events, news, programs, schedules, albums, about, quote] = await Promise.all([
		listPublicEvents(locals.supabase),
		listPublicPosts(locals.supabase, 'news', 1, 3),
		listPublicPrograms(locals.supabase),
		listPublicSchedules(locals.supabase),
		listPublicAlbums(locals.supabase),
		getPublicAbout(locals.supabase),
		getTodaysQuote(locals.supabase, currentSiteDate(now, settings.timezone))
	]);
	const visibleEvents = events.filter((event) => Date.parse(event.ends_at) >= now.getTime());
	const media = await getPublicMedia(locals.supabase, [
		...visibleEvents.slice(0, 3).map((event) => event.cover_media_id),
		...programs.slice(0, 3).map((program) => program.cover_media_id)
	]);
	const volunteerEvents = visibleEvents.filter(
		(event) => getVolunteerStatus(event, now) === 'open'
	);
	const volunteerStatuses = Object.fromEntries(
		visibleEvents.map((event) => [event.id, getVolunteerStatus(event, now)])
	);

	return {
		events: visibleEvents.slice(0, 3),
		news: news.slice(0, 3),
		programs: programs.slice(0, 3),
		schedules: schedules.slice(0, 5),
		albums: albums.slice(0, 3),
		about,
		quote,
		media,
		volunteerEvents,
		volunteerStatuses,
		now: now.toISOString(),
		origin: url.origin
	};
};

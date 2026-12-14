import type { LayoutServerLoad } from './$types';
import { getActiveAnnouncements, getPublicSettings } from '#lib/server/public-data.js';

export const load: LayoutServerLoad = async ({ locals, setHeaders }) => {
	setHeaders({
		'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=30'
	});

	const now = new Date();
	const [settings, announcements] = await Promise.all([
		getPublicSettings(locals.supabase),
		getActiveAnnouncements(locals.supabase, now)
	]);

	return { settings, announcements };
};

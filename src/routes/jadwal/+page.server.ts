import type { PageServerLoad } from './$types';
import { listPublicSchedules } from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { settings } = await parent();
	const schedules = await listPublicSchedules(locals.supabase);
	return { schedules, settings };
};

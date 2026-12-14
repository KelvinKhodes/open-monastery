import type { PageServerLoad } from './$types';
import { getTodaysQuote } from '#lib/server/public-data.js';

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

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { settings } = await parent();
	const quote = await getTodaysQuote(
		locals.supabase,
		currentSiteDate(new Date(), settings.timezone)
	);
	return { quote, settings };
};

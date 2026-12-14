import type { PageServerLoad } from './$types';
import { listPublicFaqs } from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { settings } = await parent();
	const faqs = await listPublicFaqs(locals.supabase);
	return { faqs, settings };
};

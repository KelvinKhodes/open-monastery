import type { PageServerLoad } from './$types';
import { getPublicMedia, listPublicDonations } from '#lib/server/public-data.js';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const { settings } = await parent();
	const methods = await listPublicDonations(locals.supabase);
	const media = await getPublicMedia(
		locals.supabase,
		methods.map((method) => method.qr_media_id)
	);
	return { methods, media, settings };
};

import { error, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (!locals.profile) error(403, 'A verified staff profile is required.');
	return { profile: locals.profile };
};

export const actions: Actions = {
	logout: async ({ locals }) => {
		if (!locals.supabase) error(503, 'Supabase Auth is not configured.');
		const { error: signOutError } = await locals.supabase.auth.signOut();
		if (signOutError) error(503, 'The staff session could not be closed.');
		redirect(303, '/admin/login');
	}
};

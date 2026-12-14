import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { id } from '#lib/i18n/id.js';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		if (!locals.supabase) {
			return fail(503, { message: id.login.unavailable, email: '' });
		}

		const formData = await request.formData();
		const emailValue = formData.get('email');
		const passwordValue = formData.get('password');
		const email = typeof emailValue === 'string' ? emailValue.trim() : '';
		const password = typeof passwordValue === 'string' ? passwordValue : '';

		if (!email || !password) {
			return fail(400, { message: id.login.genericError, email });
		}

		const { error: signInError } = await locals.supabase.auth.signInWithPassword({
			email,
			password
		});
		if (signInError) {
			return fail(400, { message: id.login.genericError, email });
		}

		const { data: assuranceData, error: assuranceError } =
			await locals.supabase.auth.mfa.getAuthenticatorAssuranceLevel();
		if (assuranceError) {
			const { error: signOutError } = await locals.supabase.auth.signOut();
			if (signOutError) error(503, id.login.unavailable);
			return fail(503, { message: id.login.unavailable, email });
		}

		redirect(303, assuranceData.currentLevel === 'aal2' ? '/admin' : '/admin/mfa');
	}
};

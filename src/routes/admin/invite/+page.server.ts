import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { id } from '#lib/i18n/id.js';

export const load: PageServerLoad = async ({ locals, url }) => {
	const client = locals.supabase;
	if (!client) error(503, id.login.unavailable);

	const code = url.searchParams.get('code');
	if (code) {
		const { error: exchangeError } = await client.auth.exchangeCodeForSession(code);
		if (exchangeError) {
			return { ready: false, message: id.invite.invalidLink, checkBrowserSession: false };
		}
		redirect(303, '/admin/invite');
	}

	const tokenHash = url.searchParams.get('token_hash');
	const type = url.searchParams.get('type');
	if (tokenHash || type) {
		if (!tokenHash || type !== 'invite') {
			return { ready: false, message: id.invite.invalidLink, checkBrowserSession: false };
		}
		const { error: verificationError } = await client.auth.verifyOtp({
			token_hash: tokenHash,
			type: 'invite'
		});
		if (verificationError) {
			return { ready: false, message: id.invite.invalidLink, checkBrowserSession: false };
		}
		redirect(303, '/admin/invite');
	}

	const { data: userData, error: userError } = await client.auth.getUser();
	if (userError && userError.status !== 400 && userError.status !== 401) {
		error(503, id.login.unavailable);
	}
	return {
		ready: Boolean(userData.user),
		message: userData.user ? '' : id.invite.waiting,
		checkBrowserSession: !userData.user
	};
};

export const actions: Actions = {
	setPassword: async ({ locals, request }) => {
		const client = locals.supabase;
		if (!client) error(503, id.login.unavailable);
		const { data: userData, error: userError } = await client.auth.getUser();
		if (userError || !userData.user) return fail(401, { message: id.invite.invalidLink });
		const formData = await request.formData();
		const passwordValue = formData.get('password');
		const confirmationValue = formData.get('confirm_password');
		const password = typeof passwordValue === 'string' ? passwordValue : '';
		const confirmation = typeof confirmationValue === 'string' ? confirmationValue : '';
		if (password.length < 12 || password.length > 128 || password !== confirmation) {
			return fail(400, { message: id.invite.passwordMismatch });
		}
		const { error: updateError } = await client.auth.updateUser({ password });
		if (updateError) return fail(400, { message: id.invite.updateFailed });
		redirect(303, '/admin/mfa');
	}
};

import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { resolveAdminGuard } from '#lib/server/auth-guard.js';

export const load: PageServerLoad = async ({ locals }) => {
	const supabase = locals.supabase;
	if (!supabase) error(503, 'Supabase Auth is not configured.');

	const { data: userData, error: userError } = await supabase.auth.getUser();
	if (userError) {
		if (userError.status === 400 || userError.status === 401 || userError.status === 403) {
			redirect(303, '/admin/login');
		}
		error(503, 'Supabase Auth could not verify this session.');
	}
	if (!userData.user) redirect(303, '/admin/login');

	const { data: assuranceData, error: assuranceError } =
		await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
	if (assuranceError) error(503, 'Supabase Auth could not verify this session.');

	if (assuranceData.currentLevel === 'aal2') {
		const { data: profile, error: profileError } = await supabase
			.from('profiles')
			.select('*')
			.eq('id', userData.user.id)
			.maybeSingle();
		if (profileError) error(503, 'The staff profile could not be verified.');

		const guard = resolveAdminGuard({
			userId: userData.user.id,
			assuranceLevel: assuranceData.currentLevel,
			profile,
			pathname: '/admin'
		});
		if (guard.action === 'sign-out') {
			const { error: signOutError } = await supabase.auth.signOut();
			if (signOutError) error(503, 'The inactive staff session could not be closed.');
			redirect(303, '/admin/login');
		}
		redirect(303, '/admin');
	}

	const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
	if (factorsError) error(503, 'The authenticator could not be loaded.');

	return {
		verifiedFactorId: factors.totp.find((factor) => factor.status === 'verified')?.id ?? null
	};
};

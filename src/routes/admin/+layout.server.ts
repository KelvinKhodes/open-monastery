import { error, redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { resolveAdminGuard } from '#lib/server/auth-guard.js';

function isAuthenticationPath(pathname: string): boolean {
	return pathname === '/admin/login' || pathname === '/admin/mfa' || pathname === '/admin/invite';
}

export const load: LayoutServerLoad = async ({ locals, url }) => {
	if (isAuthenticationPath(url.pathname)) return { profile: null };

	const guard = resolveAdminGuard({
		userId: locals.user?.id ?? null,
		assuranceLevel: locals.assuranceLevel,
		profile: locals.profile,
		pathname: url.pathname
	});

	if (guard.action === 'login') redirect(303, '/admin/login');
	if (guard.action === 'mfa') redirect(303, '/admin/mfa');
	if (guard.action === 'sign-out') {
		if (!locals.supabase) error(503, 'Supabase Auth is not configured.');
		const { error: signOutError } = await locals.supabase.auth.signOut();
		if (signOutError) error(503, 'The inactive staff session could not be closed.');
		redirect(303, '/admin/login');
	}
	if (guard.action === 'forbidden') error(403, 'Akses ini hanya tersedia untuk pengelola.');

	return { profile: guard.profile };
};

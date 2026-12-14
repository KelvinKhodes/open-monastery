import type { Handle } from '@sveltejs/kit/hooks';
import { error, redirect } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';
import { resolveAdminGuard } from '#lib/server/auth-guard.js';
import { createServerSupabaseClient } from '#lib/server/supabase.js';

const contentSecurityPolicy = [
	"default-src 'self'",
	"base-uri 'self'",
	"object-src 'none'",
	"frame-ancestors 'none'",
	"form-action 'self'",
	"script-src 'self' 'unsafe-inline'",
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' data:",
	"font-src 'self' data:",
	"connect-src 'self' http://127.0.0.1:54321 http://localhost:54321 ws://127.0.0.1:54321 ws://localhost:54321 https://*.supabase.co wss://*.supabase.co"
].join('; ');

function isAdminPath(pathname: string): boolean {
	return pathname === '/admin' || pathname.startsWith('/admin/');
}

function isAuthenticationPath(pathname: string): boolean {
	return pathname === '/admin/login' || pathname === '/admin/mfa';
}

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.supabase = null;
	event.locals.user = null;
	event.locals.assuranceLevel = null;
	event.locals.profile = null;

	if (Boolean(PUBLIC_SUPABASE_URL) !== Boolean(PUBLIC_SUPABASE_PUBLISHABLE_KEY)) {
		error(503, 'Supabase is not configured correctly.');
	}

	if (PUBLIC_SUPABASE_URL && PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
		event.locals.supabase = createServerSupabaseClient(event.cookies, (headers) =>
			event.setHeaders(headers)
		);
	}

	if (isAdminPath(event.url.pathname) && !isAuthenticationPath(event.url.pathname)) {
		const supabase = event.locals.supabase;
		if (!supabase) error(503, 'Supabase Auth is not configured.');

		const { data: userData, error: userError } = await supabase.auth.getUser();
		if (userError) {
			if (userError.status === 400 || userError.status === 401 || userError.status === 403) {
				redirect(303, '/admin/login');
			}
			error(503, 'Supabase Auth could not verify this session.');
		}
		if (!userData.user) redirect(303, '/admin/login');
		event.locals.user = userData.user;

		const { data: assuranceData, error: assuranceError } =
			await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
		if (assuranceError) error(503, 'Supabase Auth could not verify this session.');

		event.locals.assuranceLevel = assuranceData.currentLevel;
		let profile = null;
		if (assuranceData.currentLevel === 'aal2') {
			const { data, error: profileError } = await supabase
				.from('profiles')
				.select('*')
				.eq('id', userData.user.id)
				.maybeSingle();
			if (profileError) error(503, 'The staff profile could not be verified.');
			profile = data;
		}

		const guard = resolveAdminGuard({
			userId: userData.user.id,
			assuranceLevel: assuranceData.currentLevel,
			profile,
			pathname: event.url.pathname
		});

		if (guard.action === 'login') redirect(303, '/admin/login');
		if (guard.action === 'mfa') redirect(303, '/admin/mfa');
		if (guard.action === 'sign-out') {
			const { error: signOutError } = await supabase.auth.signOut();
			if (signOutError) error(503, 'The inactive staff session could not be closed.');
			redirect(303, '/admin/login');
		}
		if (guard.action === 'forbidden') error(403, 'Akses ini hanya tersedia untuk pengelola.');

		event.locals.profile = guard.profile;
	}

	const response = await resolve(event);
	if (isAdminPath(event.url.pathname)) response.headers.set('Cache-Control', 'no-store');
	response.headers.set('Content-Security-Policy', contentSecurityPolicy);
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('X-Content-Type-Options', 'nosniff');

	return response;
};

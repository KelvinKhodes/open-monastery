import type { Handle } from '@sveltejs/kit/hooks';
import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';
import { resolveAdminGuard } from '#lib/server/auth-guard.js';
import { applyResponseHardening, isAdminPath } from '#lib/server/http.js';
import { getPublicRedirect } from '#lib/server/public-data.js';
import { createServerSupabaseClient } from '#lib/server/supabase.js';

function hasControlCharacters(value: string): boolean {
	for (const character of value) {
		const code = character.charCodeAt(0);
		if (code < 0x20 || code === 0x7f) return true;
	}
	return false;
}

function getRedirectLookupPath(pathname: string): string | null {
	const match = /^\/(berita|artikel|acara|kegiatan|program|galeri)\/([^/]+)\/?$/.exec(pathname);
	if (!match) return null;

	let slug: string;
	try {
		slug = decodeURIComponent(match[2]);
	} catch {
		return null;
	}
	if (!slug || slug.includes('/') || slug.includes('\\') || hasControlCharacters(slug)) {
		return null;
	}

	const section = match[1] === 'kegiatan' ? 'acara' : match[1];
	return `/${section}/${slug}`;
}

function isAuthenticationPath(pathname: string): boolean {
	return pathname === '/admin/login' || pathname === '/admin/mfa' || pathname === '/admin/invite';
}

function getApplicationRedirectDestination(destination: string): string {
	return destination.replace(/^\/acara(?=\/)/, '/kegiatan');
}

function hardenResponse(response: Response, event: Parameters<Handle>[0]['event']): Response {
	return applyResponseHardening(response, {
		pathname: event.url.pathname,
		method: event.request.method,
		supabaseUrl: PUBLIC_SUPABASE_URL
	});
}

function adminRedirect(
	event: Parameters<Handle>[0]['event'],
	status: number,
	location: string
): Response {
	return hardenResponse(new Response(null, { status, headers: { Location: location } }), event);
}

function adminError(
	event: Parameters<Handle>[0]['event'],
	status: number,
	message: string
): Response {
	return hardenResponse(
		new Response(JSON.stringify({ message }), {
			status,
			headers: { 'Content-Type': 'application/json; charset=utf-8' }
		}),
		event
	);
}

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.supabase = null;
	event.locals.user = null;
	event.locals.assuranceLevel = null;
	event.locals.profile = null;

	if (PUBLIC_SUPABASE_URL && PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
		event.locals.supabase = createServerSupabaseClient(event.cookies, (headers) =>
			event.setHeaders(headers)
		);
	}

	if (event.request.method === 'GET' || event.request.method === 'HEAD') {
		const oldPath = getRedirectLookupPath(event.url.pathname);
		if (oldPath) {
			const destination = await getPublicRedirect(event.locals.supabase, oldPath);
			if (destination) {
				return hardenResponse(
					new Response(null, {
						status: 301,
						headers: { Location: getApplicationRedirectDestination(destination) }
					}),
					event
				);
			}
		}
	}

	if (isAdminPath(event.url.pathname) && !isAuthenticationPath(event.url.pathname)) {
		const supabase = event.locals.supabase;
		if (!supabase) return adminError(event, 503, 'Supabase Auth is not configured.');

		const { data: userData, error: userError } = await supabase.auth.getUser();
		if (userError) {
			if (userError.status === 400 || userError.status === 401 || userError.status === 403) {
				return adminRedirect(event, 303, '/admin/login');
			}
			return adminError(event, 503, 'Supabase Auth could not verify this session.');
		}
		if (!userData.user) return adminRedirect(event, 303, '/admin/login');
		event.locals.user = userData.user;

		const { data: assuranceData, error: assuranceError } =
			await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
		if (assuranceError)
			return adminError(event, 503, 'Supabase Auth could not verify this session.');

		event.locals.assuranceLevel = assuranceData.currentLevel;
		let profile = null;
		if (assuranceData.currentLevel === 'aal2') {
			const { data, error: profileError } = await supabase
				.from('profiles')
				.select('*')
				.eq('id', userData.user.id)
				.maybeSingle();
			if (profileError) return adminError(event, 503, 'The staff profile could not be verified.');
			profile = data;
		}

		const guard = resolveAdminGuard({
			userId: userData.user.id,
			assuranceLevel: assuranceData.currentLevel,
			profile,
			pathname: event.url.pathname
		});

		if (guard.action === 'login') return adminRedirect(event, 303, '/admin/login');
		if (guard.action === 'mfa') return adminRedirect(event, 303, '/admin/mfa');
		if (guard.action === 'sign-out') {
			const { error: signOutError } = await supabase.auth.signOut();
			if (signOutError)
				return adminError(event, 503, 'The inactive staff session could not be closed.');
			return adminRedirect(event, 303, '/admin/login');
		}
		if (guard.action === 'forbidden')
			return adminError(event, 403, 'Akses ini hanya tersedia untuk pengelola.');

		event.locals.profile = guard.profile;
	}
	const response = await resolve(event);
	return hardenResponse(response, event);
};

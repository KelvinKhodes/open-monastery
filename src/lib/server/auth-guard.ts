import type { Profile } from '#lib/types/database.js';

const ownerOnlyRoutes = [
	'/admin/donations',
	'/admin/settings',
	'/admin/users',
	'/admin/audit',
	'/admin/donasi',
	'/admin/pengaturan',
	'/admin/pengguna'
];

export type AdminGuardResult =
	| { action: 'login' }
	| { action: 'mfa' }
	| { action: 'sign-out' }
	| { action: 'forbidden' }
	| { action: 'allow'; profile: Profile };

export function isOwnerOnlyRoute(pathname: string): boolean {
	const normalizedPath = pathname.replace(/\/+$/, '') || '/';
	return ownerOnlyRoutes.some(
		(route) => normalizedPath === route || normalizedPath.startsWith(`${route}/`)
	);
}

export function resolveAdminGuard(input: {
	userId: string | null;
	assuranceLevel: string | null;
	profile: Profile | null;
	pathname: string;
}): AdminGuardResult {
	if (!input.userId) return { action: 'login' };
	if (input.assuranceLevel !== 'aal2') return { action: 'mfa' };
	if (!input.profile?.is_active || input.profile.id !== input.userId) {
		return { action: 'sign-out' };
	}
	if (isOwnerOnlyRoute(input.pathname) && input.profile.role !== 'owner') {
		return { action: 'forbidden' };
	}

	return { action: 'allow', profile: input.profile };
}

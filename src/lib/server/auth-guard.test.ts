import { describe, expect, it } from 'vitest';
import { isOwnerOnlyRoute, resolveAdminGuard } from './auth-guard.js';

const activeEditor = {
	id: 'staff-1',
	role: 'editor' as const,
	display_name: 'Editor',
	is_active: true,
	created_at: '',
	updated_at: ''
};

const activeOwner = { ...activeEditor, role: 'owner' as const };

describe('admin access guard', () => {
	it('sends unauthenticated requests to login', () => {
		expect(
			resolveAdminGuard({
				userId: null,
				assuranceLevel: null,
				profile: null,
				pathname: '/admin'
			})
		).toEqual({ action: 'login' });
	});

	it('requires MFA before checking profile access', () => {
		expect(
			resolveAdminGuard({
				userId: activeEditor.id,
				assuranceLevel: 'aal1',
				profile: null,
				pathname: '/admin'
			})
		).toEqual({ action: 'mfa' });
	});

	it('signs out users with missing or inactive profiles after MFA', () => {
		expect(
			resolveAdminGuard({
				userId: activeEditor.id,
				assuranceLevel: 'aal2',
				profile: null,
				pathname: '/admin'
			})
		).toEqual({ action: 'sign-out' });
		expect(
			resolveAdminGuard({
				userId: activeEditor.id,
				assuranceLevel: 'aal2',
				profile: { ...activeEditor, is_active: false },
				pathname: '/admin'
			})
		).toEqual({ action: 'sign-out' });
	});

	it('blocks editors from owner-only routes and allows owners', () => {
		expect(isOwnerOnlyRoute('/admin/donasi')).toBe(true);
		expect(isOwnerOnlyRoute('/admin/donations')).toBe(true);
		expect(isOwnerOnlyRoute('/admin/settings')).toBe(true);
		expect(isOwnerOnlyRoute('/admin/users')).toBe(true);
		expect(isOwnerOnlyRoute('/admin/audit')).toBe(true);
		expect(isOwnerOnlyRoute('/admin/pengaturan/identitas')).toBe(true);
		expect(isOwnerOnlyRoute('/admin')).toBe(false);
		expect(
			resolveAdminGuard({
				userId: activeEditor.id,
				assuranceLevel: 'aal2',
				profile: activeEditor,
				pathname: '/admin/pengguna'
			})
		).toEqual({ action: 'forbidden' });
		expect(
			resolveAdminGuard({
				userId: activeOwner.id,
				assuranceLevel: 'aal2',
				profile: activeOwner,
				pathname: '/admin/donasi'
			})
		).toEqual({ action: 'allow', profile: activeOwner });
	});

	it('does not authorize a profile for a different identity', () => {
		expect(
			resolveAdminGuard({
				userId: 'other-user',
				assuranceLevel: 'aal2',
				profile: activeEditor,
				pathname: '/admin'
			})
		).toEqual({ action: 'sign-out' });
	});
});

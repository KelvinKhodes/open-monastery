import { describe, expect, it } from 'vitest';
import type { AuditLogsRow, Profile } from '#lib/types/database.js';
import {
	canUseOwnerPanel,
	formatAuditSummary,
	getStaffChangeError,
	matchesAuditFilters,
	parseAuditFilters
} from './owner-admin.js';

const activeOwner: Profile = {
	id: '11111111-1111-4111-8111-111111111111',
	role: 'owner',
	display_name: 'Pengelola',
	is_active: true,
	created_at: '',
	updated_at: ''
};

const activeEditor: Profile = {
	...activeOwner,
	id: '55555555-5555-4555-8555-555555555555',
	role: 'editor'
};

const auditRecord: AuditLogsRow = {
	id: '22222222-2222-4222-8222-222222222222',
	actor_profile_id: activeOwner.id,
	action: 'update',
	entity_table: 'donation_methods',
	entity_id: '33333333-3333-4333-8333-333333333333',
	before_data: { account_number: '12345' },
	after_data: { account_number: '67890' },
	created_at: '2026-12-15T12:30:00.000Z'
};

describe('owner-only access checks', () => {
	it('allows only the matching active owner with an aal2 session', () => {
		expect(
			canUseOwnerPanel({
				userId: activeOwner.id,
				assuranceLevel: 'aal2',
				profile: activeOwner
			})
		).toBe(true);
		expect(
			canUseOwnerPanel({
				userId: activeEditor.id,
				assuranceLevel: 'aal2',
				profile: activeEditor
			})
		).toBe(false);
		expect(
			canUseOwnerPanel({
				userId: activeOwner.id,
				assuranceLevel: 'aal1',
				profile: activeOwner
			})
		).toBe(false);
		expect(
			canUseOwnerPanel({
				userId: '44444444-4444-4444-8444-444444444444',
				assuranceLevel: 'aal2',
				profile: activeOwner
			})
		).toBe(false);
	});

	it('rejects self role or active-state changes', () => {
		expect(
			getStaffChangeError({
				actorId: activeOwner.id,
				targetId: activeOwner.id,
				currentRole: 'owner',
				currentActive: true,
				nextRole: 'editor',
				nextActive: true,
				activeOwnerCount: 2
			})
		).toBe('self-change');
		expect(
			getStaffChangeError({
				actorId: activeOwner.id,
				targetId: activeOwner.id,
				currentRole: 'owner',
				currentActive: true,
				nextRole: 'owner',
				nextActive: false,
				activeOwnerCount: 2
			})
		).toBe('self-change');
	});

	it('protects the last active owner while allowing a change when another remains', () => {
		const change = {
			actorId: activeOwner.id,
			targetId: activeEditor.id,
			currentRole: 'owner' as const,
			currentActive: true,
			nextRole: 'editor' as const,
			nextActive: true
		};
		expect(getStaffChangeError({ ...change, activeOwnerCount: 1 })).toBe('last-owner');
		expect(getStaffChangeError({ ...change, activeOwnerCount: 2 })).toBeNull();
	});
});

describe('audit formatting and filters', () => {
	it('formats action summaries in Indonesian', () => {
		expect(formatAuditSummary(auditRecord)).toBe('Mengubah informasi donasi.');
		expect(formatAuditSummary({ ...auditRecord, action: 'insert', entity_table: 'profiles' })).toBe(
			'Menambahkan akun staf.'
		);
	});

	it('parses safe filters and matches a full inclusive date range', () => {
		const filters = parseAuditFilters(
			new URLSearchParams({
				table: 'donation_methods',
				action: 'update',
				actor: activeOwner.id,
				from: '2026-12-15',
				to: '2026-12-15'
			})
		);
		expect(filters).toEqual({
			table: 'donation_methods',
			action: 'update',
			actor: activeOwner.id,
			from: '2026-12-15',
			to: '2026-12-15'
		});
		expect(matchesAuditFilters(auditRecord, filters)).toBe(true);
		expect(
			matchesAuditFilters({ ...auditRecord, created_at: '2026-12-16T00:00:00.000Z' }, filters)
		).toBe(false);
	});

	it('discards invalid audit filter values', () => {
		expect(
			parseAuditFilters(
				new URLSearchParams({
					table: 'profiles;drop',
					action: 'delete',
					actor: 'not-an-id',
					from: '2026-02-31',
					to: '2026-03-01'
				})
			)
		).toEqual({ table: '', action: 'delete', actor: '', from: '', to: '2026-03-01' });
	});
});

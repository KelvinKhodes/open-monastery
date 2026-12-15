import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { id as copy } from '#lib/i18n/id.js';
import { getStaffChangeError, isUuid, requireOwnerContext } from '#lib/server/owner-admin.js';
import {
	createSupabaseAdminClient,
	isSupabaseAdminConfigured
} from '#lib/server/supabase-admin.js';

const c = copy.admin.ownerPanel.users;

export const load: PageServerLoad = async (event) => {
	const { client, adminId } = await requireOwnerContext(event);
	const { data: staff, error: staffError } = await client
		.from('profiles')
		.select('*')
		.order('display_name');
	if (staffError) error(503, c.unavailable);
	return {
		staff: staff ?? [],
		adminId,
		message:
			event.url.searchParams.get('invited') === '1'
				? c.invited
				: event.url.searchParams.get('updated') === '1'
					? c.updated
					: event.url.searchParams.get('mfa-reset') === '1'
						? c.resetDone
						: ''
	};
};

function readText(formData: FormData, name: string): string | null {
	const value = formData.get(name);
	return typeof value === 'string' ? value.trim() : null;
}

export const actions: Actions = {
	invite: async (event) => {
		const { client } = await requireOwnerContext(event);
		const formData = await event.request.formData();
		const displayName = readText(formData, 'display_name');
		const email = readText(formData, 'email')?.toLowerCase() ?? '';
		const role = readText(formData, 'role');
		if (
			!displayName ||
			displayName.length > 120 ||
			!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
			email.length > 254 ||
			(role !== 'owner' && role !== 'editor')
		) {
			return fail(400, { message: c.inviteFailed });
		}
		if (!isSupabaseAdminConfigured()) error(503, c.inviteFailed);

		const admin = createSupabaseAdminClient();
		const { data: invitation, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
			email,
			{ redirectTo: new URL('/admin/invite', event.url.origin).toString() }
		);
		if (inviteError) return fail(400, { message: c.inviteFailed });
		if (!invitation.user) error(503, c.inviteFailed);

		const { error: profileError } = await client.from('profiles').insert({
			id: invitation.user.id,
			role,
			display_name: displayName,
			is_active: true
		});
		if (profileError) {
			const { error: cleanupError } = await admin.auth.admin.deleteUser(invitation.user.id);
			if (cleanupError) {
				console.error('Failed to remove an invited Auth identity after profile creation failed.');
				return fail(503, { message: c.inviteFailed });
			}
			return fail(400, { message: c.inviteFailed });
		}
		redirect(303, '/admin/users?invited=1');
	},
	update: async (event) => {
		const { client, adminId } = await requireOwnerContext(event);
		const formData = await event.request.formData();
		const targetId = readText(formData, 'id') ?? '';
		const nextRole = readText(formData, 'role');
		const activeValue = readText(formData, 'is_active');
		if (
			!isUuid(targetId) ||
			(nextRole !== 'owner' && nextRole !== 'editor') ||
			(activeValue !== 'true' && activeValue !== 'false') ||
			formData.get('confirm_action') !== 'on'
		) {
			return fail(400, { message: c.updateFailed });
		}

		const { data: target, error: targetError } = await client
			.from('profiles')
			.select('*')
			.eq('id', targetId)
			.maybeSingle();
		if (targetError) error(503, c.updateFailed);
		if (!target) error(404, copy.admin.content.notFound);
		const { count, error: ownerCountError } = await client
			.from('profiles')
			.select('id', { count: 'exact', head: true })
			.eq('role', 'owner')
			.eq('is_active', true);
		if (ownerCountError || count === null) error(503, c.updateFailed);

		const nextActive = activeValue === 'true';
		const protection = getStaffChangeError({
			actorId: adminId,
			targetId,
			currentRole: target.role,
			currentActive: target.is_active,
			nextRole,
			nextActive,
			activeOwnerCount: count
		});
		if (protection === 'self-change') return fail(400, { message: c.confirmSelf });
		if (protection === 'last-owner') return fail(400, { message: c.confirmLastOwner });

		const { data, error: updateError } = await client
			.from('profiles')
			.update({ role: nextRole, is_active: nextActive })
			.eq('id', targetId)
			.select('id')
			.maybeSingle();
		if (updateError) {
			if (updateError.code === '23514') return fail(400, { message: c.confirmLastOwner });
			error(503, c.updateFailed);
		}
		if (!data) error(404, copy.admin.content.notFound);
		redirect(303, '/admin/users?updated=1');
	},
	resetMfa: async (event) => {
		const { client, adminId } = await requireOwnerContext(event);
		const formData = await event.request.formData();
		const targetId = readText(formData, 'id') ?? '';
		if (!isUuid(targetId) || targetId === adminId || formData.get('confirm_mfa') !== 'on') {
			return fail(400, { message: c.resetFailed });
		}
		const { data: target, error: targetError } = await client
			.from('profiles')
			.select('id')
			.eq('id', targetId)
			.maybeSingle();
		if (targetError) error(503, c.resetFailed);
		if (!target) error(404, copy.admin.content.notFound);
		if (!isSupabaseAdminConfigured()) error(503, c.resetFailed);

		const admin = createSupabaseAdminClient();
		const { data, error: listError } = await admin.auth.admin.mfa.listFactors({
			userId: targetId
		});
		if (listError) error(503, c.resetFailed);
		const totpFactors = data.factors.filter((factor) => factor.factor_type === 'totp');
		if (totpFactors.length === 0) return fail(400, { message: c.noFactors });

		for (const factor of totpFactors) {
			const { error: deleteError } = await admin.auth.admin.mfa.deleteFactor({
				userId: targetId,
				id: factor.id
			});
			if (deleteError) {
				console.error('A staff TOTP factor could not be reset.');
				return fail(503, { message: c.resetFailed });
			}
		}
		redirect(303, '/admin/users?mfa-reset=1');
	}
};

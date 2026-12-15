import { error, redirect } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';
import { id as copy } from '#lib/i18n/id.js';
import type { AuditLogsRow, Database, Profile } from '#lib/types/database.js';

type OwnerContextInput = {
	userId: string | null;
	assuranceLevel: string | null;
	profile: Profile | null;
};

export function canUseOwnerPanel(input: OwnerContextInput): input is OwnerContextInput & {
	userId: string;
	profile: Profile & { role: 'owner'; is_active: true };
} {
	return Boolean(
		input.userId &&
		input.assuranceLevel === 'aal2' &&
		input.profile?.id === input.userId &&
		input.profile.is_active &&
		input.profile.role === 'owner'
	);
}

export async function requireOwnerContext(event: RequestEvent) {
	const client = event.locals.supabase;
	if (!client) error(503, copy.admin.ownerPanel.errors.unavailable);

	const { data: userData, error: userError } = await client.auth.getUser();
	if (userError) {
		if (userError.status === 400 || userError.status === 401 || userError.status === 403) {
			redirect(303, '/admin/login');
		}
		error(503, copy.admin.ownerPanel.errors.session);
	}
	if (!userData.user) redirect(303, '/admin/login');

	const { data: assuranceData, error: assuranceError } =
		await client.auth.mfa.getAuthenticatorAssuranceLevel();
	if (assuranceError) error(503, copy.admin.ownerPanel.errors.session);
	if (assuranceData.currentLevel !== 'aal2') redirect(303, '/admin/mfa');

	const { data: profile, error: profileError } = await client
		.from('profiles')
		.select('*')
		.eq('id', userData.user.id)
		.maybeSingle();
	if (profileError) error(503, copy.admin.ownerPanel.errors.profile);
	const ownerInput = {
		userId: userData.user.id,
		assuranceLevel: assuranceData.currentLevel,
		profile
	};
	if (!canUseOwnerPanel(ownerInput)) {
		error(403, copy.admin.ownerPanel.errors.ownerRequired);
	}

	return { client, adminId: userData.user.id, profile: ownerInput.profile };
}

export type StaffChange = {
	actorId: string;
	targetId: string;
	currentRole: Profile['role'];
	currentActive: boolean;
	nextRole: Profile['role'];
	nextActive: boolean;
	activeOwnerCount: number;
};

export type StaffChangeError = 'self-change' | 'last-owner' | null;

export function getStaffChangeError(change: StaffChange): StaffChangeError {
	if (
		change.actorId === change.targetId &&
		(change.currentRole !== change.nextRole || change.currentActive !== change.nextActive)
	) {
		return 'self-change';
	}
	if (
		change.currentRole === 'owner' &&
		change.currentActive &&
		(change.nextRole !== 'owner' || !change.nextActive) &&
		change.activeOwnerCount <= 1
	) {
		return 'last-owner';
	}
	return null;
}

export type AuditTable = AuditLogsRow['entity_table'];
export type AuditAction = AuditLogsRow['action'];

export type AuditFilters = {
	table: AuditTable | '';
	action: AuditAction | '';
	actor: string;
	from: string;
	to: string;
};

const auditTables: AuditTable[] = ['profiles', 'donation_methods', 'site_settings'];
const auditActions: AuditAction[] = ['insert', 'update', 'delete'];

export function parseAuditFilters(params: URLSearchParams): AuditFilters {
	const table = params.get('table') ?? '';
	const action = params.get('action') ?? '';
	const from = params.get('from') ?? '';
	const to = params.get('to') ?? '';
	return {
		table: auditTables.includes(table as AuditTable) ? (table as AuditTable) : '',
		action: auditActions.includes(action as AuditAction) ? (action as AuditAction) : '',
		actor: isUuid(params.get('actor') ?? '') ? (params.get('actor') ?? '') : '',
		from: isDateOnly(from) ? from : '',
		to: isDateOnly(to) ? to : ''
	};
}

export function matchesAuditFilters(log: AuditLogsRow, filters: AuditFilters): boolean {
	const timestamp = Date.parse(log.created_at);
	return (
		(!filters.table || log.entity_table === filters.table) &&
		(!filters.action || log.action === filters.action) &&
		(!filters.actor || log.actor_profile_id === filters.actor) &&
		(!filters.from || timestamp >= Date.parse(`${filters.from}T00:00:00.000Z`)) &&
		(!filters.to || timestamp < Date.parse(`${nextDate(filters.to)}T00:00:00.000Z`))
	);
}

export function formatAuditSummary(log: AuditLogsRow): string {
	const words = copy.admin.ownerPanel.audit.summaryWords;
	return `${words[log.action]} ${words[log.entity_table]}.`;
}

export function isUuid(value: string): boolean {
	return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function isDateOnly(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00.000Z`);
	return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function nextDate(value: string): string {
	const date = new Date(`${value}T00:00:00.000Z`);
	date.setUTCDate(date.getUTCDate() + 1);
	return date.toISOString().slice(0, 10);
}

export async function loadOwnerAuditLogs(
	client: SupabaseClient<Database>,
	filters: AuditFilters
): Promise<AuditLogsRow[]> {
	let query = client
		.from('audit_logs')
		.select('*')
		.order('created_at', { ascending: false })
		.limit(200);
	if (filters.table) query = query.eq('entity_table', filters.table);
	if (filters.action) query = query.eq('action', filters.action);
	if (filters.actor) query = query.eq('actor_profile_id', filters.actor);
	if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00.000Z`);
	if (filters.to) query = query.lt('created_at', `${nextDate(filters.to)}T00:00:00.000Z`);
	const { data: logs, error: logsError } = await query;
	if (logsError) error(503, copy.admin.ownerPanel.audit.unavailable);
	return logs ?? [];
}

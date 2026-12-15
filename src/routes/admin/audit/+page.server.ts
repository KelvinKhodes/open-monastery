import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { id as copy } from '#lib/i18n/id.js';
import {
	formatAuditSummary,
	loadOwnerAuditLogs,
	parseAuditFilters,
	requireOwnerContext
} from '#lib/server/owner-admin.js';

const c = copy.admin.ownerPanel.audit;

export const load: PageServerLoad = async (event) => {
	const { client } = await requireOwnerContext(event);
	const filters = parseAuditFilters(event.url.searchParams);
	const [logs, staffResult, settingsResult] = await Promise.all([
		loadOwnerAuditLogs(client, filters),
		client.from('profiles').select('*').order('display_name').limit(500),
		client.from('site_settings').select('timezone').eq('id', true).maybeSingle()
	]);
	if (staffResult.error || settingsResult.error) error(503, c.unavailable);
	return {
		filters,
		logs: logs.map((log) => ({ ...log, summary: formatAuditSummary(log) })),
		staff: staffResult.data ?? [],
		timezone: settingsResult.data?.timezone ?? 'Asia/Jakarta'
	};
};

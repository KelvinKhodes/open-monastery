import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { id as copy } from '#lib/i18n/id.js';
import { isUuid, requireOwnerContext } from '#lib/server/owner-admin.js';

const c = copy.admin.ownerPanel.donations;

export const load: PageServerLoad = async (event) => {
	const { client } = await requireOwnerContext(event);
	const view = event.url.searchParams.get('view') === 'trash' ? 'trash' : 'active';
	let methodsQuery = client
		.from('donation_methods')
		.select('*')
		.order('sort_order')
		.order('created_at', { ascending: false });
	methodsQuery =
		view === 'trash'
			? methodsQuery.not('deleted_at', 'is', null)
			: methodsQuery.is('deleted_at', null);
	const { data: methods, error: methodsError } = await methodsQuery;
	if (methodsError) error(503, c.unavailable);

	const assignedIds = [
		...new Set(
			(methods ?? [])
				.map((method) => method.qr_media_id)
				.filter((mediaId): mediaId is string => mediaId !== null)
		)
	];
	const { data: recentAssets, error: assetsError } = await client
		.from('media')
		.select('id,storage_path,alt_text')
		.eq('storage_bucket', 'private-donations')
		.order('created_at', { ascending: false })
		.limit(200);
	if (assetsError) error(503, c.unavailable);

	let assignedAssets: typeof recentAssets = [];
	if (assignedIds.length > 0) {
		const { data, error: assignedError } = await client
			.from('media')
			.select('id,storage_path,alt_text')
			.in('id', assignedIds)
			.eq('storage_bucket', 'private-donations');
		if (assignedError) error(503, c.unavailable);
		assignedAssets = data;
	}

	const assets = new Map(
		[...(recentAssets ?? []), ...(assignedAssets ?? [])].map((asset) => [asset.id, asset])
	);
	const qrMedia = await Promise.all(
		[...assets.values()].map(async (asset) => {
			const { data, error: signedError } = await client.storage
				.from('private-donations')
				.createSignedUrl(asset.storage_path, 300);
			if (signedError) error(503, c.unavailable);
			return { id: asset.id, alt_text: asset.alt_text, url: data.signedUrl };
		})
	);
	return {
		methods: methods ?? [],
		qrMedia,
		view,
		message:
			event.url.searchParams.get('saved') === '1'
				? c.saved
				: event.url.searchParams.get('trashed') === '1'
					? c.trashed
					: event.url.searchParams.get('restored') === '1'
						? c.restored
						: ''
	};
};

function readText(formData: FormData, name: string): string | null {
	const value = formData.get(name);
	return typeof value === 'string' ? value.trim() : null;
}

function readInteger(formData: FormData, name: string): number | null {
	const value = readText(formData, name);
	if (!value || !/^\d+$/.test(value)) return null;
	const number = Number(value);
	return Number.isSafeInteger(number) && number <= 10000 ? number : null;
}

function isDonationMethodType(value: string | null): value is 'bank_transfer' | 'qris' {
	return value === 'bank_transfer' || value === 'qris';
}

function validationFailed() {
	return fail(400, { message: c.invalid });
}

export const actions: Actions = {
	save: async (event) => {
		const { client, profile } = await requireOwnerContext(event);
		const formData = await event.request.formData();
		const methodId = readText(formData, 'id') ?? '';
		const methodType = readText(formData, 'method_type');
		const label = readText(formData, 'label');
		const instructions = readText(formData, 'instructions');
		const sortOrder = readInteger(formData, 'sort_order');
		const accountNumber = readText(formData, 'account_number') ?? '';
		const accountName = readText(formData, 'account_name') ?? '';
		const bankName = readText(formData, 'bank_name') ?? '';
		const qrMediaId = readText(formData, 'qr_media_id') ?? '';

		if (!isDonationMethodType(methodType)) return validationFailed();
		if (
			(methodId && !isUuid(methodId)) ||
			!label ||
			label.length > 160 ||
			instructions === null ||
			instructions.length > 1000 ||
			sortOrder === null ||
			formData.get('confirm_account_change') !== 'on'
		) {
			return validationFailed();
		}

		let qrAssetId: string | null = null;
		if (methodType === 'bank_transfer') {
			if (
				!bankName ||
				bankName.length > 120 ||
				!accountName ||
				accountName.length > 160 ||
				!accountNumber ||
				accountNumber.length > 40 ||
				!/^[0-9][0-9 -]{2,39}$/.test(accountNumber)
			) {
				return validationFailed();
			}
		} else {
			if (!isUuid(qrMediaId)) return validationFailed();
			const { data: qrAsset, error: qrError } = await client
				.from('media')
				.select('id')
				.eq('id', qrMediaId)
				.eq('storage_bucket', 'private-donations')
				.maybeSingle();
			if (qrError) error(503, c.actionUnavailable);
			if (!qrAsset) return validationFailed();
			qrAssetId = qrAsset.id;
		}

		const values = {
			method_type: methodType,
			label,
			bank_name: methodType === 'bank_transfer' ? bankName : null,
			account_name: methodType === 'bank_transfer' ? accountName : null,
			account_number: methodType === 'bank_transfer' ? accountNumber : null,
			instructions: instructions || null,
			qr_media_id: qrAssetId,
			sort_order: sortOrder,
			is_published: formData.get('is_published') === 'on',
			updated_by: profile.id
		};

		const result = methodId
			? await client
					.from('donation_methods')
					.update(values)
					.eq('id', methodId)
					.select('id')
					.maybeSingle()
			: await client
					.from('donation_methods')
					.insert({ ...values, created_by: profile.id })
					.select('id')
					.maybeSingle();
		if (result.error) error(503, c.actionUnavailable);
		if (!result.data) error(404, copy.admin.content.notFound);
		redirect(303, '/admin/donations?saved=1');
	},
	trash: async (event) => {
		const { client } = await requireOwnerContext(event);
		const formData = await event.request.formData();
		const methodId = readText(formData, 'id') ?? '';
		if (!isUuid(methodId) || formData.get('confirm_trash') !== 'on') {
			return fail(400, { message: c.actionUnavailable });
		}
		const { data, error: updateError } = await client
			.from('donation_methods')
			.update({ deleted_at: new Date().toISOString() })
			.eq('id', methodId)
			.is('deleted_at', null)
			.select('id')
			.maybeSingle();
		if (updateError) error(503, c.actionUnavailable);
		if (!data) error(404, copy.admin.content.notFound);
		redirect(303, '/admin/donations?trashed=1');
	},
	restore: async (event) => {
		const { client } = await requireOwnerContext(event);
		const formData = await event.request.formData();
		const methodId = readText(formData, 'id') ?? '';
		if (!isUuid(methodId)) return fail(400, { message: c.actionUnavailable });
		const { data: record, error: readError } = await client
			.from('donation_methods')
			.select('deleted_at')
			.eq('id', methodId)
			.not('deleted_at', 'is', null)
			.maybeSingle();
		if (readError) error(503, c.actionUnavailable);
		if (!record?.deleted_at) error(404, copy.admin.content.notFound);
		if (Date.now() - Date.parse(record.deleted_at) > 30 * 24 * 60 * 60 * 1000) {
			return fail(400, { message: c.restoreExpired });
		}
		const { data, error: restoreError } = await client
			.from('donation_methods')
			.update({ deleted_at: null })
			.eq('id', methodId)
			.select('id')
			.maybeSingle();
		if (restoreError) error(503, c.actionUnavailable);
		if (!data) error(404, copy.admin.content.notFound);
		redirect(303, '/admin/donations?restored=1');
	}
};

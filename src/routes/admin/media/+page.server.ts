import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { id } from '#lib/i18n/id.js';
import { loadMediaLibrary, loadMediaUsage, requireMediaContext } from '#lib/server/media.js';

const c = id.admin.media;

export const load: PageServerLoad = async ({ locals, url }) => {
	const { client, profile } = requireMediaContext({ locals });
	return {
		records: await loadMediaLibrary(client, profile.role),
		role: profile.role,
		uploadBucket:
			profile.role === 'owner' && url.searchParams.get('bucket') === 'private-donations'
				? 'private-donations'
				: 'public-images',
		message:
			url.searchParams.get('uploaded') === '1'
				? c.uploaded
				: url.searchParams.get('updated') === '1'
					? c.updated
					: url.searchParams.get('deleted') === '1'
						? c.deleted
						: ''
	};
};

export const actions: Actions = {
	update: async (event) => {
		const { client } = requireMediaContext(event);
		const formData = await event.request.formData();
		const mediaId = formData.get('id');
		const altText = formData.get('alt_text');
		const caption = formData.get('caption');
		if (
			typeof mediaId !== 'string' ||
			!/^[0-9a-f-]{36}$/i.test(mediaId) ||
			typeof altText !== 'string' ||
			altText.trim().length === 0 ||
			altText.trim().length > 500 ||
			typeof caption !== 'string' ||
			caption.length > 1000
		) {
			return fail(400, { message: c.uploadFailed, id: typeof mediaId === 'string' ? mediaId : '' });
		}
		const { data, error: updateError } = await client
			.from('media')
			.update({ alt_text: altText.trim(), caption: caption.trim() })
			.eq('id', mediaId)
			.select('id')
			.maybeSingle();
		if (updateError) error(503, c.updateUnavailable);
		if (!data) error(404, id.admin.content.notFound);
		redirect(303, '/admin/media?updated=1');
	},
	delete: async (event) => {
		const { client } = requireMediaContext(event);
		const formData = await event.request.formData();
		const mediaId = formData.get('id');
		if (typeof mediaId !== 'string' || !/^[0-9a-f-]{36}$/i.test(mediaId)) {
			return fail(400, { message: c.deleteUnavailable });
		}
		const { data: record, error: readError } = await client
			.from('media')
			.select('*')
			.eq('id', mediaId)
			.maybeSingle();
		if (readError) error(503, c.deleteUnavailable);
		if (!record) error(404, id.admin.content.notFound);
		if ((await loadMediaUsage(client)).get(mediaId)) {
			return fail(400, { message: c.referenced, id: mediaId });
		}

		const { data: deleted, error: deleteError } = await client
			.from('media')
			.delete()
			.eq('id', mediaId)
			.select('id')
			.maybeSingle();
		if (deleteError?.code === '23503') return fail(400, { message: c.referenced, id: mediaId });
		if (deleteError) error(503, c.deleteUnavailable);
		if (!deleted) error(404, id.admin.content.notFound);

		const { error: storageError } = await client.storage
			.from(record.storage_bucket)
			.remove([record.storage_path]);
		if (storageError) {
			const { error: restoreError } = await client.from('media').insert(record);
			if (restoreError) error(503, c.cleanupFailed);
			return fail(503, { message: c.cleanupFailed, id: mediaId });
		}
		redirect(303, '/admin/media?deleted=1');
	}
};

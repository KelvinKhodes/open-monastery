import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { id } from '#lib/i18n/id.js';
import { canRestoreDeletedAt, generateSlug } from '#lib/server/admin-content.js';
import { loadPublicPickerMedia, moveGalleryItem, requireMediaContext } from '#lib/server/media.js';

const c = id.admin.gallery;

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const { client, profile } = requireMediaContext({ locals });
	if (!isUuid(params.id)) error(404, c.notFound);
	const { data: album, error: albumError } = await client
		.from('gallery_albums')
		.select(
			'id,title,slug,description,cover_media_id,sort_order,is_published,published_at,deleted_at'
		)
		.eq('id', params.id)
		.maybeSingle();
	if (albumError) error(503, c.unavailable);
	if (!album) error(404, c.notFound);
	const { data: rows, error: itemsError } = await client
		.from('gallery_items')
		.select(
			'id,album_id,title,caption,media_id,captured_on,sort_order,is_published,published_at,deleted_at,created_at'
		)
		.eq('album_id', params.id)
		.order('sort_order', { ascending: true })
		.order('created_at', { ascending: true })
		.limit(1000);
	if (itemsError) error(503, c.unavailable);
	const view = url.searchParams.get('view') === 'trash' ? 'trash' : 'active';
	const items = (rows ?? []).filter((item) =>
		view === 'trash' ? canRestoreDeletedAt(item.deleted_at) : item.deleted_at === null
	);
	const media = await loadPublicPickerMedia(client);
	return {
		album,
		items,
		media,
		view,
		role: profile.role,
		message: url.searchParams.get('saved') === '1' ? id.admin.content.saved : ''
	};
};

export const actions: Actions = {
	save: async (event) => {
		const { client, profile } = requireMediaContext(event);
		const albumId = requireAlbumId(event.params.id);
		const formData = await event.request.formData();
		const values = readAlbumForm(formData);
		const errors = validateAlbum(values);
		if (Object.keys(errors).length) return fail(400, { message: c.saveFailed, errors, values });
		if (!(await isGeneralMedia(client, values.cover_media_id))) {
			return fail(400, {
				message: c.saveFailed,
				errors: { cover_media_id: id.admin.media.invalidType },
				values
			});
		}
		const slug = await availableSlug(client, values.slug || generateSlug(values.title), albumId);
		if (!slug) {
			return fail(400, { message: c.slugConflict, errors: { slug: c.slugConflict }, values });
		}
		const { data: current, error: readError } = await client
			.from('gallery_albums')
			.select('published_at')
			.eq('id', albumId)
			.maybeSingle();
		if (readError) error(503, c.unavailable);
		if (!current) error(404, c.notFound);
		const publishedAt = values.is_published
			? (current.published_at ?? new Date().toISOString())
			: null;
		const { data, error: updateError } = await client
			.from('gallery_albums')
			.update({
				title: values.title,
				slug,
				description: values.description || null,
				cover_media_id: values.cover_media_id || null,
				sort_order: values.sort_order,
				is_published: values.is_published,
				published_at: publishedAt,
				updated_by: profile.id
			})
			.eq('id', albumId)
			.select('id')
			.maybeSingle();
		if (updateError?.code === '23505') {
			return fail(400, { message: c.slugConflict, errors: { slug: c.slugConflict }, values });
		}
		if (updateError) error(503, c.saveFailed);
		if (!data) error(404, c.notFound);
		redirect(303, `/admin/gallery/${albumId}?saved=1`);
	},
	trash: async (event) => {
		const { client } = requireMediaContext(event);
		const albumId = requireAlbumId(event.params.id);
		const { data, error: updateError } = await client
			.from('gallery_albums')
			.update({ deleted_at: new Date().toISOString() })
			.eq('id', albumId)
			.is('deleted_at', null)
			.select('id')
			.maybeSingle();
		if (updateError) error(503, c.unavailable);
		if (!data) error(404, c.notFound);
		redirect(303, '/admin/gallery?view=trash');
	},
	restore: async (event) => {
		const { client } = requireMediaContext(event);
		const albumId = requireAlbumId(event.params.id);
		const { data: current, error: readError } = await client
			.from('gallery_albums')
			.select('deleted_at')
			.eq('id', albumId)
			.maybeSingle();
		if (readError) error(503, c.unavailable);
		if (!current || !canRestoreDeletedAt(current.deleted_at)) {
			return fail(400, { message: id.admin.content.expiredTrash });
		}
		const { data, error: updateError } = await client
			.from('gallery_albums')
			.update({ deleted_at: null })
			.eq('id', albumId)
			.select('id')
			.maybeSingle();
		if (updateError) error(503, c.unavailable);
		if (!data) error(404, c.notFound);
		redirect(303, `/admin/gallery/${albumId}?view=trash`);
	},
	addItem: async (event) => {
		const { client, profile } = requireMediaContext(event);
		const albumId = requireAlbumId(event.params.id);
		const formData = await event.request.formData();
		const title = formString(formData, 'title');
		const mediaId = formString(formData, 'media_id');
		const caption = formString(formData, 'caption');
		const capturedOn = formString(formData, 'captured_on');
		const published = formData.get('is_published') === 'on';
		const errors: Record<string, string> = {};
		if (!title) errors.title = c.required;
		if (title.length > 200 || caption.length > 1000) errors.title = c.saveFailed;
		if (!isUuid(mediaId)) errors.media_id = id.admin.media.invalidType;
		if (capturedOn && !isDate(capturedOn)) errors.captured_on = c.saveFailed;
		if (Object.keys(errors).length) return fail(400, { message: c.saveFailed, errors });
		if (!(await isGeneralMedia(client, mediaId))) {
			return fail(400, {
				message: c.saveFailed,
				errors: { media_id: id.admin.media.invalidType }
			});
		}
		const { data: album, error: albumError } = await client
			.from('gallery_albums')
			.select('id')
			.eq('id', albumId)
			.is('deleted_at', null)
			.maybeSingle();
		if (albumError) error(503, c.unavailable);
		if (!album) error(404, c.notFound);
		const { data: existing, error: listError } = await client
			.from('gallery_items')
			.select('sort_order')
			.eq('album_id', albumId);
		if (listError) error(503, c.itemUnavailable);
		const sortOrder = Math.max(-1, ...(existing ?? []).map((item) => item.sort_order)) + 1;
		const { error: insertError } = await client.from('gallery_items').insert({
			album_id: albumId,
			title,
			caption: caption || null,
			media_id: mediaId,
			captured_on: capturedOn || null,
			sort_order: sortOrder,
			is_published: published,
			published_at: published ? new Date().toISOString() : null,
			created_by: profile.id,
			updated_by: profile.id
		});
		if (insertError) error(503, c.itemUnavailable);
		redirect(303, `/admin/gallery/${albumId}`);
	},
	updateItem: async (event) => {
		const { client, profile } = requireMediaContext(event);
		const albumId = requireAlbumId(event.params.id);
		const formData = await event.request.formData();
		const itemId = formData.get('item_id');
		if (!isUuid(itemId)) return fail(400, { message: c.notFound });
		const title = formString(formData, 'title');
		const caption = formString(formData, 'caption');
		const capturedOn = formString(formData, 'captured_on');
		const published = formData.get('is_published') === 'on';
		if (!title || title.length > 200 || caption.length > 1000) {
			return fail(400, { message: c.saveFailed, errors: { title: c.required } });
		}
		if (capturedOn && !isDate(capturedOn)) {
			return fail(400, { message: c.saveFailed, errors: { captured_on: c.saveFailed } });
		}
		const { data: current, error: readError } = await client
			.from('gallery_items')
			.select('published_at')
			.eq('id', itemId)
			.eq('album_id', albumId)
			.maybeSingle();
		if (readError) error(503, c.itemUnavailable);
		if (!current) error(404, c.notFound);
		const { data, error: updateError } = await client
			.from('gallery_items')
			.update({
				title,
				caption: caption || null,
				captured_on: capturedOn || null,
				is_published: published,
				published_at: published ? (current.published_at ?? new Date().toISOString()) : null,
				updated_by: profile.id
			})
			.eq('id', itemId)
			.eq('album_id', albumId)
			.select('id')
			.maybeSingle();
		if (updateError) error(503, c.itemUnavailable);
		if (!data) error(404, c.notFound);
		redirect(303, `/admin/gallery/${albumId}?saved=1`);
	},
	trashItem: async (event) => {
		const { client } = requireMediaContext(event);
		const albumId = requireAlbumId(event.params.id);
		const formData = await event.request.formData();
		const itemId = formData.get('item_id');
		if (!isUuid(itemId)) return fail(400, { message: c.notFound });
		const { data, error: updateError } = await client
			.from('gallery_items')
			.update({ deleted_at: new Date().toISOString() })
			.eq('id', itemId)
			.eq('album_id', albumId)
			.is('deleted_at', null)
			.select('id')
			.maybeSingle();
		if (updateError) error(503, c.itemUnavailable);
		if (!data) error(404, c.notFound);
		redirect(303, `/admin/gallery/${albumId}`);
	},
	restoreItem: async (event) => {
		const { client } = requireMediaContext(event);
		const albumId = requireAlbumId(event.params.id);
		const formData = await event.request.formData();
		const itemId = formData.get('item_id');
		if (!isUuid(itemId)) return fail(400, { message: c.notFound });
		const { data: current, error: readError } = await client
			.from('gallery_items')
			.select('deleted_at')
			.eq('id', itemId)
			.eq('album_id', albumId)
			.maybeSingle();
		if (readError) error(503, c.itemUnavailable);
		if (!current || !canRestoreDeletedAt(current.deleted_at)) {
			return fail(400, { message: id.admin.content.expiredTrash });
		}
		const { data, error: updateError } = await client
			.from('gallery_items')
			.update({ deleted_at: null })
			.eq('id', itemId)
			.eq('album_id', albumId)
			.select('id')
			.maybeSingle();
		if (updateError) error(503, c.itemUnavailable);
		if (!data) error(404, c.notFound);
		redirect(303, `/admin/gallery/${albumId}?view=trash`);
	},
	moveItem: async (event) => {
		const { client } = requireMediaContext(event);
		const albumId = requireAlbumId(event.params.id);
		const formData = await event.request.formData();
		const itemId = formData.get('item_id');
		const direction = formData.get('direction');
		if (!isUuid(itemId) || (direction !== 'up' && direction !== 'down')) {
			return fail(400, { message: c.itemUnavailable });
		}
		const { data: items, error: queryError } = await client
			.from('gallery_items')
			.select('id,sort_order')
			.eq('album_id', albumId)
			.is('deleted_at', null);
		if (queryError) error(503, c.itemUnavailable);
		const reordered = moveGalleryItem(items ?? [], itemId, direction);
		const updates = reordered
			.filter(
				(item) => items?.find((current) => current.id === item.id)?.sort_order !== item.sort_order
			)
			.map((item) =>
				client
					.from('gallery_items')
					.update({ sort_order: item.sort_order })
					.eq('id', item.id)
					.eq('album_id', albumId)
			);
		const results = await Promise.all(updates);
		if (results.some((result) => result.error)) error(503, c.itemUnavailable);
		redirect(303, `/admin/gallery/${albumId}`);
	}
};

type AlbumValues = {
	title: string;
	slug: string;
	description: string;
	cover_media_id: string;
	sort_order: number;
	is_published: boolean;
};

function readAlbumForm(formData: FormData): AlbumValues {
	return {
		title: formString(formData, 'title'),
		slug: formString(formData, 'slug'),
		description: formString(formData, 'description'),
		cover_media_id: formString(formData, 'cover_media_id'),
		sort_order: Number(formData.get('sort_order')),
		is_published: formData.get('is_published') === 'on'
	};
}

function validateAlbum(values: AlbumValues): Record<string, string> {
	const errors: Record<string, string> = {};
	if (!values.title) errors.title = c.required;
	if (values.title.length > 200 || values.description.length > 5000) {
		errors.title = c.saveFailed;
	}
	if (values.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug)) {
		errors.slug = c.slugConflict;
	}
	if (
		!Number.isSafeInteger(values.sort_order) ||
		values.sort_order < 0 ||
		values.sort_order > 1_000_000
	) {
		errors.sort_order = c.orderInvalid;
	}
	return errors;
}

async function availableSlug(
	client: ReturnType<typeof requireMediaContext>['client'],
	requested: string,
	albumId?: string
) {
	const base = generateSlug(requested);
	for (let suffix = 1; suffix <= 100; suffix += 1) {
		const candidate = suffix === 1 ? base : `${base}-${suffix}`;
		let query = client
			.from('gallery_albums')
			.select('id')
			.eq('slug', candidate)
			.is('deleted_at', null);
		if (albumId) query = query.neq('id', albumId);
		const { data, error: queryError } = await query.limit(1);
		if (queryError) error(503, c.unavailable);
		if (!data?.length) return candidate;
	}
	return null;
}

async function isGeneralMedia(
	client: ReturnType<typeof requireMediaContext>['client'],
	mediaId: string
) {
	if (!mediaId) return true;
	if (!isUuid(mediaId)) return false;
	const { data, error: queryError } = await client
		.from('media')
		.select('storage_bucket')
		.eq('id', mediaId)
		.maybeSingle();
	if (queryError) error(503, id.admin.media.unavailable);
	return data?.storage_bucket === 'public-images' || data?.storage_bucket === 'site-media-public';
}

function requireAlbumId(value: string | undefined) {
	if (!value || !/^[0-9a-f-]{36}$/i.test(value)) error(404, c.notFound);
	return value;
}

function isUuid(value: FormDataEntryValue | null | string): value is string {
	return typeof value === 'string' && /^[0-9a-f-]{36}$/i.test(value);
}

function formString(formData: FormData, name: string) {
	const value = formData.get(name);
	return typeof value === 'string' ? value.trim() : '';
}

function isDate(value: string) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

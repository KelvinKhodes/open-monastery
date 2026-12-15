import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { id } from '#lib/i18n/id.js';
import { canRestoreDeletedAt, generateSlug } from '#lib/server/admin-content.js';
import { loadPublicPickerMedia, requireMediaContext } from '#lib/server/media.js';

const c = id.admin.gallery;

export const load: PageServerLoad = async ({ locals, url }) => {
	const { client, profile } = requireMediaContext({ locals });
	const { data, error: queryError } = await client
		.from('gallery_albums')
		.select(
			'id,title,slug,description,cover_media_id,sort_order,is_published,published_at,deleted_at,created_at'
		)
		.order('sort_order', { ascending: true })
		.order('created_at', { ascending: false })
		.limit(500);
	if (queryError) error(503, c.unavailable);
	const view = url.searchParams.get('view') === 'trash' ? 'trash' : 'active';
	const albums = (data ?? []).filter((album) =>
		view === 'trash' ? canRestoreDeletedAt(album.deleted_at) : album.deleted_at === null
	);
	const media = await loadPublicPickerMedia(client);
	return { albums, media, view, role: profile.role };
};

export const actions: Actions = {
	create: async (event) => {
		const { client, profile } = requireMediaContext(event);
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
		const slug = await availableSlug(client, values.slug || generateSlug(values.title));
		if (!slug) {
			return fail(400, { message: c.slugConflict, errors: { slug: c.slugConflict }, values });
		}
		const published = values.is_published;
		const { data, error: insertError } = await client
			.from('gallery_albums')
			.insert({
				title: values.title,
				slug,
				description: values.description || null,
				cover_media_id: values.cover_media_id || null,
				sort_order: values.sort_order,
				is_published: published,
				published_at: published ? new Date().toISOString() : null,
				created_by: profile.id,
				updated_by: profile.id
			})
			.select('id')
			.single();
		if (insertError?.code === '23505') {
			return fail(400, { message: c.slugConflict, errors: { slug: c.slugConflict }, values });
		}
		if (insertError) error(503, c.saveFailed);
		redirect(303, `/admin/gallery/${data.id}`);
	},
	toggle: async (event) => {
		const { client, profile } = requireMediaContext(event);
		const formData = await event.request.formData();
		const albumId = formData.get('id');
		if (!isUuid(albumId)) return fail(400, { message: c.notFound });
		const { data: current, error: readError } = await client
			.from('gallery_albums')
			.select('is_published,published_at')
			.eq('id', albumId)
			.maybeSingle();
		if (readError) error(503, c.unavailable);
		if (!current) error(404, c.notFound);
		const publish = !current.is_published;
		const { data, error: updateError } = await client
			.from('gallery_albums')
			.update({
				is_published: publish,
				published_at: publish ? (current.published_at ?? new Date().toISOString()) : null,
				updated_by: profile.id
			})
			.eq('id', albumId)
			.select('id')
			.maybeSingle();
		if (updateError) error(503, c.saveFailed);
		if (!data) error(404, c.notFound);
		redirect(303, '/admin/gallery');
	},
	trash: async (event) => {
		const { client } = requireMediaContext(event);
		const formData = await event.request.formData();
		const albumId = formData.get('id');
		if (!isUuid(albumId)) return fail(400, { message: c.notFound });
		const { data, error: updateError } = await client
			.from('gallery_albums')
			.update({ deleted_at: new Date().toISOString() })
			.eq('id', albumId)
			.is('deleted_at', null)
			.select('id')
			.maybeSingle();
		if (updateError) error(503, c.unavailable);
		if (!data) error(404, c.notFound);
		redirect(303, '/admin/gallery');
	},
	restore: async (event) => {
		const { client } = requireMediaContext(event);
		const formData = await event.request.formData();
		const albumId = formData.get('id');
		if (!isUuid(albumId)) return fail(400, { message: c.notFound });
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
		redirect(303, '/admin/gallery?view=trash');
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
	if (values.title.length > 200) errors.title = c.saveFailed;
	if (values.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug)) {
		errors.slug = c.slugConflict;
	}
	if (values.description.length > 5000) errors.description = c.saveFailed;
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
	requested: string
) {
	const base = generateSlug(requested);
	for (let suffix = 1; suffix <= 100; suffix += 1) {
		const candidate = suffix === 1 ? base : `${base}-${suffix}`;
		const { data, error: queryError } = await client
			.from('gallery_albums')
			.select('id')
			.eq('slug', candidate)
			.is('deleted_at', null)
			.limit(1);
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

function formString(formData: FormData, name: string) {
	const value = formData.get(name);
	return typeof value === 'string' ? value.trim() : '';
}

function isUuid(value: FormDataEntryValue | null | string): value is string {
	return typeof value === 'string' && /^[0-9a-f-]{36}$/i.test(value);
}

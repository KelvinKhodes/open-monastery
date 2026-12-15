import { error } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';
import { id as copy } from '#lib/i18n/id.js';
import { MAX_IMAGE_BYTES, IMAGE_MIME_TYPES } from '#lib/media/image-processor.js';
import type { ImageMimeType } from '#lib/media/image-processor.js';
import type { Database, Profile } from '#lib/types/database.js';

type Client = SupabaseClient<Database>;
export type MediaBucket = 'public-images' | 'private-donations';
export type PickerMedia = Awaited<ReturnType<typeof loadPublicPickerMedia>>[number];
export type VerifiedImage = { mimeType: ImageMimeType; width: number; height: number };

export class MediaValidationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'MediaValidationError';
	}
}

export function detectImageMimeType(bytes: Uint8Array): ImageMimeType | null {
	if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
		return 'image/jpeg';
	}
	if (
		bytes.length >= 8 &&
		bytes[0] === 0x89 &&
		bytes[1] === 0x50 &&
		bytes[2] === 0x4e &&
		bytes[3] === 0x47 &&
		bytes[4] === 0x0d &&
		bytes[5] === 0x0a &&
		bytes[6] === 0x1a &&
		bytes[7] === 0x0a
	) {
		return 'image/png';
	}
	if (
		bytes.length >= 12 &&
		readAscii(bytes, 0, 4) === 'RIFF' &&
		readAscii(bytes, 8, 4) === 'WEBP'
	) {
		return 'image/webp';
	}
	return null;
}

export async function validateImageFile(file: File): Promise<VerifiedImage> {
	if (file.size < 1 || file.size > MAX_IMAGE_BYTES) {
		throw new MediaValidationError(copy.admin.media.invalidSize);
	}
	if (!IMAGE_MIME_TYPES.includes(file.type as ImageMimeType)) {
		throw new MediaValidationError(copy.admin.media.invalidType);
	}
	const bytes = new Uint8Array(await file.arrayBuffer());
	const detectedType = detectImageMimeType(bytes);
	if (!detectedType || detectedType !== file.type) {
		throw new MediaValidationError(copy.admin.media.invalidContent);
	}
	const dimensions = readImageDimensions(bytes, detectedType);
	if (
		!dimensions ||
		dimensions.width < 1 ||
		dimensions.height < 1 ||
		Math.max(dimensions.width, dimensions.height) > 1600
	) {
		throw new MediaValidationError(copy.admin.media.invalidDimensions);
	}
	return { mimeType: detectedType, ...dimensions };
}

export function routeMediaBucket(role: Profile['role'], requested: string): MediaBucket {
	if (role !== 'editor' && role !== 'owner') {
		throw new MediaValidationError(copy.admin.media.uploadFailed);
	}
	if (requested === 'public-images') return requested;
	if (requested === 'private-donations' && role === 'owner') return requested;
	throw new MediaValidationError(copy.admin.media.uploadFailed);
}

export async function uploadMedia(client: Client, profile: Profile, formData: FormData) {
	const file = formData.get('file');
	const altText = formData.get('alt_text');
	const caption = formData.get('caption');
	if (!(file instanceof File)) throw new MediaValidationError(copy.admin.media.invalidType);
	if (typeof altText !== 'string' || altText.trim().length === 0 || altText.trim().length > 500) {
		throw new MediaValidationError(copy.admin.media.requiredAlt);
	}
	if (typeof caption !== 'string' || caption.length > 1000) {
		throw new MediaValidationError(copy.admin.media.uploadFailed);
	}
	const requestedBucket = formData.get('bucket');
	const bucket = routeMediaBucket(
		profile.role,
		requestedBucket === null
			? 'public-images'
			: typeof requestedBucket === 'string'
				? requestedBucket
				: ''
	);
	if (bucket === 'public-images' && formData.get('public_acknowledged') !== 'on') {
		throw new MediaValidationError(copy.admin.media.publicConfirmationRequired);
	}
	const { mimeType, width, height } = await validateImageFile(file);
	const mediaId = crypto.randomUUID();
	const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType.slice('image/'.length);
	const storagePath =
		bucket === 'private-donations'
			? `donations/${profile.id}/${mediaId}.${extension}`
			: `${mediaId}/${crypto.randomUUID()}.${extension}`;
	const { error: uploadError } = await client.storage.from(bucket).upload(storagePath, file, {
		contentType: mimeType,
		upsert: false,
		cacheControl: '31536000'
	});
	if (uploadError) {
		console.error('Storage rejected media upload.', uploadError.message);
		throw new Error(copy.admin.media.uploadFailed);
	}

	const record = {
		id: mediaId,
		storage_bucket: bucket,
		storage_path: storagePath,
		mime_type: mimeType,
		file_size_bytes: file.size,
		width,
		height,
		alt_text: altText.trim(),
		caption: caption.trim(),
		uploaded_by: profile.id
	};
	const { data, error: insertError } = await client
		.from('media')
		.insert(record)
		.select('*')
		.single();
	if (insertError) {
		console.error('Media metadata insert failed.', insertError.message);
		const { error: cleanupError } = await client.storage.from(bucket).remove([storagePath]);
		if (cleanupError) {
			console.error('Uploaded media cleanup failed.', cleanupError.message);
			throw new Error(copy.admin.media.cleanupFailed);
		}
		throw new Error(copy.admin.media.uploadFailed);
	}
	const url =
		bucket === 'public-images'
			? client.storage.from(bucket).getPublicUrl(storagePath).data.publicUrl
			: null;
	return { ...data, url, usageCount: 0 };
}

export function requireMediaContext(event: Pick<RequestEvent, 'locals'>) {
	const profile = event.locals.profile;
	if (
		!event.locals.supabase ||
		!event.locals.user ||
		event.locals.assuranceLevel !== 'aal2' ||
		!profile?.is_active ||
		(profile.role !== 'editor' && profile.role !== 'owner') ||
		profile.id !== event.locals.user.id
	) {
		error(403, copy.admin.content.errors.staffRequired);
	}
	return { client: event.locals.supabase, profile };
}

export function normalizeGalleryOrder<T extends { id: string; sort_order: number }>(
	items: T[]
): T[] {
	return [...items]
		.sort((left, right) => left.sort_order - right.sort_order || left.id.localeCompare(right.id))
		.map((item, index) => ({ ...item, sort_order: index }));
}

export function moveGalleryItem<T extends { id: string; sort_order: number }>(
	items: T[],
	itemId: string,
	direction: 'up' | 'down'
): T[] {
	const ordered = normalizeGalleryOrder(items);
	const index = ordered.findIndex((item) => item.id === itemId);
	if (index < 0) return ordered;
	const destination = direction === 'up' ? index - 1 : index + 1;
	if (destination < 0 || destination >= ordered.length) return ordered;
	[ordered[index], ordered[destination]] = [ordered[destination], ordered[index]];
	return ordered.map((item, sort_order) => ({ ...item, sort_order }));
}

export async function loadMediaLibrary(client: Client, role: Profile['role']) {
	let query = client
		.from('media')
		.select(
			'id,storage_bucket,storage_path,mime_type,file_size_bytes,width,height,alt_text,caption,uploaded_by,created_at'
		)
		.order('created_at', { ascending: false })
		.limit(500);
	if (role !== 'owner') query = query.in('storage_bucket', ['public-images', 'site-media-public']);
	const { data, error: queryError } = await query;
	if (queryError) error(503, copy.admin.media.unavailable);

	const usage = await loadMediaUsage(client);
	const records = await Promise.all(
		(data ?? []).map(async (item) => {
			let url: string | null = null;
			if (item.storage_bucket === 'public-images' || item.storage_bucket === 'site-media-public') {
				url = client.storage.from(item.storage_bucket).getPublicUrl(item.storage_path)
					.data.publicUrl;
			} else if (role === 'owner') {
				const { data: signed, error: signedError } = await client.storage
					.from(item.storage_bucket)
					.createSignedUrl(item.storage_path, 300);
				if (signedError) error(503, copy.admin.media.unavailable);
				url = signed.signedUrl;
			}
			return { ...item, url, usageCount: usage.get(item.id) ?? 0 };
		})
	);
	return records;
}

export async function loadPublicPickerMedia(client: Client) {
	const { data, error: queryError } = await client
		.from('media')
		.select(
			'id,storage_bucket,storage_path,mime_type,file_size_bytes,width,height,alt_text,caption'
		)
		.in('storage_bucket', ['public-images', 'site-media-public'])
		.order('created_at', { ascending: false })
		.limit(500);
	if (queryError) error(503, copy.admin.media.unavailable);
	return (data ?? []).map((item) => ({
		...item,
		url: client.storage.from(item.storage_bucket).getPublicUrl(item.storage_path).data.publicUrl
	}));
}

export async function loadMediaUsage(client: Client) {
	const [posts, events, programs, about, settings, albums, galleryItems, donations, revisions] =
		await Promise.all([
			loadMediaRows((from, to) =>
				client.from('posts').select('cover_media_id').order('id').range(from, to)
			),
			loadMediaRows((from, to) =>
				client.from('events').select('cover_media_id').order('id').range(from, to)
			),
			loadMediaRows((from, to) =>
				client.from('programs').select('cover_media_id').order('id').range(from, to)
			),
			loadMediaRows((from, to) =>
				client.from('about_page').select('hero_media_id').order('id').range(from, to)
			),
			loadMediaRows((from, to) =>
				client.from('site_settings').select('logo_media_id').order('id').range(from, to)
			),
			loadMediaRows((from, to) =>
				client.from('gallery_albums').select('cover_media_id').order('id').range(from, to)
			),
			loadMediaRows((from, to) =>
				client.from('gallery_items').select('media_id').order('id').range(from, to)
			),
			loadMediaRows((from, to) =>
				client.from('donation_methods').select('qr_media_id').order('id').range(from, to)
			),
			loadMediaRows((from, to) =>
				client.from('content_revisions').select('snapshot').order('id').range(from, to)
			)
		]);
	const counts = new Map<string, number>();
	for (const id of [
		...posts.map((row) => row.cover_media_id),
		...events.map((row) => row.cover_media_id),
		...programs.map((row) => row.cover_media_id),
		...about.map((row) => row.hero_media_id),
		...settings.map((row) => row.logo_media_id),
		...albums.map((row) => row.cover_media_id),
		...galleryItems.map((row) => row.media_id),
		...donations.map((row) => row.qr_media_id),
		...revisions.flatMap((row) => {
			if (
				typeof row.snapshot !== 'object' ||
				row.snapshot === null ||
				Array.isArray(row.snapshot)
			) {
				return [];
			}
			return [
				row.snapshot.cover_media_id,
				row.snapshot.hero_media_id,
				row.snapshot.media_id,
				row.snapshot.qr_media_id,
				row.snapshot.logo_media_id
			].filter((value): value is string => typeof value === 'string');
		})
	]) {
		if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
	}
	return counts;
}

async function loadMediaRows<T>(
	fetchPage: (
		from: number,
		to: number
	) => PromiseLike<{
		data: T[] | null;
		error: { message: string } | null;
	}>
): Promise<T[]> {
	const rows: T[] = [];
	for (let from = 0; ; from += 1000) {
		const { data, error: queryError } = await fetchPage(from, from + 999);
		if (queryError) {
			console.error('Media usage query failed.', queryError.message);
			error(503, copy.admin.media.unavailable);
		}
		rows.push(...(data ?? []));
		if (!data || data.length < 1000) return rows;
	}
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
	return String.fromCharCode(...bytes.slice(offset, offset + length));
}

function readImageDimensions(
	bytes: Uint8Array,
	mimeType: ImageMimeType
): { width: number; height: number } | null {
	if (mimeType === 'image/png' && bytes.length >= 24) {
		return { width: readUint32(bytes, 16), height: readUint32(bytes, 20) };
	}
	if (mimeType === 'image/jpeg') {
		let offset = 2;
		while (offset + 9 < bytes.length) {
			if (bytes[offset] !== 0xff) {
				offset += 1;
				continue;
			}
			while (bytes[offset] === 0xff) offset += 1;
			const marker = bytes[offset];
			offset += 1;
			if (marker === undefined || marker === 0xd9 || marker === 0xda) break;
			if (marker >= 0xd0 && marker <= 0xd7) continue;
			const segmentLength = readUint16(bytes, offset);
			if (!segmentLength || offset + segmentLength > bytes.length) break;
			if (
				[0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(
					marker
				)
			) {
				return {
					height: readUint16(bytes, offset + 3),
					width: readUint16(bytes, offset + 5)
				};
			}
			offset += segmentLength;
		}
		return null;
	}
	if (mimeType === 'image/webp' && bytes.length >= 30) {
		const chunk = readAscii(bytes, 12, 4);
		if (chunk === 'VP8X') {
			return {
				width: 1 + readUint24LE(bytes, 24),
				height: 1 + readUint24LE(bytes, 27)
			};
		}
		if (chunk === 'VP8 ' && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
			return {
				width: readUint16LE(bytes, 26) & 0x3fff,
				height: readUint16LE(bytes, 28) & 0x3fff
			};
		}
		if (chunk === 'VP8L' && bytes[20] === 0x2f) {
			return {
				width: 1 + (((bytes[22] ?? 0) & 0x3f) << 8) + (bytes[21] ?? 0),
				height:
					1 +
					(((bytes[24] ?? 0) & 0x0f) << 10) +
					((bytes[23] ?? 0) << 2) +
					(((bytes[22] ?? 0) & 0xc0) >> 6)
			};
		}
	}
	return null;
}

function readUint16(bytes: Uint8Array, offset: number): number {
	return ((bytes[offset] ?? 0) << 8) | (bytes[offset + 1] ?? 0);
}

function readUint32(bytes: Uint8Array, offset: number): number {
	return (
		(((bytes[offset] ?? 0) << 24) |
			((bytes[offset + 1] ?? 0) << 16) |
			((bytes[offset + 2] ?? 0) << 8) |
			(bytes[offset + 3] ?? 0)) >>>
		0
	);
}

function readUint16LE(bytes: Uint8Array, offset: number): number {
	return (bytes[offset] ?? 0) | ((bytes[offset + 1] ?? 0) << 8);
}

function readUint24LE(bytes: Uint8Array, offset: number): number {
	return (bytes[offset] ?? 0) | ((bytes[offset + 1] ?? 0) << 8) | ((bytes[offset + 2] ?? 0) << 16);
}

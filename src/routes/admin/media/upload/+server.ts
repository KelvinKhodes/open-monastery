import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { id } from '#lib/i18n/id.js';
import { MediaValidationError, requireMediaContext, uploadMedia } from '#lib/server/media.js';
import { MAX_IMAGE_BYTES } from '#lib/media/image-processor.js';

export const POST: RequestHandler = async (event) => {
	const { client, profile } = requireMediaContext(event);
	const contentLength = Number(event.request.headers.get('content-length'));
	if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_BYTES + 65_536) {
		return json({ message: id.admin.media.invalidSize }, { status: 413 });
	}
	let formData: FormData;
	try {
		formData = await event.request.formData();
	} catch {
		return json({ message: id.admin.media.uploadFailed }, { status: 400 });
	}
	try {
		const media = await uploadMedia(client, profile, formData);
		return json({ media }, { status: 201 });
	} catch (cause) {
		if (cause instanceof MediaValidationError) {
			return json({ message: cause.message }, { status: 400 });
		}
		console.error('Admin media upload failed.', cause);
		return json({ message: id.admin.media.uploadFailed }, { status: 503 });
	}
};

import { id } from '#lib/i18n/id.js';

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_EDGE = 1600;
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type ImageMimeType = (typeof IMAGE_MIME_TYPES)[number];
export type ProcessedImage = { file: File; width: number; height: number };

export async function processImage(file: File): Promise<ProcessedImage> {
	if (!IMAGE_MIME_TYPES.includes(file.type as ImageMimeType)) {
		throw new Error(id.admin.media.invalidType);
	}
	if (file.size < 1 || file.size > MAX_IMAGE_BYTES) {
		throw new Error(id.admin.media.invalidSize);
	}

	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		throw new Error(id.admin.media.processFailed);
	}
	try {
		const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
		const width = Math.max(1, Math.round(bitmap.width * scale));
		const height = Math.max(1, Math.round(bitmap.height * scale));
		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;
		const context = canvas.getContext('2d');
		if (!context) throw new Error(id.admin.media.processFailed);
		context.drawImage(bitmap, 0, 0, width, height);

		let blob = await encode(canvas, 'image/webp', 0.84);
		let mimeType: string = blob.type;
		if (mimeType !== 'image/webp') {
			blob = await encode(canvas, file.type, 0.9);
			mimeType = blob.type;
		}
		if (!IMAGE_MIME_TYPES.includes(mimeType as ImageMimeType)) {
			throw new Error(id.admin.media.processFailed);
		}
		if (blob.size < 1 || blob.size > MAX_IMAGE_BYTES) {
			throw new Error(id.admin.media.invalidSize);
		}

		const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType.slice('image/'.length);
		const baseName = file.name.replace(/\.[^.]+$/, '') || 'gambar';
		return {
			file: new File([blob], `${baseName}.${extension}`, { type: mimeType }),
			width,
			height
		};
	} finally {
		bitmap.close();
	}
}

function encode(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
	return new Promise((resolve, reject) => {
		canvas.toBlob(
			(blob) => {
				if (blob) resolve(blob);
				else reject(new Error(id.admin.media.processFailed));
			},
			mimeType,
			quality
		);
	});
}

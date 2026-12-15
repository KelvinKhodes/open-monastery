import { describe, expect, it } from 'vitest';
import {
	detectImageMimeType,
	MediaValidationError,
	moveGalleryItem,
	routeMediaBucket,
	validateImageFile
} from './media.js';

function webpFile(width: number, height: number) {
	const bytes = new Uint8Array(30);
	bytes.set([0x52, 0x49, 0x46, 0x46], 0);
	bytes.set([0x57, 0x45, 0x42, 0x50], 8);
	bytes.set([0x56, 0x50, 0x38, 0x58], 12);
	bytes[24] = (width - 1) & 0xff;
	bytes[25] = ((width - 1) >> 8) & 0xff;
	bytes[26] = ((width - 1) >> 16) & 0xff;
	bytes[27] = (height - 1) & 0xff;
	bytes[28] = ((height - 1) >> 8) & 0xff;
	bytes[29] = ((height - 1) >> 16) & 0xff;
	return new File([bytes], 'image.webp', { type: 'image/webp' });
}

describe('media validation and gallery ordering', () => {
	it('detects JPEG, PNG, and WebP from their file signatures', () => {
		expect(detectImageMimeType(new Uint8Array([0xff, 0xd8, 0xff, 0x00]))).toBe('image/jpeg');
		expect(
			detectImageMimeType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
		).toBe('image/png');
		expect(
			detectImageMimeType(
				new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])
			)
		).toBe('image/webp');
		expect(detectImageMimeType(new Uint8Array([0x3c, 0x73, 0x76, 0x67]))).toBeNull();
	});

	it('accepts verified images no larger than 10 MiB and the 1600px edge limit', async () => {
		await expect(validateImageFile(webpFile(1600, 900))).resolves.toEqual({
			mimeType: 'image/webp',
			width: 1600,
			height: 900
		});
		await expect(validateImageFile(webpFile(1601, 900))).rejects.toBeInstanceOf(
			MediaValidationError
		);
	});

	it('rejects MIME mismatches, unsupported headers, and files over the size limit', async () => {
		const mismatched = new File([new Uint8Array(30)], 'image.png', { type: 'image/png' });
		await expect(validateImageFile(mismatched)).rejects.toBeInstanceOf(MediaValidationError);
		const invalidType = new File(['<svg/>'], 'image.svg', { type: 'image/svg+xml' });
		await expect(validateImageFile(invalidType)).rejects.toBeInstanceOf(MediaValidationError);
		const oversized = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'large.webp', {
			type: 'image/webp'
		});
		await expect(validateImageFile(oversized)).rejects.toBeInstanceOf(MediaValidationError);
	});

	it('routes general images to the public bucket and limits donation uploads to owners', () => {
		expect(routeMediaBucket('editor', 'public-images')).toBe('public-images');
		expect(routeMediaBucket('owner', 'private-donations')).toBe('private-donations');
		expect(() => routeMediaBucket('editor', 'private-donations')).toThrow(MediaValidationError);
		expect(() => routeMediaBucket('owner', 'unknown')).toThrow(MediaValidationError);
	});

	it('moves photos while normalizing their display order', () => {
		const photos = [
			{ id: 'a', sort_order: 2 },
			{ id: 'b', sort_order: 0 },
			{ id: 'c', sort_order: 1 }
		];
		expect(moveGalleryItem(photos, 'c', 'up')).toEqual([
			{ id: 'c', sort_order: 0 },
			{ id: 'b', sort_order: 1 },
			{ id: 'a', sort_order: 2 }
		]);
		expect(moveGalleryItem(photos, 'b', 'up')[0]).toEqual({ id: 'b', sort_order: 0 });
	});
});

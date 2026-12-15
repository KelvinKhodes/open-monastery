import { describe, expect, it } from 'vitest';
import {
	canRestoreDeletedAt,
	generateSlug,
	revisionEntityId,
	validateContentForm
} from './admin-content.js';

describe('admin content helpers', () => {
	it('generates normalized slugs from Indonesian titles', () => {
		expect(generateSlug('Kegiatan Pujā Bakti Minggu')).toBe('kegiatan-puja-bakti-minggu');
		expect(generateSlug('---')).toBe('konten');
	});

	it('rejects invalid event payloads with field-specific errors', () => {
		const formData = new FormData();
		formData.set('title', 'Kegiatan');
		formData.set('slug', '');
		formData.set('summary', 'Ringkasan');
		formData.set('bodyHtml', '<p>Isi kegiatan</p>');
		formData.set('starts_at', '2026-12-16T10:00');
		formData.set('ends_at', '2026-12-16T09:00');
		formData.set('venue', 'Vihara');
		formData.set('status', 'published');
		formData.set('volunteer_enabled', 'on');
		formData.set('volunteer_url', 'https://example.com/form');
		formData.set('volunteer_open_at', '2026-12-16T10:00');
		formData.set('volunteer_close_at', '2026-12-16T09:00');

		const result = validateContentForm('events', formData, 'Asia/Jakarta');

		expect(result.errors.ends_at).toBeDefined();
		expect(result.errors.volunteer_url).toBeDefined();
		expect(result.errors.volunteer_close_at).toBeDefined();
	});

	it('sanitizes submitted HTML into allowed rich-text JSON before writes', () => {
		const formData = new FormData();
		formData.set('type', 'article');
		formData.set('title', 'Artikel aman');
		formData.set('slug', '');
		formData.set('excerpt', 'Ringkasan');
		formData.set(
			'bodyHtml',
			'<p>Isi aman <strong>dan tebal</strong><img src=x onerror="alert(1)"><script>alert(2)</script></p>'
		);
		formData.set('status', 'draft');

		const result = validateContentForm('posts', formData, 'Asia/Jakarta');
		const serializedBody = JSON.stringify(result.values.body);

		expect(result.errors).toEqual({});
		expect(serializedBody).toContain('Isi aman');
		expect(serializedBody).toContain('bold');
		expect(serializedBody).not.toContain('script');
		expect(serializedBody).not.toContain('alert');
		expect(serializedBody).not.toContain('onerror');
	});

	it('allows Trash restoration only within 30 days and maps singleton revision IDs', () => {
		const now = Date.parse('2026-12-14T00:00:00.000Z');
		expect(canRestoreDeletedAt('2026-12-01T00:00:00.000Z', now)).toBe(true);
		expect(canRestoreDeletedAt('2026-10-01T00:00:00.000Z', now)).toBe(false);
		expect(canRestoreDeletedAt('2026-12-15T00:00:00.000Z', now)).toBe(false);
		expect(revisionEntityId('about', 'unused')).toBe('true');
		expect(revisionEntityId('posts', 'post-id')).toBe('post-id');
	});
});

import { describe, expect, it } from 'vitest';
import {
	defaultSettings,
	getActiveAnnouncements,
	getPublicSettings,
	getVolunteerStatus,
	isAnnouncementActive,
	listPublicEvents
} from './public-data.js';
import { formatRichText } from '#lib/rich-text.js';

describe('public data fallbacks', () => {
	it('uses Manggala defaults when there is no Supabase client', async () => {
		await expect(getPublicSettings(null)).resolves.toEqual(defaultSettings);
		await expect(listPublicEvents(null)).resolves.toEqual([]);
	});

	it('keeps only announcements active in the half-open time interval', async () => {
		const active = {
			starts_at: '2026-12-14T00:00:00.000Z',
			ends_at: '2026-12-15T00:00:00.000Z'
		};
		const now = new Date('2026-12-14T12:00:00.000Z');

		expect(isAnnouncementActive(active, now)).toBe(true);
		expect(isAnnouncementActive({ ...active, starts_at: '2026-12-14T12:00:00.000Z' }, now)).toBe(
			true
		);
		expect(isAnnouncementActive({ ...active, ends_at: '2026-12-14T12:00:00.000Z' }, now)).toBe(
			false
		);
		await expect(getActiveAnnouncements(null, now)).resolves.toEqual([]);
	});

	it('shows volunteer registration only within a valid Google Forms window', () => {
		const event = {
			volunteer_url: 'https://forms.gle/registration',
			volunteer_open_at: '2026-12-14T12:00:00.000Z',
			volunteer_close_at: '2026-12-14T13:00:00.000Z'
		};

		expect(getVolunteerStatus(event, new Date('2026-12-14T11:59:59.999Z'))).toBe('not-open');
		expect(getVolunteerStatus(event, new Date('2026-12-14T12:00:00.000Z'))).toBe('open');
		expect(getVolunteerStatus(event, new Date('2026-12-14T13:00:00.000Z'))).toBe('closed');
		expect(
			getVolunteerStatus(
				{ ...event, volunteer_url: 'https://example.org/form' },
				new Date('2026-12-14T12:30:00.000Z')
			)
		).toBe('none');
	});
});

describe('rich text formatting', () => {
	it('renders supported Tiptap nodes and escapes text', () => {
		const result = formatRichText({
			type: 'doc',
			content: [
				{
					type: 'heading',
					attrs: { level: 2 },
					content: [{ type: 'text', text: 'Tentang <vihara>' }]
				},
				{
					type: 'paragraph',
					content: [
						{ type: 'text', text: 'Baca ', marks: [{ type: 'bold' }] },
						{
							type: 'text',
							text: 'informasi',
							marks: [{ type: 'link', attrs: { href: 'https://example.org/info' } }]
						}
					]
				}
			]
		});

		expect(result).toContain('<h2>Tentang &lt;vihara&gt;</h2>');
		expect(result).toContain('<strong>Baca </strong>');
		expect(result).toContain(
			'<a href="https://example.org/info" target="_blank" rel="noopener noreferrer">informasi</a>'
		);
	});

	it('drops unsafe link targets and unsupported formatting attributes', () => {
		const result = formatRichText({
			type: 'doc',
			content: [
				{
					type: 'paragraph',
					content: [
						{
							type: 'text',
							text: 'tautan',
							marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }]
						}
					]
				},
				{
					type: 'image',
					attrs: { src: 'javascript:alert(1)', onerror: 'alert(1)' }
				}
			]
		});

		expect(result).toBe('<p>Konten ini belum dapat ditampilkan.</p>');
		expect(result).not.toContain('javascript:');
		expect(result).not.toContain('onerror');
	});
});

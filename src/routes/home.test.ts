import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import HomePage from './+page.svelte';
import { defaultSettings } from '#lib/server/public-data.js';

describe('home route', () => {
	it('renders the public home sections and page metadata with empty data', () => {
		const { body, head } = render(HomePage, {
			props: {
				params: {},
				data: {
					settings: defaultSettings,
					announcements: [],
					events: [],
					news: [],
					programs: [],
					schedules: [],
					albums: [],
					about: null,
					quote: null,
					media: {},
					volunteerEvents: [],
					volunteerStatuses: {},
					now: '2026-12-14T00:00:00.000Z',
					origin: 'http://localhost'
				},
				form: null
			}
		});

		expect(body).toContain('<h1');
		expect(body).toContain('Vihara Manggala Utama');
		expect(body).toContain('Jadwal mingguan');
		expect(head).toContain('<title>Vihara Manggala Utama</title>');
	});
});

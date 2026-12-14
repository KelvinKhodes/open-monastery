import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import HomePage from './+page.svelte';

describe('home route', () => {
	it('renders the starter heading and page title', () => {
		const { body, head } = render(HomePage);

		expect(body).toContain('<h1');
		expect(body).toContain('OpenMonastery');
		expect(head).toContain('<title>OpenMonastery</title>');
	});
});

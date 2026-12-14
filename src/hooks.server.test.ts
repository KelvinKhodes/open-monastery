import { describe, expect, it } from 'vitest';
import type { Handle } from '@sveltejs/kit/hooks';
import { handle } from './hooks.server.js';

describe('server security headers', () => {
	it('adds the expected security headers to resolved responses', async () => {
		const response = await handle({
			event: { locals: {}, url: new URL('http://localhost/') } as Parameters<Handle>[0]['event'],
			resolve: () => Promise.resolve(new Response('ok'))
		});

		expect(response.status).toBe(200);
		expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
		expect(response.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
		expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
	});
});

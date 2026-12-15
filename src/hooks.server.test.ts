import { describe, expect, it } from 'vitest';
import type { Handle } from '@sveltejs/kit/hooks';
import { handle } from './hooks.server.js';

describe('server response hardening', () => {
	it('adds security and public cache headers to public responses', async () => {
		const response = await handle({
			event: {
				locals: {},
				url: new URL('http://localhost/'),
				request: new Request('http://localhost/'),
				setHeaders: () => {}
			} as unknown as Parameters<Handle>[0]['event'],
			resolve: () => Promise.resolve(new Response('ok'))
		});

		expect(response.status).toBe(200);
		expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
		expect(response.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
		expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(response.headers.get('X-Frame-Options')).toBe('DENY');
		expect(response.headers.get('Permissions-Policy')).toContain('camera=()');
		expect(response.headers.get('Cache-Control')).toBe(
			'public, max-age=60, stale-while-revalidate=300'
		);
	});

	it('keeps admin error responses out of shared caches', async () => {
		const response = await handle({
			event: {
				locals: {},
				url: new URL('http://localhost/admin'),
				request: new Request('http://localhost/admin')
			} as unknown as Parameters<Handle>[0]['event'],
			resolve: () => Promise.resolve(new Response('ok'))
		});

		expect(response.status).toBe(503);
		expect(response.headers.get('Cache-Control')).toBe('no-store');
	});
});

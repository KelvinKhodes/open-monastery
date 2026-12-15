import { describe, expect, it } from 'vitest';
import { applyResponseHardening, PUBLIC_READ_CACHE_CONTROL } from './http.js';

describe('HTTP response hardening', () => {
	it('adds Supabase origins without replacing SvelteKit nonce policy', () => {
		const response = new Response('ok', {
			headers: { 'Content-Security-Policy': "script-src 'self' 'nonce-test-token'" }
		});

		applyResponseHardening(response, {
			pathname: '/',
			method: 'GET',
			supabaseUrl: 'https://project.example.test'
		});

		expect(response.headers.get('Content-Security-Policy')).toContain(
			"script-src 'self' 'nonce-test-token'"
		);
		expect(response.headers.get('Content-Security-Policy')).toContain(
			"connect-src 'self' https://project.example.test wss://project.example.test"
		);
		expect(response.headers.get('Content-Security-Policy')).toContain(
			"img-src 'self' https://project.example.test"
		);
		expect(response.headers.get('Cache-Control')).toBe(PUBLIC_READ_CACHE_CONTROL);
	});

	it('preserves private caching and never caches admin routes', () => {
		const privateResponse = new Response('private', {
			headers: { 'Cache-Control': 'private, no-store' }
		});
		applyResponseHardening(privateResponse, { pathname: '/', method: 'GET' });
		expect(privateResponse.headers.get('Cache-Control')).toBe('private, no-store');

		const adminResponse = new Response('admin', {
			headers: { 'Cache-Control': PUBLIC_READ_CACHE_CONTROL }
		});
		applyResponseHardening(adminResponse, { pathname: '/admin/users', method: 'GET' });
		expect(adminResponse.headers.get('Cache-Control')).toBe('no-store');
	});

	it('does not apply public caching to mutations or cookie-setting responses', () => {
		const mutation = new Response('ok', { headers: { 'Set-Cookie': 'session=secret' } });
		applyResponseHardening(mutation, { pathname: '/', method: 'POST' });
		expect(mutation.headers.get('Cache-Control')).toBeNull();

		const cookieResponse = new Response('ok', { headers: { 'Set-Cookie': 'session=secret' } });
		applyResponseHardening(cookieResponse, { pathname: '/', method: 'GET' });
		expect(cookieResponse.headers.get('Cache-Control')).toBeNull();
	});
});

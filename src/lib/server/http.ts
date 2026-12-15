export const PUBLIC_READ_CACHE_CONTROL = 'public, max-age=60, stale-while-revalidate=300';

const fallbackContentSecurityPolicy = [
	"default-src 'self'",
	"base-uri 'self'",
	"object-src 'none'",
	"frame-ancestors 'none'",
	"form-action 'self'",
	"script-src 'self'",
	"style-src 'self' 'unsafe-inline'",
	"frame-src 'self' https://www.google.com/maps/",
	"img-src 'self' data: https://*.supabase.co",
	"font-src 'self' data:",
	"connect-src 'self' http://127.0.0.1:54321 http://localhost:54321 ws://127.0.0.1:54321 ws://localhost:54321 https://*.supabase.co wss://*.supabase.co"
].join('; ');

function supabaseOrigins(supabaseUrl?: string): { connect: string[]; image: string[] } {
	if (!supabaseUrl) return { connect: [], image: [] };

	try {
		const url = new URL(supabaseUrl);
		if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password) {
			return { connect: [], image: [] };
		}

		const websocketOrigin = `${url.protocol === 'https:' ? 'wss:' : 'ws:'}//${url.host}`;
		return { connect: [url.origin, websocketOrigin], image: [url.origin] };
	} catch {
		return { connect: [], image: [] };
	}
}

function extendContentSecurityPolicy(policy: string, supabaseUrl?: string): string {
	const directives = new Map<string, string[]>();
	for (const section of policy.split(';')) {
		const [name, ...sources] = section.trim().split(/\s+/);
		if (name) directives.set(name.toLowerCase(), sources);
	}

	const origins = supabaseOrigins(supabaseUrl);
	for (const [directive, sources] of [
		['connect-src', origins.connect],
		['img-src', origins.image]
	] as const) {
		const existing = directives.get(directive) ?? ["'self'"];
		for (const source of sources) {
			if (!existing.includes(source)) existing.push(source);
		}
		directives.set(directive, existing);
	}

	return [...directives].map(([name, sources]) => `${name} ${sources.join(' ')}`).join('; ');
}

export function isAdminPath(pathname: string): boolean {
	return pathname === '/admin' || pathname.startsWith('/admin/');
}

export function applyResponseHardening(
	response: Response,
	options: { pathname: string; method: string; supabaseUrl?: string }
): Response {
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set(
		'Permissions-Policy',
		'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
	);

	const contentSecurityPolicy =
		response.headers.get('Content-Security-Policy') ?? fallbackContentSecurityPolicy;
	response.headers.set(
		'Content-Security-Policy',
		extendContentSecurityPolicy(contentSecurityPolicy, options.supabaseUrl)
	);

	if (isAdminPath(options.pathname)) {
		response.headers.set('Cache-Control', 'no-store');
	} else if (
		(options.method === 'GET' || options.method === 'HEAD') &&
		!response.headers.has('Set-Cookie') &&
		!/\b(?:private|no-store)\b/i.test(response.headers.get('Cache-Control') ?? '')
	) {
		response.headers.set('Cache-Control', PUBLIC_READ_CACHE_CONTROL);
	}

	return response;
}

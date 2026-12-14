import { defineEnvVars } from '@sveltejs/kit/env';

function optionalUrl(value: string | undefined): string | undefined {
	const normalized = value?.trim();
	if (!normalized) return undefined;

	let parsedUrl: URL;
	try {
		parsedUrl = new URL(normalized);
	} catch {
		throw new Error('PUBLIC_SUPABASE_URL must be a valid URL.');
	}

	if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
		throw new Error('PUBLIC_SUPABASE_URL must use HTTP or HTTPS.');
	}

	return normalized;
}

function optionalPublishableKey(value: string | undefined): string | undefined {
	const normalized = value?.trim();
	if (!normalized) return undefined;
	if (!normalized.startsWith('sb_publishable_')) {
		throw new Error('PUBLIC_SUPABASE_PUBLISHABLE_KEY must use the sb_publishable_ key format.');
	}

	return normalized;
}

function optionalSecretKey(value: string | undefined): string | undefined {
	const normalized = value?.trim();
	if (!normalized) return undefined;
	if (!normalized.startsWith('sb_secret_')) {
		throw new Error('SUPABASE_SECRET_KEY must use the sb_secret_ key format.');
	}

	return normalized;
}

export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: {
		public: true,
		schema: optionalUrl,
		description: 'Supabase project URL; safe to expose to browser code.'
	},
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: {
		public: true,
		schema: optionalPublishableKey,
		description: 'Supabase publishable key; safe to expose to browser code.'
	},
	SUPABASE_SECRET_KEY: {
		public: false,
		schema: optionalSecretKey,
		description: 'Supabase secret key; server-only and must never be exposed to browser code.'
	}
});

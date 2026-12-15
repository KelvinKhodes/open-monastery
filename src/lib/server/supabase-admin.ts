import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$app/env/public';
import { SUPABASE_SECRET_KEY } from '$app/env/private';
import type { Database } from '#lib/types/database.js';

export function isSupabaseAdminConfigured(): boolean {
	return Boolean(PUBLIC_SUPABASE_URL && SUPABASE_SECRET_KEY);
}

export function createSupabaseAdminClient() {
	const url = PUBLIC_SUPABASE_URL;
	const secretKey = SUPABASE_SECRET_KEY;
	if (!url || !secretKey) {
		throw new Error('Supabase Auth administration is not configured.');
	}

	return createClient<Database>(url, secretKey, {
		auth: {
			autoRefreshToken: false,
			persistSession: false,
			detectSessionInUrl: false
		}
	});
}

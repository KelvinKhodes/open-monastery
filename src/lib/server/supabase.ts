import { createServerClient } from '@supabase/ssr';
import type { Cookies } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';
import type { Database } from '#lib/types/database.js';

export function createServerSupabaseClient(
	cookies: Cookies,
	setHeaders?: (headers: Record<string, string>) => void
) {
	if (!PUBLIC_SUPABASE_URL || !PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
		throw new Error('Supabase public environment is not configured.');
	}

	let headersApplied = false;
	return createServerClient<Database>(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
		cookies: {
			getAll: () => cookies.getAll(),
			setAll: (cookiesToSet, headers) => {
				for (const { name, value, options } of cookiesToSet) {
					cookies.set(name, value, { ...options, path: options.path ?? '/' });
				}
				if (!headersApplied) {
					setHeaders?.(headers);
					headersApplied = true;
				}
			}
		},
		auth: {
			autoRefreshToken: true,
			persistSession: true,
			detectSessionInUrl: false
		}
	});
}

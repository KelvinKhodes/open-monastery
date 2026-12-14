import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Profile, Database } from '#lib/types/database.js';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Locals {
			supabase: SupabaseClient<Database> | null;
			user: User | null;
			assuranceLevel: string | null;
			profile: Profile | null;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};

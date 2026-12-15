import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '#lib/types/database.js';

type Client = SupabaseClient<Database> | null;
type QueryResult<T> = PromiseLike<{ data: T | null; error: { message: string } | null }>;

type SettingsRow = Pick<
	Database['public']['Tables']['site_settings']['Row'],
	| 'site_name'
	| 'tagline'
	| 'address'
	| 'phone'
	| 'contact_whatsapp'
	| 'contact_email'
	| 'public_map_url'
	| 'map_embed_url'
	| 'social_links'
	| 'theme_preset'
	| 'timezone'
	| 'locale'
	| 'seo_title'
	| 'seo_description'
>;
export type PublicSettings = SettingsRow;

export type PublicAnnouncement = Pick<
	Database['public']['Tables']['announcements']['Row'],
	'title' | 'message' | 'link_label' | 'link_url' | 'starts_at' | 'ends_at' | 'severity'
>;

export type PublicPost = Pick<
	Database['public']['Tables']['posts']['Row'],
	| 'id'
	| 'type'
	| 'title'
	| 'slug'
	| 'excerpt'
	| 'body'
	| 'cover_media_id'
	| 'author_display_name'
	| 'published_at'
	| 'seo_title'
	| 'seo_description'
>;

export type PublicEvent = Pick<
	Database['public']['Tables']['events']['Row'],
	| 'id'
	| 'title'
	| 'slug'
	| 'summary'
	| 'body'
	| 'starts_at'
	| 'ends_at'
	| 'venue'
	| 'address'
	| 'cover_media_id'
	| 'volunteer_url'
	| 'volunteer_open_at'
	| 'volunteer_close_at'
	| 'seo_title'
	| 'seo_description'
>;

export type VolunteerStatus = 'none' | 'open' | 'not-open' | 'closed';

export type PublicProgram = Pick<
	Database['public']['Tables']['programs']['Row'],
	| 'id'
	| 'title'
	| 'slug'
	| 'summary'
	| 'body'
	| 'schedule_label'
	| 'location'
	| 'cover_media_id'
	| 'sort_order'
	| 'seo_title'
	| 'seo_description'
>;

export type PublicAlbum = Pick<
	Database['public']['Tables']['gallery_albums']['Row'],
	'id' | 'title' | 'slug' | 'description' | 'cover_media_id' | 'sort_order'
>;

export type PublicGalleryItem = Pick<
	Database['public']['Tables']['gallery_items']['Row'],
	'id' | 'album_id' | 'title' | 'caption' | 'media_id' | 'captured_on' | 'sort_order'
>;

export type PublicSchedule = Pick<
	Database['public']['Tables']['schedules']['Row'],
	| 'id'
	| 'label'
	| 'category'
	| 'details'
	| 'day_of_week'
	| 'start_time'
	| 'end_time'
	| 'location'
	| 'sort_order'
>;

export type PublicFaq = Pick<
	Database['public']['Tables']['faqs']['Row'],
	'id' | 'question' | 'answer' | 'sort_order'
>;

export type PublicQuote = Pick<
	Database['public']['Tables']['dhamma_quotes']['Row'],
	| 'quote_text'
	| 'quote_language'
	| 'source_work'
	| 'source_reference'
	| 'translator'
	| 'license_label'
	| 'display_date'
>;

export type PublicDonationMethod = Pick<
	Database['public']['Tables']['donation_methods']['Row'],
	| 'id'
	| 'method_type'
	| 'label'
	| 'bank_name'
	| 'account_name'
	| 'account_number'
	| 'instructions'
	| 'qr_media_id'
>;

export type PublicAbout = Pick<
	Database['public']['Tables']['about_page']['Row'],
	'title' | 'lead' | 'body' | 'hero_media_id'
>;

export type PublicMedia = {
	url: string;
	alt_text: string;
};

export const defaultSettings: PublicSettings = {
	site_name: 'Vihara Manggala Utama',
	tagline: 'Ruang belajar, berlatih, dan bertumbuh bersama',
	address: '',
	phone: null,
	contact_whatsapp: null,
	contact_email: null,
	public_map_url: null,
	map_embed_url: null,
	social_links: [],
	theme_preset: 'manggala',
	timezone: 'Asia/Jakarta',
	locale: 'id-ID',
	seo_title: 'Vihara Manggala Utama',
	seo_description: 'Informasi kegiatan dan jadwal Vihara Manggala Utama.'
};

function hasControlCharacters(value: string): boolean {
	for (const character of value) {
		const code = character.charCodeAt(0);
		if (code < 0x20 || code === 0x7f) return true;
	}
	return false;
}

export function isSafeRedirectPath(destination: string, sourcePath?: string): boolean {
	if (
		!destination.startsWith('/') ||
		destination.startsWith('//') ||
		destination.includes('//') ||
		destination.includes('\\') ||
		/[?#]/.test(destination) ||
		hasControlCharacters(destination) ||
		destination === sourcePath
	) {
		return false;
	}

	try {
		const decodedDestination = decodeURIComponent(destination);
		if (
			!decodedDestination.startsWith('/') ||
			decodedDestination.startsWith('//') ||
			decodedDestination.includes('//') ||
			decodedDestination.includes('\\') ||
			/[?#]/.test(decodedDestination) ||
			hasControlCharacters(decodedDestination)
		) {
			return false;
		}
		return (
			new URL(destination, 'https://open-monastery.invalid').origin ===
			'https://open-monastery.invalid'
		);
	} catch {
		return false;
	}
}

async function safeRead<T>(
	client: Client,
	label: string,
	fallback: T,
	query: (client: SupabaseClient<Database>) => QueryResult<T>
): Promise<T> {
	if (!client) return fallback;
	try {
		const result = await query(client);
		if (result.error) {
			console.error(`Public data query failed (${label}): ${result.error.message}`);
			return fallback;
		}
		return result.data ?? fallback;
	} catch (cause) {
		console.error(`Public data query failed (${label}).`, cause);
		return fallback;
	}
}

export async function getPublicSettings(client: Client): Promise<PublicSettings> {
	const settings = await safeRead<SettingsRow | null>(client, 'site settings', null, (supabase) =>
		supabase
			.from('site_settings')
			.select(
				'site_name,tagline,address,phone,contact_whatsapp,contact_email,public_map_url,map_embed_url,social_links,theme_preset,timezone,locale,seo_title,seo_description'
			)
			.eq('id', true)
			.maybeSingle()
	);
	if (!settings) return defaultSettings;
	return {
		...defaultSettings,
		...settings,
		map_embed_url: isGoogleMapsEmbedUrl(settings.map_embed_url) ? settings.map_embed_url : null,
		theme_preset: isThemePreset(settings.theme_preset) ? settings.theme_preset : 'manggala'
	};
}

function isGoogleMapsEmbedUrl(value: string | null): boolean {
	if (!value) return false;
	try {
		const url = new URL(value);
		return (
			url.protocol === 'https:' &&
			url.hostname === 'www.google.com' &&
			url.pathname === '/maps/embed'
		);
	} catch {
		return false;
	}
}

function isThemePreset(value: string): value is PublicSettings['theme_preset'] {
	return value === 'manggala' || value === 'teratai' || value === 'bodhi' || value === 'senja';
}

export async function getActiveAnnouncements(
	client: Client,
	now = new Date()
): Promise<PublicAnnouncement[]> {
	const announcements = await safeRead(client, 'announcements', [], (supabase) =>
		supabase
			.from('announcements')
			.select('title,message,link_label,link_url,starts_at,ends_at,severity')
			.eq('is_published', true)
			.is('deleted_at', null)
			.lte('starts_at', now.toISOString())
			.gt('ends_at', now.toISOString())
			.order('starts_at', { ascending: false })
	);
	return announcements.filter((announcement) => isAnnouncementActive(announcement, now));
}

export function isAnnouncementActive(
	announcement: Pick<PublicAnnouncement, 'starts_at' | 'ends_at'>,
	now: Date
): boolean {
	const timestamp = now.getTime();
	return (
		Number.isFinite(timestamp) &&
		Date.parse(announcement.starts_at) <= timestamp &&
		timestamp < Date.parse(announcement.ends_at)
	);
}

export function getVolunteerStatus(
	event: Pick<PublicEvent, 'volunteer_url' | 'volunteer_open_at' | 'volunteer_close_at'>,
	now = new Date()
): VolunteerStatus {
	if (!isAllowedVolunteerUrl(event.volunteer_url)) return 'none';
	const opensAt = event.volunteer_open_at;
	const closesAt = event.volunteer_close_at;
	if (!opensAt || !closesAt) return 'none';
	const openTime = Date.parse(opensAt);
	const closeTime = Date.parse(closesAt);
	if (!Number.isFinite(openTime) || !Number.isFinite(closeTime) || closeTime <= openTime) {
		return 'none';
	}
	if (now.getTime() < openTime) return 'not-open';
	return now.getTime() < closeTime ? 'open' : 'closed';
}

function isAllowedVolunteerUrl(value: string | null): value is string {
	if (!value) return false;
	try {
		const url = new URL(value);
		return (
			url.protocol === 'https:' &&
			(url.hostname === 'forms.gle' ||
				(url.hostname === 'docs.google.com' && url.pathname.startsWith('/forms/')))
		);
	} catch {
		return false;
	}
}

export async function listPublicPosts(
	client: Client,
	type: 'news' | 'article',
	page = 1,
	pageSize = 10,
	search = ''
): Promise<PublicPost[]> {
	const safePage = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1;
	const safePageSize = Number.isFinite(pageSize)
		? Math.min(50, Math.max(1, Math.floor(pageSize)))
		: 10;
	const now = new Date().toISOString();
	const from = (safePage - 1) * safePageSize;
	return safeRead(client, `${type} posts`, [], (supabase) => {
		let query = supabase
			.from('posts')
			.select(
				'id,type,title,slug,excerpt,body,cover_media_id,author_display_name,published_at,seo_title,seo_description'
			)
			.eq('type', type)
			.eq('status', 'published')
			.is('deleted_at', null)
			.lte('published_at', now);
		const normalizedSearch = search
			.trim()
			.slice(0, 80)
			.replace(/[%_\\]/g, '\\$&');
		if (normalizedSearch) query = query.ilike('title', `%${normalizedSearch}%`);
		return query.order('published_at', { ascending: false }).range(from, from + safePageSize);
	});
}

export async function getPublicPost(
	client: Client,
	type: 'news' | 'article',
	slug: string
): Promise<PublicPost | null> {
	const now = new Date().toISOString();
	return safeRead(client, `${type} post detail`, null, (supabase) =>
		supabase
			.from('posts')
			.select(
				'id,type,title,slug,excerpt,body,cover_media_id,author_display_name,published_at,seo_title,seo_description'
			)
			.eq('type', type)
			.eq('slug', slug)
			.eq('status', 'published')
			.is('deleted_at', null)
			.lte('published_at', now)
			.maybeSingle()
	);
}

export async function listPublicEvents(client: Client): Promise<PublicEvent[]> {
	const now = new Date().toISOString();
	return safeRead(client, 'events', [], (supabase) =>
		supabase
			.from('events')
			.select(
				'id,title,slug,summary,body,starts_at,ends_at,venue,address,cover_media_id,volunteer_url,volunteer_open_at,volunteer_close_at,seo_title,seo_description'
			)
			.eq('status', 'published')
			.is('deleted_at', null)
			.lte('published_at', now)
			.order('starts_at', { ascending: true })
	);
}

export async function getPublicEvent(client: Client, slug: string): Promise<PublicEvent | null> {
	const now = new Date().toISOString();
	return safeRead(client, 'event detail', null, (supabase) =>
		supabase
			.from('events')
			.select(
				'id,title,slug,summary,body,starts_at,ends_at,venue,address,cover_media_id,volunteer_url,volunteer_open_at,volunteer_close_at,seo_title,seo_description'
			)
			.eq('slug', slug)
			.eq('status', 'published')
			.is('deleted_at', null)
			.lte('published_at', now)
			.maybeSingle()
	);
}

export async function listPublicPrograms(client: Client): Promise<PublicProgram[]> {
	const now = new Date().toISOString();
	return safeRead(client, 'programs', [], (supabase) =>
		supabase
			.from('programs')
			.select(
				'id,title,slug,summary,body,schedule_label,location,cover_media_id,sort_order,seo_title,seo_description'
			)
			.eq('status', 'published')
			.is('deleted_at', null)
			.lte('published_at', now)
			.order('sort_order', { ascending: true })
	);
}

export async function getPublicProgram(
	client: Client,
	slug: string
): Promise<PublicProgram | null> {
	const now = new Date().toISOString();
	return safeRead(client, 'program detail', null, (supabase) =>
		supabase
			.from('programs')
			.select(
				'id,title,slug,summary,body,schedule_label,location,cover_media_id,sort_order,seo_title,seo_description'
			)
			.eq('slug', slug)
			.eq('status', 'published')
			.is('deleted_at', null)
			.lte('published_at', now)
			.maybeSingle()
	);
}

export async function listPublicAlbums(client: Client): Promise<PublicAlbum[]> {
	const now = new Date().toISOString();
	return safeRead(client, 'gallery albums', [], (supabase) =>
		supabase
			.from('gallery_albums')
			.select('id,title,slug,description,cover_media_id,sort_order')
			.eq('is_published', true)
			.is('deleted_at', null)
			.lte('published_at', now)
			.order('sort_order', { ascending: true })
	);
}

export async function getPublicAlbum(client: Client, slug: string): Promise<PublicAlbum | null> {
	const now = new Date().toISOString();
	return safeRead(client, 'gallery album detail', null, (supabase) =>
		supabase
			.from('gallery_albums')
			.select('id,title,slug,description,cover_media_id,sort_order')
			.eq('slug', slug)
			.eq('is_published', true)
			.is('deleted_at', null)
			.lte('published_at', now)
			.maybeSingle()
	);
}

export async function listPublicGalleryItems(
	client: Client,
	albumId: string
): Promise<PublicGalleryItem[]> {
	const now = new Date().toISOString();
	return safeRead(client, 'gallery items', [], (supabase) =>
		supabase
			.from('gallery_items')
			.select('id,album_id,title,caption,media_id,captured_on,sort_order')
			.eq('album_id', albumId)
			.eq('is_published', true)
			.is('deleted_at', null)
			.lte('published_at', now)
			.order('sort_order', { ascending: true })
	);
}

export async function listPublicGalleryPreviews(
	client: Client,
	albumIds: string[]
): Promise<PublicGalleryItem[]> {
	if (albumIds.length === 0) return [];
	const now = new Date().toISOString();
	return safeRead(client, 'gallery previews', [], (supabase) =>
		supabase
			.from('gallery_items')
			.select('id,album_id,title,caption,media_id,captured_on,sort_order')
			.in('album_id', albumIds)
			.eq('is_published', true)
			.is('deleted_at', null)
			.lte('published_at', now)
			.order('sort_order', { ascending: true })
	);
}

export async function listPublicSchedules(client: Client): Promise<PublicSchedule[]> {
	return safeRead(client, 'schedules', [], (supabase) =>
		supabase
			.from('schedules')
			.select('id,label,category,details,day_of_week,start_time,end_time,location,sort_order')
			.eq('is_published', true)
			.is('deleted_at', null)
			.order('day_of_week', { ascending: true })
			.order('sort_order', { ascending: true })
	);
}

export async function getPublicAbout(client: Client): Promise<PublicAbout | null> {
	return safeRead(client, 'about page', null, (supabase) =>
		supabase
			.from('about_page')
			.select('title,lead,body,hero_media_id')
			.eq('id', true)
			.eq('is_published', true)
			.maybeSingle()
	);
}

export async function listPublicFaqs(client: Client): Promise<PublicFaq[]> {
	return safeRead(client, 'FAQs', [], (supabase) =>
		supabase
			.from('faqs')
			.select('id,question,answer,sort_order')
			.eq('is_published', true)
			.is('deleted_at', null)
			.order('sort_order', { ascending: true })
	);
}

export async function getTodaysQuote(
	client: Client,
	date = new Date()
): Promise<PublicQuote | null> {
	const displayDate = date.toISOString().slice(0, 10);
	return safeRead(client, 'daily Dhamma quote', null, (supabase) =>
		supabase
			.from('dhamma_quotes')
			.select(
				'quote_text,quote_language,source_work,source_reference,translator,license_label,display_date'
			)
			.eq('display_date', displayDate)
			.eq('is_published', true)
			.is('deleted_at', null)
			.maybeSingle()
	);
}

export async function listPublicDonations(client: Client): Promise<PublicDonationMethod[]> {
	return safeRead(client, 'donation methods', [], (supabase) =>
		supabase
			.from('donation_methods')
			.select('id,method_type,label,bank_name,account_name,account_number,instructions,qr_media_id')
			.eq('is_published', true)
			.is('deleted_at', null)
			.order('sort_order', { ascending: true })
	);
}

export async function getPublicMedia(
	client: Client,
	mediaIds: (string | null)[]
): Promise<Record<string, PublicMedia>> {
	const ids = [...new Set(mediaIds.filter((id): id is string => Boolean(id)))];
	if (!client || ids.length === 0) return {};
	const media = await safeRead(client, 'public media', [], (supabase) =>
		supabase
			.from('media')
			.select('id,storage_bucket,storage_path,alt_text')
			.in('id', ids)
			.in('storage_bucket', ['site-media-public', 'public-images', 'private-donations'])
	);
	const entries = await Promise.all(
		media.map(async (item) => {
			if (item.storage_bucket === 'private-donations') {
				const { data, error: signedError } = await client.storage
					.from(item.storage_bucket)
					.createSignedUrl(item.storage_path, 300);
				if (signedError) {
					console.error(`Public donation media URL failed (${item.id}): ${signedError.message}`);
					return null;
				}
				return [item.id, { url: data.signedUrl, alt_text: item.alt_text }] as const;
			}
			return [
				item.id,
				{
					url: client.storage.from(item.storage_bucket).getPublicUrl(item.storage_path).data
						.publicUrl,
					alt_text: item.alt_text
				}
			] as const;
		})
	);
	return Object.fromEntries(entries.filter((entry) => entry !== null));
}

export async function getPublicRedirect(client: Client, oldPath: string): Promise<string | null> {
	const destination = await safeRead(client, 'redirect', null, async (supabase) => {
		const { data, error } = await supabase
			.from('redirects')
			.select('new_path')
			.eq('old_path', oldPath)
			.maybeSingle();
		if (error) return { data: null, error };
		return { data: data?.new_path ?? null, error: null };
	});
	return destination && isSafeRedirectPath(destination, oldPath) ? destination : null;
}

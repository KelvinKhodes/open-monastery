export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, RequiredInsert extends keyof Row = never> = {
	Row: Row;
	Insert: Pick<Row, RequiredInsert> & Partial<Omit<Row, RequiredInsert>>;
	Update: Partial<Row>;
	Relationships: [];
};

type ProfilesRow = {
	id: string;
	role: 'owner' | 'editor';
	display_name: string;
	is_active: boolean;
	created_at: string;
	updated_at: string;
};

type SiteSettingsRow = {
	id: boolean;
	site_name: string;
	tagline: string;
	logo_media_id: string | null;
	address: string;
	phone: string | null;
	contact_whatsapp: string | null;
	contact_email: string | null;
	public_map_url: string | null;
	map_embed_url: string | null;
	social_links: Json;
	theme_preset: 'manggala' | 'teratai' | 'bodhi' | 'senja';
	timezone: string;
	locale: string;
	seo_title: string;
	seo_description: string;
	updated_by: string | null;
	created_at: string;
	updated_at: string;
};

type AboutPageRow = {
	id: boolean;
	title: string;
	lead: string;
	body: Json;
	hero_media_id: string | null;
	is_published: boolean;
	updated_by: string | null;
	created_at: string;
	updated_at: string;
};

type PostsRow = {
	id: string;
	type: 'news' | 'article';
	title: string;
	slug: string;
	excerpt: string;
	body: Json;
	cover_media_id: string | null;
	author_display_name: string | null;
	seo_title: string;
	seo_description: string;
	status: 'draft' | 'published';
	published_at: string | null;
	created_by: string;
	updated_by: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

type EventsRow = {
	id: string;
	title: string;
	slug: string;
	summary: string;
	body: Json;
	starts_at: string;
	ends_at: string;
	venue: string;
	address: string | null;
	cover_media_id: string | null;
	volunteer_url: string | null;
	volunteer_open_at: string | null;
	volunteer_close_at: string | null;
	seo_title: string;
	seo_description: string;
	status: 'draft' | 'published';
	published_at: string | null;
	created_by: string;
	updated_by: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

type ProgramsRow = {
	id: string;
	title: string;
	slug: string;
	summary: string;
	body: Json;
	schedule_label: string | null;
	location: string | null;
	seo_title: string;
	seo_description: string;
	cover_media_id: string | null;
	sort_order: number;
	status: 'draft' | 'published';
	published_at: string | null;
	created_by: string;
	updated_by: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

type GalleryAlbumsRow = {
	id: string;
	title: string;
	slug: string;
	description: string | null;
	cover_media_id: string | null;
	sort_order: number;
	is_published: boolean;
	published_at: string | null;
	created_by: string;
	updated_by: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

type GalleryItemsRow = {
	id: string;
	album_id: string;
	title: string;
	caption: string | null;
	media_id: string;
	captured_on: string | null;
	sort_order: number;
	is_published: boolean;
	published_at: string | null;
	created_by: string;
	updated_by: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

type MediaRow = {
	id: string;
	storage_bucket:
		'site-media-private' | 'site-media-public' | 'public-images' | 'private-donations';
	storage_path: string;
	mime_type: 'image/jpeg' | 'image/png' | 'image/webp';
	file_size_bytes: number;
	width: number;
	height: number;
	alt_text: string;
	caption: string;
	uploaded_by: string;
	created_at: string;
	updated_at: string;
};

type SchedulesRow = {
	id: string;
	label: string;
	category: string;
	details: string | null;
	day_of_week: number;
	start_time: string;
	end_time: string;
	location: string | null;
	is_published: boolean;
	sort_order: number;
	created_by: string;
	updated_by: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

type AnnouncementsRow = {
	id: string;
	title: string;
	message: string;
	link_label: string | null;
	link_url: string | null;
	severity: 'info' | 'warning' | 'urgent';
	starts_at: string;
	ends_at: string;
	is_published: boolean;
	created_by: string;
	updated_by: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

type FaqsRow = {
	id: string;
	question: string;
	answer: Json;
	sort_order: number;
	is_published: boolean;
	created_by: string;
	updated_by: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

type DhammaQuotesRow = {
	id: string;
	quote_text: string;
	quote_language: 'en';
	source_work: string;
	source_reference: string;
	translator: string;
	license_label: string;
	display_date: string;
	is_published: boolean;
	created_by: string;
	updated_by: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

type DonationMethodsRow = {
	id: string;
	method_type: 'bank_transfer' | 'qris';
	label: string;
	bank_name: string | null;
	account_name: string | null;
	account_number: string | null;
	instructions: string | null;
	qr_media_id: string | null;
	sort_order: number;
	is_published: boolean;
	created_by: string;
	updated_by: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
};

type ContentRevisionsRow = {
	id: string;
	entity_table:
		| 'posts'
		| 'events'
		| 'programs'
		| 'gallery_albums'
		| 'gallery_items'
		| 'schedules'
		| 'announcements'
		| 'about_page'
		| 'faqs'
		| 'dhamma_quotes'
		| 'donation_methods'
		| 'site_settings';
	entity_id: string;
	revision_no: number;
	snapshot: Json;
	created_by: string;
	created_at: string;
};

type RedirectsRow = {
	old_path: string;
	new_path: string;
	status_code: 301;
	created_at: string;
};

export type AuditLogsRow = {
	id: string;
	actor_profile_id: string | null;
	action: 'insert' | 'update' | 'delete';
	entity_table: 'profiles' | 'donation_methods' | 'site_settings';
	entity_id: string;
	before_data: Json | null;
	after_data: Json | null;
	created_at: string;
};

export type Profile = ProfilesRow;

export type Database = {
	public: {
		Tables: {
			profiles: Table<ProfilesRow, 'id' | 'role' | 'display_name'>;
			site_settings: Table<SiteSettingsRow, 'site_name' | 'seo_title' | 'seo_description'>;
			about_page: Table<AboutPageRow, 'title' | 'body'>;
			posts: Table<
				PostsRow,
				'type' | 'title' | 'slug' | 'excerpt' | 'body' | 'created_by' | 'updated_by'
			>;
			events: Table<
				EventsRow,
				| 'title'
				| 'slug'
				| 'summary'
				| 'body'
				| 'starts_at'
				| 'ends_at'
				| 'venue'
				| 'created_by'
				| 'updated_by'
			>;
			programs: Table<
				ProgramsRow,
				'title' | 'slug' | 'summary' | 'body' | 'created_by' | 'updated_by'
			>;
			gallery_albums: Table<GalleryAlbumsRow, 'title' | 'slug' | 'created_by' | 'updated_by'>;
			gallery_items: Table<
				GalleryItemsRow,
				'album_id' | 'title' | 'media_id' | 'created_by' | 'updated_by'
			>;
			media: Table<
				MediaRow,
				| 'storage_bucket'
				| 'storage_path'
				| 'mime_type'
				| 'file_size_bytes'
				| 'width'
				| 'height'
				| 'alt_text'
				| 'caption'
				| 'uploaded_by'
			>;
			schedules: Table<
				SchedulesRow,
				'label' | 'day_of_week' | 'start_time' | 'end_time' | 'created_by' | 'updated_by'
			>;
			announcements: Table<
				AnnouncementsRow,
				'title' | 'message' | 'starts_at' | 'ends_at' | 'created_by' | 'updated_by'
			>;
			faqs: Table<FaqsRow, 'question' | 'answer' | 'created_by' | 'updated_by'>;
			dhamma_quotes: Table<
				DhammaQuotesRow,
				'quote_text' | 'source_reference' | 'display_date' | 'created_by' | 'updated_by'
			>;
			donation_methods: Table<
				DonationMethodsRow,
				'method_type' | 'label' | 'created_by' | 'updated_by'
			>;
			content_revisions: Table<
				ContentRevisionsRow,
				'entity_table' | 'entity_id' | 'revision_no' | 'snapshot' | 'created_by'
			>;
			redirects: Table<RedirectsRow, 'old_path' | 'new_path'>;
			audit_logs: Table<AuditLogsRow, 'action' | 'entity_table' | 'entity_id'>;
		};
		Views: Record<string, never>;
		Functions: Record<string, never>;
		Enums: Record<string, never>;
		CompositeTypes: Record<string, never>;
	};
};

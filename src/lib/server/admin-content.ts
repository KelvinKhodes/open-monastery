import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, RequestEvent } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';
import { id as copy } from '#lib/i18n/id.js';
import { formatRichText, isValidRichTextDocument, sanitizeRichTextHtml } from '#lib/rich-text.js';
import { loadPublicPickerMedia } from '#lib/server/media.js';
import type { PickerMedia } from '#lib/server/media.js';
import type { Database, Json, Profile } from '#lib/types/database.js';

type ContentKey =
	'posts' | 'events' | 'programs' | 'about' | 'schedules' | 'announcements' | 'faqs' | 'quotes';
type FieldKind =
	| 'text'
	| 'textarea'
	| 'richtext'
	| 'slug'
	| 'select'
	| 'checkbox'
	| 'date'
	| 'datetime'
	| 'time'
	| 'number'
	| 'url'
	| 'media';

export type AdminField = {
	name: string;
	label: string;
	kind: FieldKind;
	required?: boolean;
	help?: string;
	options?: Array<{ value: string; label: string }>;
};

export type ContentDefinition = {
	key: ContentKey;
	table: Database['public']['Tables']['content_revisions']['Row']['entity_table'];
	title: string;
	plural: string;
	fields: AdminField[];
	softDelete: boolean;
	publishedField: 'status' | 'is_published' | null;
	slugged: boolean;
};

const c = copy.admin.content;
const days = copy.public.dayNames;

const definitions: Record<ContentKey, ContentDefinition> = {
	posts: {
		key: 'posts',
		table: 'posts',
		title: c.posts,
		plural: c.posts,
		softDelete: true,
		publishedField: 'status',
		slugged: true,
		fields: [
			{
				name: 'type',
				label: c.type,
				kind: 'select',
				required: true,
				options: [
					{ value: 'news', label: c.newsType },
					{ value: 'article', label: c.articleType }
				]
			},
			{ name: 'title', label: c.title, kind: 'text', required: true },
			{ name: 'slug', label: c.slug, kind: 'slug', help: c.slugHelp },
			{ name: 'excerpt', label: c.excerpt, kind: 'textarea', required: true },
			{ name: 'cover_media_id', label: copy.admin.media.title, kind: 'media' },
			{ name: 'bodyHtml', label: c.body, kind: 'richtext', required: true, help: c.bodyHelp },
			{ name: 'author_display_name', label: c.author, kind: 'text' },
			{ name: 'seo_title', label: c.seoTitle, kind: 'text' },
			{ name: 'seo_description', label: c.seoDescription, kind: 'textarea' },
			{
				name: 'status',
				label: c.status,
				kind: 'select',
				required: true,
				options: [
					{ value: 'draft', label: c.draft },
					{ value: 'published', label: c.published }
				]
			}
		]
	},
	events: {
		key: 'events',
		table: 'events',
		title: c.events,
		plural: c.events,
		softDelete: true,
		publishedField: 'status',
		slugged: true,
		fields: [
			{ name: 'title', label: c.title, kind: 'text', required: true },
			{ name: 'slug', label: c.slug, kind: 'slug', help: c.slugHelp },
			{ name: 'summary', label: c.summary, kind: 'textarea', required: true },
			{ name: 'cover_media_id', label: copy.admin.media.title, kind: 'media' },
			{ name: 'bodyHtml', label: c.body, kind: 'richtext', required: true, help: c.bodyHelp },
			{ name: 'starts_at', label: c.startsAt, kind: 'datetime', required: true },
			{ name: 'ends_at', label: c.endsAt, kind: 'datetime', required: true },
			{ name: 'venue', label: c.venue, kind: 'text', required: true },
			{ name: 'address', label: c.address, kind: 'text' },
			{ name: 'volunteer_enabled', label: c.volunteerEnabled, kind: 'checkbox' },
			{ name: 'volunteer_url', label: c.volunteerUrl, kind: 'url' },
			{ name: 'volunteer_open_at', label: c.volunteerOpens, kind: 'datetime' },
			{ name: 'volunteer_close_at', label: c.volunteerCloses, kind: 'datetime' },
			{ name: 'seo_title', label: c.seoTitle, kind: 'text' },
			{ name: 'seo_description', label: c.seoDescription, kind: 'textarea' },
			{
				name: 'status',
				label: c.status,
				kind: 'select',
				required: true,
				options: [
					{ value: 'draft', label: c.draft },
					{ value: 'published', label: c.published }
				]
			}
		]
	},
	programs: {
		key: 'programs',
		table: 'programs',
		title: c.programs,
		plural: c.programs,
		softDelete: true,
		publishedField: 'status',
		slugged: true,
		fields: [
			{ name: 'title', label: c.title, kind: 'text', required: true },
			{ name: 'slug', label: c.slug, kind: 'slug', help: c.slugHelp },
			{ name: 'summary', label: c.summary, kind: 'textarea', required: true },
			{ name: 'cover_media_id', label: copy.admin.media.title, kind: 'media' },
			{ name: 'bodyHtml', label: c.body, kind: 'richtext', required: true, help: c.bodyHelp },
			{ name: 'schedule_label', label: c.scheduleSummary, kind: 'text' },
			{ name: 'location', label: c.location, kind: 'text' },
			{ name: 'seo_title', label: c.seoTitle, kind: 'text' },
			{ name: 'seo_description', label: c.seoDescription, kind: 'textarea' },
			{
				name: 'status',
				label: c.status,
				kind: 'select',
				required: true,
				options: [
					{ value: 'draft', label: c.draft },
					{ value: 'published', label: c.published }
				]
			}
		]
	},
	about: {
		key: 'about',
		table: 'about_page',
		title: c.about,
		plural: c.about,
		softDelete: false,
		publishedField: 'is_published',
		slugged: false,
		fields: [
			{ name: 'title', label: c.title, kind: 'text', required: true },
			{ name: 'lead', label: c.lead, kind: 'textarea' },
			{ name: 'hero_media_id', label: copy.admin.media.title, kind: 'media' },
			{ name: 'bodyHtml', label: c.body, kind: 'richtext', required: true, help: c.bodyHelp },
			{ name: 'is_published', label: c.isPublished, kind: 'checkbox' }
		]
	},
	schedules: {
		key: 'schedules',
		table: 'schedules',
		title: c.schedules,
		plural: c.schedules,
		softDelete: true,
		publishedField: 'is_published',
		slugged: false,
		fields: [
			{ name: 'label', label: c.label, kind: 'text', required: true },
			{ name: 'category', label: c.category, kind: 'text', required: true },
			{ name: 'details', label: c.details, kind: 'textarea' },
			{
				name: 'day_of_week',
				label: c.day,
				kind: 'select',
				required: true,
				options: days.map((label, index) => ({ value: String(index + 1), label }))
			},
			{ name: 'start_time', label: c.startTime, kind: 'time', required: true },
			{ name: 'end_time', label: c.endTime, kind: 'time', required: true },
			{ name: 'location', label: c.location, kind: 'text' },
			{ name: 'sort_order', label: c.displayOrder, kind: 'number', required: true },
			{ name: 'is_published', label: c.isPublished, kind: 'checkbox' }
		]
	},
	announcements: {
		key: 'announcements',
		table: 'announcements',
		title: c.announcements,
		plural: c.announcements,
		softDelete: true,
		publishedField: 'is_published',
		slugged: false,
		fields: [
			{ name: 'title', label: c.title, kind: 'text', required: true },
			{
				name: 'severity',
				label: c.severity,
				kind: 'select',
				required: true,
				options: [
					{ value: 'info', label: c.severityInfo },
					{ value: 'warning', label: c.severityWarning },
					{ value: 'urgent', label: c.severityUrgent }
				]
			},
			{ name: 'message', label: c.message, kind: 'textarea', required: true },
			{ name: 'link_label', label: c.linkLabel, kind: 'text' },
			{ name: 'link_url', label: c.linkUrl, kind: 'url' },
			{ name: 'starts_at', label: c.startsAt, kind: 'datetime', required: true },
			{ name: 'ends_at', label: c.endsAt, kind: 'datetime', required: true },
			{ name: 'is_published', label: c.isPublished, kind: 'checkbox' }
		]
	},
	faqs: {
		key: 'faqs',
		table: 'faqs',
		title: c.faqs,
		plural: c.faqs,
		softDelete: true,
		publishedField: 'is_published',
		slugged: false,
		fields: [
			{ name: 'question', label: c.question, kind: 'text', required: true },
			{ name: 'answerHtml', label: c.answer, kind: 'richtext', required: true, help: c.bodyHelp },
			{ name: 'sort_order', label: c.displayOrder, kind: 'number', required: true },
			{ name: 'is_published', label: c.isPublished, kind: 'checkbox' }
		]
	},
	quotes: {
		key: 'quotes',
		table: 'dhamma_quotes',
		title: c.quotes,
		plural: c.quotes,
		softDelete: true,
		publishedField: 'is_published',
		slugged: false,
		fields: [
			{ name: 'quote_text', label: c.quoteText, kind: 'textarea', required: true },
			{ name: 'source_work', label: c.sourceWork, kind: 'text', required: true },
			{ name: 'source_reference', label: c.sourceReference, kind: 'text', required: true },
			{ name: 'quote_date', label: c.quoteDate, kind: 'date', required: true },
			{ name: 'is_published', label: c.isPublished, kind: 'checkbox' }
		]
	}
};

export type AdminRecord = { [key: string]: Json };
type FormValues = { [key: string]: string | Json };
type SubmittedValues = Record<string, Json | string>;
type FieldErrors = Record<string, string>;
type Client = SupabaseClient<Database>;

export function getContentDefinition(value: string): ContentDefinition | null {
	return Object.hasOwn(definitions, value) ? definitions[value as ContentKey] : null;
}

export function getContentDefinitions() {
	return Object.values(definitions);
}

export function generateSlug(value: string): string {
	const slug = value
		.normalize('NFKD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80)
		.replace(/-+$/g, '');
	return slug || 'konten';
}

export function validateContentForm(key: ContentKey, formData: FormData, timezone: string) {
	return parseForm(definitions[key], formData, timezone);
}

export function canRestoreDeletedAt(value: string | null, now = Date.now()): boolean {
	if (!value) return false;
	const deletedAt = Date.parse(value);
	return (
		Number.isFinite(deletedAt) && now >= deletedAt && now - deletedAt <= 30 * 24 * 60 * 60 * 1000
	);
}

export function revisionEntityId(key: ContentKey, idValue: string): string {
	return key === 'about' ? 'true' : idValue;
}

export async function loadContentPage(client: Client, resource: ContentDefinition, url: URL) {
	const timezone = await getTimezone(client);
	if (resource.key === 'about') {
		const media = await loadPublicPickerMedia(client);
		const { data, error: queryError } = await client
			.from('about_page')
			.select('*')
			.eq('id', true)
			.maybeSingle();
		if (queryError) error(503, c.errors.contentUnavailable);
		return {
			mode: 'form' as const,
			resource,
			timezone,
			record: data ? toAdminRecord(data) : null,
			revisions: [],
			media
		};
	}

	const records = await fetchListRecords(client, resource.key);

	const view = url.searchParams.get('view') === 'trash' ? 'trash' : 'active';
	const statusFilter = url.searchParams.get('status') ?? 'all';
	const typeFilter = url.searchParams.get('type') ?? 'all';
	const filteredRecords = records.filter((record) => {
		const deletedAt = record.deleted_at;
		if (view === 'trash') {
			return typeof deletedAt === 'string' && canRestoreDeletedAt(deletedAt);
		}
		if (deletedAt !== null) return false;
		if (resource.key === 'posts' && typeFilter !== 'all' && record.type !== typeFilter) {
			return false;
		}
		if (statusFilter === 'all') return true;
		return resource.publishedField === 'status'
			? record.status === statusFilter
			: record.is_published === (statusFilter === 'published');
	});

	return {
		mode: 'list' as const,
		resource,
		timezone,
		records: filteredRecords,
		view,
		statusFilter,
		typeFilter
	};
}

async function fetchListRecords(client: Client, key: ContentKey): Promise<AdminRecord[]> {
	switch (key) {
		case 'posts': {
			const { data, error: queryError } = await client
				.from('posts')
				.select('id,type,title,excerpt,status,published_at,deleted_at,created_at')
				.order('created_at', { ascending: false })
				.limit(500);
			if (queryError) error(503, c.errors.listUnavailable);
			return (data ?? []).map(toAdminRecord);
		}
		case 'events': {
			const { data, error: queryError } = await client
				.from('events')
				.select('id,title,summary,status,starts_at,deleted_at,created_at')
				.order('created_at', { ascending: false })
				.limit(500);
			if (queryError) error(503, c.errors.listUnavailable);
			return (data ?? []).map(toAdminRecord);
		}
		case 'programs': {
			const { data, error: queryError } = await client
				.from('programs')
				.select('id,title,summary,status,deleted_at,created_at')
				.order('created_at', { ascending: false })
				.limit(500);
			if (queryError) error(503, c.errors.listUnavailable);
			return (data ?? []).map(toAdminRecord);
		}
		case 'schedules': {
			const { data, error: queryError } = await client
				.from('schedules')
				.select(
					'id,label,category,day_of_week,start_time,end_time,is_published,deleted_at,created_at'
				)
				.order('sort_order', { ascending: true })
				.limit(500);
			if (queryError) error(503, c.errors.listUnavailable);
			return (data ?? []).map(toAdminRecord);
		}
		case 'announcements': {
			const { data, error: queryError } = await client
				.from('announcements')
				.select('id,title,message,severity,starts_at,ends_at,is_published,deleted_at,created_at')
				.order('starts_at', { ascending: false })
				.limit(500);
			if (queryError) error(503, c.errors.listUnavailable);
			return (data ?? []).map(toAdminRecord);
		}
		case 'faqs': {
			const { data, error: queryError } = await client
				.from('faqs')
				.select('id,question,sort_order,is_published,deleted_at,created_at')
				.order('sort_order', { ascending: true })
				.limit(500);
			if (queryError) error(503, c.errors.listUnavailable);
			return (data ?? []).map(toAdminRecord);
		}
		case 'quotes': {
			const { data, error: queryError } = await client
				.from('dhamma_quotes')
				.select('id,quote_text,source_reference,display_date,is_published,deleted_at,created_at')
				.order('display_date', { ascending: false })
				.limit(500);
			if (queryError) error(503, c.errors.listUnavailable);
			return (data ?? []).map(toAdminRecord);
		}
		case 'about':
			return [];
	}
}

export async function loadContentForm(
	client: Client,
	resource: ContentDefinition,
	idValue: string | null
) {
	const timezone = await getTimezone(client);
	const media = await loadPublicPickerMedia(client);
	if (resource.key === 'about') {
		const { data, error: queryError } = await client
			.from('about_page')
			.select('*')
			.eq('id', true)
			.maybeSingle();
		if (queryError) error(503, c.errors.contentUnavailable);
		const revisions = data ? await loadRevisions(client, 'about_page', 'true') : [];
		return {
			mode: 'form' as const,
			resource,
			timezone,
			record: data ? toAdminRecord(data) : null,
			revisions,
			media
		};
	}
	if (!idValue) {
		return { mode: 'form' as const, resource, timezone, record: null, revisions: [], media };
	}
	if (!/^[0-9a-f-]{36}$/i.test(idValue)) error(404, copy.admin.content.notFound);

	const row = await getRecord(client, resource.key, idValue);
	if (!row) error(404, copy.admin.content.notFound);
	const revisions = await loadRevisions(client, resource.table, idValue);
	return { mode: 'form' as const, resource, timezone, record: row, revisions, media };
}

export async function saveContent(
	event: RequestEvent,
	resource: ContentDefinition,
	idValue: string | null
) {
	const client = requireClient(event.locals.supabase);
	const profile = requireProfile(event.locals.profile);
	const formData = await event.request.formData();
	const timezone = await getTimezone(client);
	const parsed = parseForm(resource, formData, timezone);
	if (Object.keys(parsed.errors).length > 0) {
		return fail(400, {
			message: copy.admin.content.actionFailed,
			errors: parsed.errors,
			values: parsed.submittedValues
		});
	}

	const values = parsed.values;
	const mediaErrors = await validatePickerMediaFields(client, resource, values);
	if (Object.keys(mediaErrors).length > 0) {
		return fail(400, {
			message: copy.admin.content.actionFailed,
			errors: mediaErrors,
			values: parsed.submittedValues
		});
	}
	const existing = idValue ? await getRecord(client, resource.key, idValue) : null;
	if (idValue && !existing) error(404, copy.admin.content.notFound);
	if (existing?.published_at && typeof existing.published_at === 'string') {
		values.published_at = existing.published_at;
	}
	if (resource.slugged) {
		const title = valueString(values.title);
		const requested = valueString(values.slug) || generateSlug(title);
		const slug = await findAvailableSlug(client, resource.key, requested, values, idValue);
		if (!slug) {
			return fail(400, {
				message: copy.admin.content.actionFailed,
				errors: { slug: copy.admin.content.slugConflict },
				values: parsed.submittedValues
			});
		}
		values.slug = slug;
	}

	const payload = buildPayload(
		resource.key,
		values,
		profile.id,
		valueString(existing?.created_by) || profile.id
	);
	const saved = await writeRecord(client, resource.key, payload, idValue);
	if (saved.error) {
		if (saved.error.code === '23505') {
			return fail(400, {
				message: copy.admin.content.actionFailed,
				errors:
					resource.key === 'quotes'
						? { quote_date: copy.admin.content.quoteDateConflict }
						: { slug: copy.admin.content.slugConflict },
				values: parsed.submittedValues
			});
		}
		error(503, c.errors.saveUnavailable);
	}
	if (idValue && !saved.data) error(404, copy.admin.content.notFound);
	redirect(303, `/admin/${resource.key === 'about' ? 'about' : resource.key}`);
}

export async function toggleContent(event: RequestEvent, resource: ContentDefinition) {
	const client = requireClient(event.locals.supabase);
	const formData = await event.request.formData();
	const idValue = formData.get('id');
	if (typeof idValue !== 'string' || !/^[0-9a-f-]{36}$/i.test(idValue)) {
		return fail(400, { message: copy.admin.content.actionFailed });
	}
	if (!resource.publishedField || resource.key === 'about') {
		return fail(400, { message: copy.admin.content.actionFailed });
	}
	const currentlyPublished = formData.get('published') === 'true';
	const result = await updatePublishState(client, resource.key, idValue, !currentlyPublished);
	if (result.error) error(503, c.errors.publishUnavailable);
	if (!result.data) error(404, copy.admin.content.notFound);
	redirect(303, `/admin/${resource.key}`);
}

export async function softDeleteContent(event: RequestEvent, resource: ContentDefinition) {
	const client = requireClient(event.locals.supabase);
	const formData = await event.request.formData();
	const idValue = formData.get('id');
	if (!resource.softDelete || typeof idValue !== 'string' || !/^[0-9a-f-]{36}$/i.test(idValue)) {
		return fail(400, { message: copy.admin.content.actionFailed });
	}
	const result = await updateDeletedAt(client, resource.key, idValue, new Date().toISOString());
	if (result.error) error(503, c.errors.trashUnavailable);
	if ('data' in result && !result.data) error(404, copy.admin.content.notFound);
	redirect(303, `/admin/${resource.key}`);
}

export async function restoreContent(event: RequestEvent, resource: ContentDefinition) {
	const client = requireClient(event.locals.supabase);
	const formData = await event.request.formData();
	const idValue = formData.get('id');
	if (!resource.softDelete || typeof idValue !== 'string' || !/^[0-9a-f-]{36}$/i.test(idValue)) {
		return fail(400, { message: copy.admin.content.actionFailed });
	}
	const row = await getRecord(client, resource.key, idValue);
	if (!row || typeof row.deleted_at !== 'string') error(404, copy.admin.content.notFound);
	if (!canRestoreDeletedAt(row.deleted_at)) {
		return fail(400, { message: copy.admin.content.expiredTrash });
	}
	const result = await updateDeletedAt(client, resource.key, idValue, null);
	if (result.error) error(503, c.errors.restoreUnavailable);
	if ('data' in result && !result.data) error(404, copy.admin.content.notFound);
	redirect(303, `/admin/${resource.key}?view=trash`);
}

export async function restoreRevision(
	event: RequestEvent,
	resource: ContentDefinition,
	idValue: string
) {
	const client = requireClient(event.locals.supabase);
	const formData = await event.request.formData();
	const revisionId = formData.get('revision_id');
	if (typeof revisionId !== 'string' || !/^[0-9a-f-]{36}$/i.test(revisionId)) {
		return fail(400, { message: copy.admin.content.actionFailed });
	}
	const { data, error: queryError } = await client
		.from('content_revisions')
		.select('snapshot')
		.eq('id', revisionId)
		.eq('entity_table', resource.table)
		.eq('entity_id', revisionEntityId(resource.key, idValue))
		.maybeSingle();
	if (queryError) error(503, c.errors.revisionReadFailed);
	if (!data || !isRecord(data.snapshot)) error(404, copy.admin.content.notFound);
	for (const field of resource.fields) {
		if (field.kind !== 'richtext') continue;
		const bodyKey = field.name === 'answerHtml' ? 'answer' : 'body';
		if (!isValidRichTextDocument(data.snapshot[bodyKey])) {
			return fail(400, {
				message: copy.admin.content.actionFailed,
				errors: { [field.name]: copy.admin.content.actionFailed }
			});
		}
	}

	const timezone = await getTimezone(client);
	const formDataForSnapshot = snapshotToForm(resource, data.snapshot, timezone);
	const parsed = parseForm(resource, formDataForSnapshot, timezone);
	if (Object.keys(parsed.errors).length > 0) {
		return fail(400, {
			message: copy.admin.content.actionFailed,
			errors: parsed.errors,
			values: parsed.submittedValues
		});
	}
	const profile = requireProfile(event.locals.profile);
	const current = resource.key === 'about' ? null : await getRecord(client, resource.key, idValue);
	if (resource.key !== 'about' && !current) error(404, copy.admin.content.notFound);
	if (
		typeof current?.published_at === 'string' &&
		valueString(parsed.values.status) === 'published'
	) {
		parsed.values.published_at = current.published_at;
	}
	if (resource.slugged) {
		const slug = await findAvailableSlug(
			client,
			resource.key,
			valueString(parsed.values.slug) || generateSlug(valueString(parsed.values.title)),
			parsed.values,
			idValue
		);
		if (!slug) {
			return fail(400, {
				message: copy.admin.content.slugConflict,
				values: parsed.submittedValues
			});
		}
		parsed.values.slug = slug;
	}
	const mediaErrors = await validatePickerMediaFields(client, resource, parsed.values);
	if (Object.keys(mediaErrors).length > 0) {
		return fail(400, {
			message: copy.admin.content.actionFailed,
			errors: mediaErrors,
			values: parsed.submittedValues
		});
	}
	const payload = buildPayload(
		resource.key,
		parsed.values,
		profile.id,
		valueString(current?.created_by) || profile.id
	);
	const result = await writeRecord(
		client,
		resource.key,
		payload,
		resource.key === 'about' ? null : idValue
	);
	if (result.error) error(503, c.errors.revisionRestoreUnavailable);
	if (resource.key !== 'about' && !result.data) error(404, copy.admin.content.notFound);
	redirect(303, resource.key === 'about' ? '/admin/about' : `/admin/${resource.key}/${idValue}`);
}

export function makeContentActions(resource: ContentDefinition, idValue: string | null): Actions {
	return {
		save: (event) => saveContent(event, resource, idValue),
		trash: (event) => softDeleteContent(event, resource),
		restore: (event) => restoreContent(event, resource),
		toggle: (event) => toggleContent(event, resource),
		restoreRevision: (event) =>
			idValue || resource.key === 'about'
				? restoreRevision(event, resource, idValue ?? 'true')
				: fail(400, { message: copy.admin.content.actionFailed })
	};
}

export type ContentPageData =
	| {
			mode: 'list';
			resource: ContentDefinition;
			timezone: string;
			records: AdminRecord[];
			view: string;
			statusFilter: string;
			typeFilter: string;
	  }
	| {
			mode: 'form';
			resource: ContentDefinition;
			timezone: string;
			record: AdminRecord | null;
			revisions: AdminRecord[];
			media: PickerMedia[];
	  };

export type ContentFormResult = {
	message?: string;
	errors?: Record<string, string>;
	values?: Record<string, Json | string>;
};

async function getTimezone(client: Client): Promise<string> {
	const { data, error: queryError } = await client
		.from('site_settings')
		.select('timezone')
		.eq('id', true)
		.maybeSingle();
	if (queryError) error(503, c.errors.timezoneUnavailable);
	return data?.timezone ?? 'Asia/Jakarta';
}

async function getRecord(client: Client, key: ContentKey, idValue: string) {
	switch (key) {
		case 'posts': {
			const { data, error: queryError } = await client
				.from('posts')
				.select('*')
				.eq('id', idValue)
				.maybeSingle();
			if (queryError) error(503, c.errors.contentUnavailable);
			return data ? toAdminRecord(data) : null;
		}
		case 'events': {
			const { data, error: queryError } = await client
				.from('events')
				.select('*')
				.eq('id', idValue)
				.maybeSingle();
			if (queryError) error(503, c.errors.contentUnavailable);
			return data ? toAdminRecord(data) : null;
		}
		case 'programs': {
			const { data, error: queryError } = await client
				.from('programs')
				.select('*')
				.eq('id', idValue)
				.maybeSingle();
			if (queryError) error(503, c.errors.contentUnavailable);
			return data ? toAdminRecord(data) : null;
		}
		case 'about': {
			const { data, error: queryError } = await client
				.from('about_page')
				.select('*')
				.eq('id', true)
				.maybeSingle();
			if (queryError) error(503, c.errors.contentUnavailable);
			return data ? toAdminRecord(data) : null;
		}
		case 'schedules': {
			const { data, error: queryError } = await client
				.from('schedules')
				.select('*')
				.eq('id', idValue)
				.maybeSingle();
			if (queryError) error(503, c.errors.contentUnavailable);
			return data ? toAdminRecord(data) : null;
		}
		case 'announcements': {
			const { data, error: queryError } = await client
				.from('announcements')
				.select('*')
				.eq('id', idValue)
				.maybeSingle();
			if (queryError) error(503, c.errors.contentUnavailable);
			return data ? toAdminRecord(data) : null;
		}
		case 'faqs': {
			const { data, error: queryError } = await client
				.from('faqs')
				.select('*')
				.eq('id', idValue)
				.maybeSingle();
			if (queryError) error(503, c.errors.contentUnavailable);
			return data ? toAdminRecord(data) : null;
		}
		case 'quotes': {
			const { data, error: queryError } = await client
				.from('dhamma_quotes')
				.select('*')
				.eq('id', idValue)
				.maybeSingle();
			if (queryError) error(503, c.errors.contentUnavailable);
			return data ? toAdminRecord(data) : null;
		}
	}
}

async function loadRevisions(client: Client, table: string, entityId: string) {
	const { data, error: queryError } = await client
		.from('content_revisions')
		.select('id,revision_no,snapshot,created_at')
		.eq(
			'entity_table',
			table as Database['public']['Tables']['content_revisions']['Row']['entity_table']
		)
		.eq('entity_id', entityId)
		.order('revision_no', { ascending: false })
		.limit(20);
	if (queryError) error(503, c.errors.revisionsUnavailable);
	return (data ?? []).map(toAdminRecord);
}

function parseForm(resource: ContentDefinition, formData: FormData, timezone: string) {
	const values: FormValues = {};
	const submittedValues: SubmittedValues = {};
	const errors: FieldErrors = {};
	for (const field of resource.fields) {
		if (field.kind === 'richtext') {
			try {
				const document = sanitizeRichTextHtml(formData.get(field.name));
				if (field.required && !richTextHasText(document))
					errors[field.name] = copy.admin.content.required;
				values[field.name === 'answerHtml' ? 'answer' : 'body'] = document;
				submittedValues[field.name === 'answerHtml' ? 'answer' : 'body'] = document;
			} catch {
				errors[field.name] = copy.admin.content.actionFailed;
			}
			continue;
		}
		if (field.kind === 'checkbox') {
			const checked = formData.get(field.name) === 'on' || formData.get(field.name) === 'true';
			values[field.name] = checked;
			submittedValues[field.name] = checked;
			continue;
		}
		const raw = formData.get(field.name);
		const input = typeof raw === 'string' ? raw.trim() : '';
		submittedValues[field.name] = input;
		if (field.required && !input) errors[field.name] = copy.admin.content.required;
		if (!input) {
			values[field.name] = '';
			continue;
		}
		const maximumLength = field.kind === 'url' ? 2048 : field.kind === 'textarea' ? 10_000 : 500;
		if (input.length > maximumLength) {
			errors[field.name] = copy.admin.content.actionFailed;
		}
		if (field.kind === 'datetime') {
			const timestamp = parseLocalDateTime(input, timezone);
			if (!timestamp) errors[field.name] = copy.admin.content.invalidDate;
			else values[field.name] = timestamp;
		} else if (field.kind === 'date') {
			if (!isValidCalendarDate(input)) {
				errors[field.name] = copy.admin.content.invalidDate;
			}
			values[field.name] = input;
		} else if (field.kind === 'time') {
			if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input))
				errors[field.name] = copy.admin.content.invalidDate;
			values[field.name] = input;
		} else if (field.kind === 'number') {
			const parsed = Number(input);
			if (!Number.isSafeInteger(parsed)) errors[field.name] = copy.admin.content.invalidOrder;
			values[field.name] = input;
		} else if (field.kind === 'url') {
			if (!isHttpsUrl(input)) errors[field.name] = copy.admin.content.invalidUrl;
			values[field.name] = input;
		} else {
			values[field.name] = input;
		}
		if (
			field.kind === 'select' &&
			field.options &&
			!field.options.some((option) => option.value === input)
		) {
			errors[field.name] = copy.admin.content.actionFailed;
		}
	}

	if (resource.key === 'events' && values.volunteer_enabled === true) {
		if (!isGoogleFormUrl(valueString(values.volunteer_url))) {
			errors.volunteer_url = copy.admin.content.invalidVolunteer;
		}
		if (!valueString(values.volunteer_open_at)) {
			errors.volunteer_open_at = copy.admin.content.required;
		}
		if (!valueString(values.volunteer_close_at)) {
			errors.volunteer_close_at = copy.admin.content.required;
		} else if (
			valueString(values.volunteer_open_at) &&
			Date.parse(valueString(values.volunteer_close_at)) <=
				Date.parse(valueString(values.volunteer_open_at))
		) {
			errors.volunteer_close_at = copy.admin.content.invalidRange;
		}
	}
	if (resource.key === 'events' || resource.key === 'announcements') {
		if (
			valueString(values.starts_at) &&
			valueString(values.ends_at) &&
			Date.parse(valueString(values.ends_at)) <= Date.parse(valueString(values.starts_at))
		) {
			errors.ends_at = copy.admin.content.invalidRange;
		}
	}
	if (
		resource.key === 'schedules' &&
		valueString(values.start_time) &&
		valueString(values.end_time)
	) {
		if (valueString(values.end_time) <= valueString(values.start_time)) {
			errors.end_time = copy.admin.content.invalidRange;
		}
	}
	if (resource.key === 'announcements') {
		const url = valueString(values.link_url);
		if (url && !valueString(values.link_label)) errors.link_label = copy.admin.content.required;
	}
	return { values, errors, submittedValues };
}

function isValidCalendarDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function buildPayload(
	key: ContentKey,
	values: FormValues,
	actorId: string,
	createdBy: string
):
	| { key: 'posts'; value: Database['public']['Tables']['posts']['Insert'] }
	| { key: 'events'; value: Database['public']['Tables']['events']['Insert'] }
	| { key: 'programs'; value: Database['public']['Tables']['programs']['Insert'] }
	| { key: 'about'; value: Database['public']['Tables']['about_page']['Insert'] }
	| { key: 'schedules'; value: Database['public']['Tables']['schedules']['Insert'] }
	| { key: 'announcements'; value: Database['public']['Tables']['announcements']['Insert'] }
	| { key: 'faqs'; value: Database['public']['Tables']['faqs']['Insert'] }
	| { key: 'quotes'; value: Database['public']['Tables']['dhamma_quotes']['Insert'] } {
	const publishedAt =
		valueBoolean(values.is_published) || valueString(values.status) === 'published'
			? valueString(values.published_at) || new Date().toISOString()
			: null;
	switch (key) {
		case 'posts':
			return {
				key,
				value: {
					type: valueString(values.type) === 'article' ? 'article' : 'news',
					title: valueString(values.title),
					slug: valueString(values.slug),
					excerpt: valueString(values.excerpt),
					body: valueJson(values.body),
					cover_media_id: optionalText(values.cover_media_id),
					author_display_name: optionalText(values.author_display_name),
					seo_title: valueString(values.seo_title),
					seo_description: valueString(values.seo_description),
					status: valueString(values.status) === 'published' ? 'published' : 'draft',
					published_at: publishedAt,
					created_by: createdBy,
					updated_by: actorId
				}
			};
		case 'events':
			return {
				key,
				value: {
					title: valueString(values.title),
					slug: valueString(values.slug),
					summary: valueString(values.summary),
					body: valueJson(values.body),
					starts_at: valueString(values.starts_at),
					ends_at: valueString(values.ends_at),
					venue: valueString(values.venue),
					address: optionalText(values.address),
					cover_media_id: optionalText(values.cover_media_id),
					volunteer_url: valueBoolean(values.volunteer_enabled)
						? optionalText(values.volunteer_url)
						: null,
					volunteer_open_at: valueBoolean(values.volunteer_enabled)
						? optionalText(values.volunteer_open_at)
						: null,
					volunteer_close_at: valueBoolean(values.volunteer_enabled)
						? optionalText(values.volunteer_close_at)
						: null,
					seo_title: valueString(values.seo_title),
					seo_description: valueString(values.seo_description),
					status: valueString(values.status) === 'published' ? 'published' : 'draft',
					published_at: publishedAt,
					created_by: createdBy,
					updated_by: actorId
				}
			};
		case 'programs':
			return {
				key,
				value: {
					title: valueString(values.title),
					slug: valueString(values.slug),
					summary: valueString(values.summary),
					body: valueJson(values.body),
					schedule_label: optionalText(values.schedule_label),
					location: optionalText(values.location),
					cover_media_id: optionalText(values.cover_media_id),
					seo_title: valueString(values.seo_title),
					seo_description: valueString(values.seo_description),
					status: valueString(values.status) === 'published' ? 'published' : 'draft',
					published_at: publishedAt,
					created_by: createdBy,
					updated_by: actorId
				}
			};
		case 'about':
			return {
				key,
				value: {
					id: true,
					title: valueString(values.title),
					lead: valueString(values.lead),
					body: valueJson(values.body),
					hero_media_id: optionalText(values.hero_media_id),
					is_published: valueBoolean(values.is_published),
					updated_by: actorId
				}
			};
		case 'schedules':
			return {
				key,
				value: {
					label: valueString(values.label),
					category: valueString(values.category),
					details: optionalText(values.details),
					day_of_week: Number(valueString(values.day_of_week)),
					start_time: valueString(values.start_time),
					end_time: valueString(values.end_time),
					location: optionalText(values.location),
					sort_order: Number(valueString(values.sort_order)),
					is_published: valueBoolean(values.is_published),
					created_by: createdBy,
					updated_by: actorId
				}
			};
		case 'announcements':
			return {
				key,
				value: {
					title: valueString(values.title),
					message: valueString(values.message),
					severity:
						valueString(values.severity) === 'urgent'
							? 'urgent'
							: valueString(values.severity) === 'warning'
								? 'warning'
								: 'info',
					link_label: optionalText(values.link_label),
					link_url: optionalText(values.link_url),
					starts_at: valueString(values.starts_at),
					ends_at: valueString(values.ends_at),
					is_published: valueBoolean(values.is_published),
					created_by: createdBy,
					updated_by: actorId
				}
			};
		case 'faqs':
			return {
				key,
				value: {
					question: valueString(values.question),
					answer: valueJson(values.answer),
					sort_order: Number(valueString(values.sort_order)),
					is_published: valueBoolean(values.is_published),
					created_by: createdBy,
					updated_by: actorId
				}
			};
		case 'quotes':
			return {
				key,
				value: {
					quote_text: valueString(values.quote_text),
					source_work: valueString(values.source_work) || 'Dhammapada',
					source_reference: valueString(values.source_reference),
					display_date: valueString(values.quote_date),
					is_published: valueBoolean(values.is_published),
					created_by: createdBy,
					updated_by: actorId
				}
			};
	}
}

async function writeRecord(
	client: Client,
	key: ContentKey,
	payload: ReturnType<typeof buildPayload>,
	idValue: string | null
) {
	switch (key) {
		case 'posts':
			if (payload.key !== key) return { error: { code: '22023' } };
			return idValue
				? await client
						.from('posts')
						.update(payload.value)
						.eq('id', idValue)
						.select('id')
						.maybeSingle()
				: await client.from('posts').insert(payload.value).select('id').single();
		case 'events':
			if (payload.key !== key) return { error: { code: '22023' } };
			return idValue
				? await client
						.from('events')
						.update(payload.value)
						.eq('id', idValue)
						.select('id')
						.maybeSingle()
				: await client.from('events').insert(payload.value).select('id').single();
		case 'programs':
			if (payload.key !== key) return { error: { code: '22023' } };
			return idValue
				? await client
						.from('programs')
						.update(payload.value)
						.eq('id', idValue)
						.select('id')
						.maybeSingle()
				: await client.from('programs').insert(payload.value).select('id').single();
		case 'about':
			if (payload.key !== key) return { error: { code: '22023' } };
			return await client.from('about_page').upsert(payload.value).select('id').single();
		case 'schedules':
			if (payload.key !== key) return { error: { code: '22023' } };
			return idValue
				? await client
						.from('schedules')
						.update(payload.value)
						.eq('id', idValue)
						.select('id')
						.maybeSingle()
				: await client.from('schedules').insert(payload.value).select('id').single();
		case 'announcements':
			if (payload.key !== key) return { error: { code: '22023' } };
			return idValue
				? await client
						.from('announcements')
						.update(payload.value)
						.eq('id', idValue)
						.select('id')
						.maybeSingle()
				: await client.from('announcements').insert(payload.value).select('id').single();
		case 'faqs':
			if (payload.key !== key) return { error: { code: '22023' } };
			return idValue
				? await client
						.from('faqs')
						.update(payload.value)
						.eq('id', idValue)
						.select('id')
						.maybeSingle()
				: await client.from('faqs').insert(payload.value).select('id').single();
		case 'quotes':
			if (payload.key !== key) return { error: { code: '22023' } };
			return idValue
				? await client
						.from('dhamma_quotes')
						.update(payload.value)
						.eq('id', idValue)
						.select('id')
						.maybeSingle()
				: await client.from('dhamma_quotes').insert(payload.value).select('id').single();
	}
}

async function findAvailableSlug(
	client: Client,
	key: ContentKey,
	requested: string,
	values: FormValues,
	idValue: string | null
) {
	const base = generateSlug(requested);
	const type = valueString(values.type);
	for (let suffix = 1; suffix <= 100; suffix += 1) {
		const slug = suffix === 1 ? base : `${base}-${suffix}`;
		const exists = await slugExists(client, key, slug, type, idValue);
		if (exists === null) return null;
		if (!exists) return slug;
	}
	return null;
}

async function slugExists(
	client: Client,
	key: ContentKey,
	slug: string,
	type: string,
	idValue: string | null
) {
	let query;
	switch (key) {
		case 'posts':
			query = client
				.from('posts')
				.select('id')
				.eq('slug', slug)
				.eq('type', type === 'article' ? 'article' : 'news')
				.is('deleted_at', null);
			break;
		case 'events':
			query = client.from('events').select('id').eq('slug', slug).is('deleted_at', null);
			break;
		case 'programs':
			query = client.from('programs').select('id').eq('slug', slug).is('deleted_at', null);
			break;
		default:
			return false;
	}
	if (idValue) query = query.neq('id', idValue);
	const { data, error: queryError } = await query.limit(1);
	if (queryError) error(503, c.errors.slugCheckFailed);
	return (data?.length ?? 0) > 0;
}

async function updatePublishState(
	client: Client,
	key: ContentKey,
	idValue: string,
	publish: boolean
) {
	const publishedAt = publish ? new Date().toISOString() : null;
	switch (key) {
		case 'posts':
			return client
				.from('posts')
				.update({ status: publish ? 'published' : 'draft', published_at: publishedAt })
				.eq('id', idValue)
				.select('id')
				.maybeSingle();
		case 'events':
			return client
				.from('events')
				.update({ status: publish ? 'published' : 'draft', published_at: publishedAt })
				.eq('id', idValue)
				.select('id')
				.maybeSingle();
		case 'programs':
			return client
				.from('programs')
				.update({ status: publish ? 'published' : 'draft', published_at: publishedAt })
				.eq('id', idValue)
				.select('id')
				.maybeSingle();
		case 'schedules':
			return client
				.from('schedules')
				.update({ is_published: publish })
				.eq('id', idValue)
				.select('id')
				.maybeSingle();
		case 'announcements':
			return client
				.from('announcements')
				.update({ is_published: publish })
				.eq('id', idValue)
				.select('id')
				.maybeSingle();
		case 'faqs':
			return client
				.from('faqs')
				.update({ is_published: publish })
				.eq('id', idValue)
				.select('id')
				.maybeSingle();
		case 'quotes':
			return client
				.from('dhamma_quotes')
				.update({ is_published: publish })
				.eq('id', idValue)
				.select('id')
				.maybeSingle();
		case 'about':
			return client
				.from('about_page')
				.update({ is_published: publish })
				.eq('id', true)
				.select('id')
				.maybeSingle();
	}
}

async function updateDeletedAt(
	client: Client,
	key: ContentKey,
	idValue: string,
	deletedAt: string | null
) {
	switch (key) {
		case 'posts':
			return deletedAt
				? client
						.from('posts')
						.update({ deleted_at: deletedAt })
						.eq('id', idValue)
						.is('deleted_at', null)
						.select('id')
						.maybeSingle()
				: client
						.from('posts')
						.update({ deleted_at: null })
						.eq('id', idValue)
						.not('deleted_at', 'is', null)
						.select('id')
						.maybeSingle();
		case 'events':
			return deletedAt
				? client
						.from('events')
						.update({ deleted_at: deletedAt })
						.eq('id', idValue)
						.is('deleted_at', null)
						.select('id')
						.maybeSingle()
				: client
						.from('events')
						.update({ deleted_at: null })
						.eq('id', idValue)
						.not('deleted_at', 'is', null)
						.select('id')
						.maybeSingle();
		case 'programs':
			return deletedAt
				? client
						.from('programs')
						.update({ deleted_at: deletedAt })
						.eq('id', idValue)
						.is('deleted_at', null)
						.select('id')
						.maybeSingle()
				: client
						.from('programs')
						.update({ deleted_at: null })
						.eq('id', idValue)
						.not('deleted_at', 'is', null)
						.select('id')
						.maybeSingle();
		case 'schedules':
			return deletedAt
				? client
						.from('schedules')
						.update({ deleted_at: deletedAt })
						.eq('id', idValue)
						.is('deleted_at', null)
						.select('id')
						.maybeSingle()
				: client
						.from('schedules')
						.update({ deleted_at: null })
						.eq('id', idValue)
						.not('deleted_at', 'is', null)
						.select('id')
						.maybeSingle();
		case 'announcements':
			return deletedAt
				? client
						.from('announcements')
						.update({ deleted_at: deletedAt })
						.eq('id', idValue)
						.is('deleted_at', null)
						.select('id')
						.maybeSingle()
				: client
						.from('announcements')
						.update({ deleted_at: null })
						.eq('id', idValue)
						.not('deleted_at', 'is', null)
						.select('id')
						.maybeSingle();
		case 'faqs':
			return deletedAt
				? client
						.from('faqs')
						.update({ deleted_at: deletedAt })
						.eq('id', idValue)
						.is('deleted_at', null)
						.select('id')
						.maybeSingle()
				: client
						.from('faqs')
						.update({ deleted_at: null })
						.eq('id', idValue)
						.not('deleted_at', 'is', null)
						.select('id')
						.maybeSingle();
		case 'quotes':
			return deletedAt
				? client
						.from('dhamma_quotes')
						.update({ deleted_at: deletedAt })
						.eq('id', idValue)
						.is('deleted_at', null)
						.select('id')
						.maybeSingle()
				: client
						.from('dhamma_quotes')
						.update({ deleted_at: null })
						.eq('id', idValue)
						.not('deleted_at', 'is', null)
						.select('id')
						.maybeSingle();
		case 'about':
			return { error: null };
	}
}

function snapshotToForm(
	resource: ContentDefinition,
	snapshot: { [key: string]: Json | undefined },
	timezone: string
) {
	const formData = new FormData();
	for (const field of resource.fields) {
		const snapshotName = field.name === 'quote_date' ? 'display_date' : field.name;
		if (field.kind === 'richtext') {
			const bodyKey = field.name === 'answerHtml' ? 'answer' : 'body';
			const document = snapshot[bodyKey];
			formData.set(field.name, document ? formatRichText(document) : '');
		} else if (field.kind === 'checkbox') {
			if (snapshot[snapshotName] === true) formData.set(field.name, 'on');
		} else if (field.kind === 'datetime' && typeof snapshot[snapshotName] === 'string') {
			const value = snapshot[snapshotName];
			if (typeof value === 'string')
				formData.set(field.name, formatDateTimeForInput(value, timezone));
		} else if (
			field.kind === 'select' ||
			field.kind === 'date' ||
			field.kind === 'time' ||
			field.kind === 'number'
		) {
			const value = snapshot[snapshotName];
			if (typeof value === 'string' || typeof value === 'number')
				formData.set(field.name, String(value));
		} else {
			const value = snapshot[snapshotName];
			if (typeof value === 'string') formData.set(field.name, value);
		}
	}
	return formData;
}

function parseLocalDateTime(value: string, timezone: string): string | null {
	if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
	const localAsUtc = Date.parse(`${value}:00Z`);
	if (Number.isNaN(localAsUtc)) return null;
	const parts = new Intl.DateTimeFormat('en-CA', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hourCycle: 'h23'
	}).formatToParts(new Date(localAsUtc));
	const part = (name: Intl.DateTimeFormatPartTypes) =>
		parts.find((entry) => entry.type === name)?.value;
	const representedAsUtc = Date.UTC(
		Number(part('year')),
		Number(part('month')) - 1,
		Number(part('day')),
		Number(part('hour')),
		Number(part('minute')),
		Number(part('second'))
	);
	const instant = localAsUtc - (representedAsUtc - localAsUtc);
	const verifyParts = new Intl.DateTimeFormat('en-CA', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).formatToParts(new Date(instant));
	const formatted = Object.fromEntries(verifyParts.map((entry) => [entry.type, entry.value]));
	return `${formatted.year}-${formatted.month}-${formatted.day}T${formatted.hour}:${formatted.minute}` ===
		value
		? new Date(instant).toISOString()
		: null;
}

function formatDateTimeForInput(value: string, timezone: string): string {
	const parts = new Intl.DateTimeFormat('en-CA', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).formatToParts(new Date(value));
	const part = (name: Intl.DateTimeFormatPartTypes) =>
		parts.find((entry) => entry.type === name)?.value;
	return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}

function isHttpsUrl(value: string): boolean {
	try {
		const url = new URL(value);
		return url.protocol === 'https:' && url.username === '' && url.password === '';
	} catch {
		return false;
	}
}

function isGoogleFormUrl(value: string): boolean {
	if (!isHttpsUrl(value)) return false;
	const hostname = new URL(value).hostname.toLowerCase();
	return (
		hostname === 'forms.gle' ||
		(hostname === 'docs.google.com' && new URL(value).pathname.startsWith('/forms/'))
	);
}

function richTextHasText(value: Json): boolean {
	if (!isRecord(value) || !Array.isArray(value.content)) return false;
	const visit = (node: Json): boolean => {
		if (!isRecord(node)) return false;
		if (typeof node.text === 'string' && node.text.trim()) return true;
		return Array.isArray(node.content) && node.content.some(visit);
	};
	return value.content.some(visit);
}

function toAdminRecord(value: object): AdminRecord {
	const result: AdminRecord = {};
	for (const [key, entry] of Object.entries(value)) {
		if (isJson(entry)) result[key] = entry;
	}
	return result;
}

function isJson(value: unknown): value is Json {
	if (
		value === null ||
		typeof value === 'string' ||
		typeof value === 'number' ||
		typeof value === 'boolean'
	)
		return true;
	if (Array.isArray(value)) return value.every(isJson);
	if (typeof value === 'object') return Object.values(value).every(isJson);
	return false;
}

function isRecord(value: Json): value is { [key: string]: Json | undefined } {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function valueString(value: Json | string | undefined): string {
	return typeof value === 'string' ? value : '';
}

function valueBoolean(value: Json | string | undefined): boolean {
	return value === true;
}

function valueJson(value: Json | string | undefined): Json {
	return isJson(value) ? value : null;
}

function optionalText(value: Json | string | undefined): string | null {
	const text = valueString(value).trim();
	return text || null;
}

function requireClient(client: Client | null): Client {
	if (!client) error(503, c.errors.serviceUnavailable);
	return client;
}

function requireProfile(profile: Profile | null): Profile {
	if (!profile?.is_active) error(403, c.errors.staffRequired);
	return profile;
}

async function validatePickerMediaFields(
	client: Client,
	resource: ContentDefinition,
	values: FormValues
) {
	const errors: Record<string, string> = {};
	for (const field of resource.fields) {
		if (field.kind !== 'media') continue;
		const mediaId = optionalText(values[field.name]);
		if (!mediaId) continue;
		const { data, error: queryError } = await client
			.from('media')
			.select('storage_bucket')
			.eq('id', mediaId)
			.maybeSingle();
		if (queryError) error(503, copy.admin.media.unavailable);
		if (data?.storage_bucket !== 'public-images' && data?.storage_bucket !== 'site-media-public') {
			errors[field.name] = copy.admin.media.invalidType;
		}
	}
	return errors;
}

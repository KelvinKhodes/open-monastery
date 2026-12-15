<script lang="ts">
	import { resolve } from '$app/paths';
	import RichTextEditor from '#lib/components/RichTextEditor.svelte';
	import MediaPicker from '#lib/components/MediaPicker.svelte';
	import { id as copy } from '#lib/i18n/id.js';
	import type {
		AdminField,
		AdminRecord,
		ContentDefinition,
		ContentFormResult,
		ContentPageData
	} from '#lib/server/admin-content.js';
	import type { Json } from '#lib/types/database.js';

	let { data, form }: { data: ContentPageData; form?: ContentFormResult | null } = $props();
	const c = copy.admin.content;
	let initial = $derived(
		data.mode === 'form' ? initialFormValues(data.resource, data.record, data.timezone) : {}
	);

	function titleOf(record: AdminRecord): string {
		for (const key of ['title', 'question', 'label', 'quote_text']) {
			const value = record[key];
			if (typeof value === 'string') return value;
		}
		return c.title;
	}

	function initialFormValues(
		resource: ContentDefinition,
		record: AdminRecord | null,
		timezone: string
	): Record<string, Json | string> {
		const values: Record<string, Json | string> = {};
		for (const field of resource.fields) {
			if (field.kind === 'richtext') {
				const key = field.name === 'answerHtml' ? 'answer' : 'body';
				values[field.name] = record?.[key] ?? {
					type: 'doc',
					content: [{ type: 'paragraph', content: [] }]
				};
			} else if (field.kind === 'datetime') {
				const value = record?.[field.name];
				values[field.name] =
					typeof value === 'string' ? formatDateTimeForInput(value, timezone) : '';
			} else if (field.kind === 'checkbox') {
				values[field.name] =
					field.name === 'volunteer_enabled'
						? typeof record?.volunteer_url === 'string' && record.volunteer_url.length > 0
						: record?.[field.name] === true;
			} else if (field.name === 'quote_date') {
				values[field.name] = record?.display_date ?? '';
			} else if (record?.[field.name] === undefined && field.name === 'status') {
				values[field.name] = 'draft';
			} else if (record?.[field.name] === undefined && field.name === 'type') {
				values[field.name] = 'news';
			} else if (record?.[field.name] === undefined && field.name === 'severity') {
				values[field.name] = 'info';
			} else if (record?.[field.name] === undefined && field.name === 'day_of_week') {
				values[field.name] = '1';
			} else if (record?.[field.name] === undefined && field.name === 'sort_order') {
				values[field.name] = '0';
			} else {
				values[field.name] = record?.[field.name] ?? '';
			}
		}
		return values;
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

	function recordId(record: AdminRecord): string {
		return typeof record.id === 'string' ? record.id : '';
	}

	function displayValue(value: Json | undefined): string {
		return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
	}

	function summaryOf(record: AdminRecord, resource: ContentDefinition, timezone: string): string {
		if (resource.key === 'schedules' && typeof record.category === 'string') {
			const day =
				typeof record.day_of_week === 'number' ? copy.public.dayNames[record.day_of_week - 1] : '';
			const start = typeof record.start_time === 'string' ? record.start_time.slice(0, 5) : '';
			const end = typeof record.end_time === 'string' ? record.end_time.slice(0, 5) : '';
			return `${record.category}, ${day} pukul ${start} sampai ${end}`;
		}
		if (resource.key === 'events' && typeof record.starts_at === 'string') {
			const summary = typeof record.summary === 'string' ? record.summary : '';
			return `${summary}, ${displayDate(record.starts_at, timezone)}`;
		}
		if (resource.key === 'quotes' && typeof record.display_date === 'string') {
			const source = typeof record.source_reference === 'string' ? record.source_reference : '';
			return `${source}, ${displayDate(record.display_date, timezone)}`;
		}
		for (const key of [
			'excerpt',
			'summary',
			'message',
			'details',
			'source_reference',
			'schedule_label'
		]) {
			const value = record[key];
			if (typeof value === 'string' && value) return value;
		}
		return '';
	}

	function isPublished(record: AdminRecord): boolean {
		return record.status === 'published' || record.is_published === true;
	}

	function statusOf(record: AdminRecord): string {
		return isPublished(record) ? c.published : c.draft;
	}

	function fieldValue(field: AdminField): string {
		const submitted = form?.values?.[field.name];
		const value = submitted ?? initial[field.name];
		if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
			return String(value);
		}
		return '';
	}

	function checkboxValue(field: AdminField): boolean {
		const submitted = form?.values?.[field.name];
		return submitted === true || (submitted === undefined && initial[field.name] === true);
	}

	function richTextValue(field: AdminField): Json {
		const submitted = form?.values?.[field.name === 'answerHtml' ? 'answer' : 'body'];
		const value = submitted ?? initial[field.name];
		return value !== null && typeof value === 'object'
			? value
			: { type: 'doc', content: [{ type: 'paragraph', content: [] }] };
	}

	function fieldError(name: string): string | undefined {
		return form?.errors?.[name];
	}

	function confirmAction(event: SubmitEvent, message: string) {
		if (!window.confirm(message)) event.preventDefault();
	}

	function displayDate(value: Json | undefined, timezone?: string): string {
		if (typeof value !== 'string') return '';
		const date = new Date(value);
		return Number.isNaN(date.getTime())
			? value
			: new Intl.DateTimeFormat('id-ID', {
					dateStyle: 'medium',
					...(timezone ? { timeZone: timezone } : {})
				}).format(date);
	}
</script>

<svelte:head>
	<title>
		{data.mode === 'list'
			? `${data.resource.title} | ${copy.brand}`
			: `${data.record ? c.edit : c.create} ${data.resource.title} | ${copy.brand}`}
	</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

{#if data.mode === 'list'}
	<section class="content-page" aria-labelledby="page-title">
		<p class="eyebrow">{copy.admin.title}</p>
		<h1 id="page-title">{data.resource.plural}</h1>
		<div class="list-heading">
			<p>{data.view === 'trash' ? c.trash : c.listTitle}</p>
			{#if data.resource.key !== 'about' && data.view !== 'trash'}
				<a
					class="primary-button"
					href={resolve('/admin/[resource]/new', { resource: data.resource.key })}
				>
					{c.create}
				</a>
			{/if}
		</div>

		{#if data.resource.key === 'posts'}
			<nav class="type-filter" aria-label={c.type}>
				<a
					href={resolve('/admin/[resource]', { resource: data.resource.key })}
					aria-current={data.typeFilter === 'all' ? 'page' : undefined}
				>
					{c.posts}
				</a>
				<a
					href={resolve('/admin/[resource]?type=news', { resource: 'posts' })}
					aria-current={data.typeFilter === 'news' ? 'page' : undefined}
				>
					{c.news}
				</a>
				<a
					href={resolve('/admin/[resource]?type=article', { resource: 'posts' })}
					aria-current={data.typeFilter === 'article' ? 'page' : undefined}
				>
					{c.articles}
				</a>
			</nav>
		{/if}

		<form class="filters" method="GET">
			<label>
				<span>{c.status}</span>
				<select name="status" value={data.statusFilter}>
					<option value="all">{c.all}</option>
					<option value="draft">{c.draft}</option>
					<option value="published">{c.published}</option>
				</select>
			</label>
			<input type="hidden" name="type" value={data.typeFilter} />
			{#if data.view === 'trash'}<input type="hidden" name="view" value="trash" />{/if}
			<button class="secondary-button" type="submit">{copy.public.search}</button>
			<a href={resolve('/admin/[resource]?view=trash', { resource: data.resource.key })}>
				{c.trash}
			</a>
			{#if data.view === 'trash'}
				<a href={resolve('/admin/[resource]', { resource: data.resource.key })}>{c.active}</a>
			{/if}
		</form>

		{#if data.records.length === 0}
			<p class="empty-state">{data.view === 'trash' ? c.trashEmpty : c.empty}</p>
		{:else}
			<ul class="record-list">
				{#each data.records as record (recordId(record))}
					<li class="record-card">
						<div class="record-copy">
							<h2>{titleOf(record)}</h2>
							{#if summaryOf(record, data.resource, data.timezone)}
								<p>{summaryOf(record, data.resource, data.timezone)}</p>
							{/if}
							<p class="record-meta">
								<span>{statusOf(record)}</span>
								{#if record.type === 'news'}<span>{c.news}</span>{/if}
								{#if record.type === 'article'}<span>{c.articles}</span>{/if}
								{#if record.deleted_at}<span>{displayDate(record.deleted_at)}</span>{/if}
							</p>
						</div>
						<div class="record-actions">
							{#if data.view === 'trash'}
								<form
									method="POST"
									action="?/restore"
									onsubmit={(event) => confirmAction(event, c.confirmRestore)}
								>
									<input type="hidden" name="id" value={recordId(record)} />
									<button class="secondary-button" type="submit">{c.restore}</button>
								</form>
							{:else}
								<a
									class="secondary-button"
									href={resolve('/admin/[resource]/[id]', {
										resource: data.resource.key,
										id: recordId(record)
									})}
								>
									{c.edit}
								</a>
								<form
									method="POST"
									action="?/toggle"
									onsubmit={(event) => confirmAction(event, c.confirmPublish)}
								>
									<input type="hidden" name="id" value={recordId(record)} />
									<input type="hidden" name="published" value={String(isPublished(record))} />
									<button class="secondary-button" type="submit">
										{isPublished(record) ? c.unpublish : c.publish}
									</button>
								</form>
								<form
									method="POST"
									action="?/trash"
									onsubmit={(event) => confirmAction(event, c.confirmTrash)}
								>
									<input type="hidden" name="id" value={recordId(record)} />
									<button class="danger-button" type="submit">{c.delete}</button>
								</form>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{:else}
	<section class="content-page" aria-labelledby="page-title">
		<p class="eyebrow">{copy.admin.title}</p>
		<h1 id="page-title">{data.record ? c.edit : c.create} {data.resource.title}</h1>
		{#if form?.message}<p class="form-message" role="alert">{form.message}</p>{/if}
		<form class="content-form" method="POST" action="?/save" novalidate>
			{#each data.resource.fields as field (field.name)}
				<div class="form-field" class:has-error={fieldError(field.name)}>
					{#if field.kind === 'richtext'}
						<RichTextEditor
							name={field.name}
							label={field.label}
							value={richTextValue(field)}
							help={field.help}
							toolbarLabel={c.formatToolbar}
						/>
					{:else if field.kind === 'media'}
						<MediaPicker
							media={data.media}
							name={field.name}
							label={field.label}
							value={fieldValue(field)}
						/>
					{:else if field.kind === 'checkbox'}
						<label class="checkbox-field">
							<input type="checkbox" name={field.name} checked={checkboxValue(field)} />
							<span>{field.label}</span>
						</label>
					{:else if field.kind === 'textarea'}
						<label for={field.name}>{field.label}</label>
						{#if field.help}<p class="field-help">{field.help}</p>{/if}
						<textarea
							id={field.name}
							name={field.name}
							required={field.required ?? false}
							aria-invalid={fieldError(field.name) ? 'true' : undefined}
							aria-describedby={fieldError(field.name) ? `${field.name}-error` : undefined}
							value={fieldValue(field)}></textarea>
					{:else if field.kind === 'select'}
						<label for={field.name}>{field.label}</label>
						<select
							id={field.name}
							name={field.name}
							required={field.required ?? false}
							aria-invalid={fieldError(field.name) ? 'true' : undefined}
							aria-describedby={fieldError(field.name) ? `${field.name}-error` : undefined}
						>
							{#each field.options ?? [] as option (option.value)}
								<option value={option.value} selected={fieldValue(field) === option.value}>
									{option.label}
								</option>
							{/each}
						</select>
					{:else}
						<label for={field.name}>{field.label}</label>
						{#if field.help}<p class="field-help">{field.help}</p>{/if}
						<input
							id={field.name}
							name={field.name}
							type={field.kind === 'slug'
								? 'text'
								: field.kind === 'datetime'
									? 'datetime-local'
									: field.kind}
							required={field.required ?? false}
							aria-invalid={fieldError(field.name) ? 'true' : undefined}
							aria-describedby={fieldError(field.name) ? `${field.name}-error` : undefined}
							value={fieldValue(field)}
							min={field.kind === 'number' ? '0' : undefined}
							step={field.kind === 'number' ? '1' : undefined}
						/>
					{/if}
					{#if fieldError(field.name)}
						<p class="field-error" id={`${field.name}-error`}>{fieldError(field.name)}</p>
					{/if}
				</div>
			{/each}
			<div class="form-actions">
				<button class="primary-button" type="submit">{c.save}</button>
				<a
					class="secondary-button"
					href={resolve('/admin/[resource]', { resource: data.resource.key })}
				>
					{c.cancel}
				</a>
			</div>
		</form>

		{#if data.record && data.resource.softDelete}
			<form
				class="trash-form"
				method="POST"
				action="?/trash"
				onsubmit={(event) => confirmAction(event, c.confirmTrash)}
			>
				<input type="hidden" name="id" value={recordId(data.record)} />
				<button class="danger-button" type="submit">{c.delete}</button>
			</form>
		{/if}

		{#if data.record && data.revisions.length > 0}
			<section class="revision-section" aria-labelledby="revisions-title">
				<h2 id="revisions-title">{c.revisions}</h2>
				<ul class="revision-list">
					{#each data.revisions as revision (recordId(revision))}
						<li>
							<details>
								<summary>
									{c.revisionVersion}
									{displayValue(revision.revision_no)}, {displayDate(revision.created_at)}
								</summary>
								<pre>{JSON.stringify(revision.snapshot, null, 2)}</pre>
								<form
									method="POST"
									action="?/restoreRevision"
									onsubmit={(event) => confirmAction(event, c.confirmRevision)}
								>
									<input type="hidden" name="revision_id" value={recordId(revision)} />
									<button class="secondary-button" type="submit">{c.restoreRevision}</button>
								</form>
							</details>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</section>
{/if}

<style>
	.content-page {
		max-width: 62rem;
	}

	.eyebrow {
		margin: 0 0 0.4rem;
		color: var(--color-primary);
		font-weight: 700;
	}

	h1 {
		margin: 0;
		font-size: clamp(1.75rem, 5vw, 2.5rem);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.list-heading {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin: 1.25rem 0;
	}

	.list-heading p {
		margin: 0;
		font-weight: 700;
	}

	.type-filter,
	.filters {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.75rem;
		margin: 1rem 0;
	}

	.type-filter a,
	.filters a {
		display: inline-flex;
		min-height: 3rem;
		align-items: center;
		padding: 0.5rem 0.75rem;
		border-radius: 0.45rem;
		color: var(--color-primary);
		font-weight: 700;
	}

	.type-filter a[aria-current='page'] {
		background: var(--color-soft-primary);
		text-decoration: none;
	}

	.filters label {
		display: grid;
		min-width: min(100%, 12rem);
		gap: 0.35rem;
		font-weight: 700;
	}

	.filters select {
		min-height: 3rem;
		padding: 0.5rem;
		border: 1px solid var(--color-border);
		border-radius: 0.45rem;
		background: white;
		color: var(--color-text);
		font: inherit;
	}

	.record-list,
	.revision-list {
		display: grid;
		gap: 0.85rem;
		margin: 1.25rem 0 0;
		padding: 0;
		list-style: none;
	}

	.record-card {
		display: grid;
		min-width: 0;
		gap: 1rem;
		padding: clamp(1rem, 3vw, 1.4rem);
		border: 1px solid var(--color-border);
		border-radius: 0.75rem;
		background: white;
	}

	.record-copy {
		min-width: 0;
	}

	.record-copy h2 {
		margin: 0;
		font-size: 1.2rem;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}

	.record-copy p {
		margin: 0.5rem 0 0;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}

	.record-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		color: var(--color-muted-text);
		font-size: 0.95rem;
	}

	.record-meta span {
		padding: 0.15rem 0.45rem;
		border-radius: 0.35rem;
		background: var(--color-muted);
	}

	.record-actions,
	.form-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.65rem;
	}

	.record-actions form {
		margin: 0;
	}

	.primary-button,
	.secondary-button,
	.danger-button {
		display: inline-flex;
		min-height: 3rem;
		align-items: center;
		justify-content: center;
		padding: 0.55rem 0.85rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
		color: var(--color-text);
		font: inherit;
		font-weight: 700;
		text-align: center;
		text-decoration: none;
		cursor: pointer;
	}

	.primary-button {
		border-color: var(--color-primary);
		background: var(--color-primary);
		color: white;
	}

	.danger-button {
		border-color: #8d2929;
		color: #8d2929;
	}

	.empty-state,
	.form-message {
		padding: 1rem;
		border-radius: 0.6rem;
		background: var(--color-muted);
		line-height: 1.55;
	}

	.content-form {
		display: grid;
		gap: 1.25rem;
		margin-top: 1.5rem;
	}

	.form-field {
		display: grid;
		min-width: 0;
		gap: 0.45rem;
	}

	.form-field > label {
		font-weight: 700;
	}

	.form-field input:not([type='checkbox']),
	.form-field textarea,
	.form-field select {
		width: 100%;
		min-height: 3rem;
		padding: 0.65rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 0.45rem;
		background: white;
		color: var(--color-text);
		font: inherit;
	}

	.form-field textarea {
		min-height: 7rem;
		resize: vertical;
		line-height: 1.55;
	}

	.field-help {
		margin: 0;
		color: var(--color-muted-text);
		font-size: 0.95rem;
		line-height: 1.5;
	}

	.field-error {
		margin: 0;
		color: #8d2929;
		font-weight: 600;
	}

	.checkbox-field {
		display: flex;
		min-height: 3rem;
		align-items: center;
		gap: 0.75rem;
		font-weight: 700;
	}

	.checkbox-field input {
		width: 1.35rem;
		height: 1.35rem;
		accent-color: var(--color-primary);
	}

	.has-error input,
	.has-error textarea,
	.has-error select {
		border-color: #8d2929;
	}

	.trash-form,
	.revision-section {
		margin-top: 2rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-border);
	}

	.revision-section h2 {
		margin: 0;
		font-size: 1.3rem;
	}

	.revision-list li {
		min-width: 0;
		padding: 0.8rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
	}

	.revision-list summary {
		min-height: 3rem;
		align-content: center;
		cursor: pointer;
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.revision-list pre {
		max-height: 20rem;
		overflow: auto;
		padding: 0.75rem;
		border-radius: 0.4rem;
		background: var(--color-muted);
		font-size: 0.85rem;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	a:focus-visible,
	button:focus-visible,
	input:focus-visible,
	select:focus-visible,
	textarea:focus-visible,
	summary:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
	}

	@media (min-width: 42rem) {
		.record-card {
			grid-template-columns: minmax(0, 1fr) auto;
			align-items: center;
		}
	}
</style>

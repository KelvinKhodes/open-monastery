<script lang="ts">
	import { resolve } from '$app/paths';
	import { id } from '#lib/i18n/id.js';
	import MediaPicker from '#lib/components/MediaPicker.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const c = id.admin.gallery;
	const content = id.admin.content;

	function fieldValue(name: string, fallback = '') {
		const values: unknown = form?.values;
		const value: unknown =
			typeof values === 'object' && values !== null && name in values
				? Reflect.get(values, name)
				: undefined;
		return typeof value === 'string' || typeof value === 'number' ? String(value) : fallback;
	}

	function fieldError(name: string) {
		const errors: unknown = form?.errors;
		const value: unknown =
			typeof errors === 'object' && errors !== null && name in errors
				? Reflect.get(errors, name)
				: undefined;
		return typeof value === 'string' ? value : undefined;
	}

	function fieldBoolean(name: string) {
		const values: unknown = form?.values;
		return (
			typeof values === 'object' &&
			values !== null &&
			name in values &&
			Reflect.get(values, name) === true
		);
	}

	function confirm(event: SubmitEvent, message: string) {
		if (!window.confirm(message)) event.preventDefault();
	}
</script>

<svelte:head>
	<title>{c.title} | {id.brand}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="gallery-page" aria-labelledby="gallery-title">
	<p class="eyebrow">{id.admin.title}</p>
	<h1 id="gallery-title">{c.title}</h1>
	<nav class="view-filter" aria-label={c.status}>
		<a href={resolve('/admin/gallery')} aria-current={data.view === 'active' ? 'page' : undefined}>
			{c.active}
		</a>
		<a
			href={resolve('/admin/gallery?view=trash')}
			aria-current={data.view === 'trash' ? 'page' : undefined}
		>
			{c.trash}
		</a>
	</nav>

	{#if data.view === 'active'}
		<details class="create-panel">
			<summary>{c.createAlbum}</summary>
			{#if form?.message}<p role="alert">{form.message}</p>{/if}
			<form method="POST" action="?/create" class="album-form">
				<label>
					<span>{c.albumTitle}</span>
					<input name="title" type="text" maxlength="200" required value={fieldValue('title')} />
					{#if fieldError('title')}<span class="field-error">{fieldError('title')}</span>{/if}
				</label>
				<label>
					<span>{c.slug}</span>
					<input name="slug" type="text" maxlength="200" value={fieldValue('slug')} />
					<span class="field-help">{c.slugHelp}</span>
					{#if fieldError('slug')}<span class="field-error">{fieldError('slug')}</span>{/if}
				</label>
				<label>
					<span>{c.description}</span>
					<textarea name="description" maxlength="5000">{fieldValue('description')}</textarea>
					{#if fieldError('description')}
						<span class="field-error">{fieldError('description')}</span>
					{/if}
				</label>
				<MediaPicker
					media={data.media}
					name="cover_media_id"
					label={c.cover}
					value={fieldValue('cover_media_id')}
				/>
				<label>
					<span>{content.displayOrder}</span>
					<input
						name="sort_order"
						type="number"
						min="0"
						step="1"
						value={fieldValue('sort_order', '0')}
					/>
					{#if fieldError('sort_order')}
						<span class="field-error">{fieldError('sort_order')}</span>
					{/if}
				</label>
				<label class="checkbox-field">
					<input name="is_published" type="checkbox" checked={fieldBoolean('is_published')} />
					<span>{c.publish}</span>
				</label>
				<button class="primary-button" type="submit">{c.save}</button>
			</form>
		</details>
	{/if}

	{#if data.albums.length}
		<ul class="album-list">
			{#each data.albums as album (album.id)}
				{@const cover = data.media.find((item) => item.id === album.cover_media_id)}
				<li class="album-card">
					{#if cover}<img src={cover.url} alt={cover.alt_text} loading="lazy" />{/if}
					<div class="album-info">
						<h2>{album.title}</h2>
						<p class="meta">{album.is_published ? content.published : content.draft}</p>
						{#if album.description}<p>{album.description}</p>{/if}
						<div class="actions">
							<a class="secondary-button" href={resolve('/admin/gallery/[id]', { id: album.id })}>
								{content.edit}
							</a>
							{#if data.view === 'trash'}
								<form
									method="POST"
									action="?/restore"
									onsubmit={(event) => confirm(event, c.confirmRestore)}
								>
									<input type="hidden" name="id" value={album.id} />
									<button class="secondary-button" type="submit">{c.restore}</button>
								</form>
							{:else}
								<form method="POST" action="?/toggle">
									<input type="hidden" name="id" value={album.id} />
									<button class="secondary-button" type="submit">
										{album.is_published ? content.unpublish : content.publish}
									</button>
								</form>
								<form
									method="POST"
									action="?/trash"
									onsubmit={(event) => confirm(event, c.confirmDelete)}
								>
									<input type="hidden" name="id" value={album.id} />
									<button class="danger-button" type="submit">{c.delete}</button>
								</form>
							{/if}
						</div>
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<p>{data.view === 'trash' ? content.trashEmpty : c.empty}</p>
	{/if}
</section>

<style>
	.gallery-page {
		display: grid;
		gap: 1rem;
		max-width: 68rem;
	}

	h1,
	h2,
	p {
		margin: 0;
	}

	h1 {
		font-size: clamp(1.75rem, 5vw, 2.5rem);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.eyebrow {
		color: var(--color-primary);
		font-weight: 700;
	}

	.view-filter,
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.65rem;
	}

	.view-filter a {
		display: inline-flex;
		min-height: 3rem;
		align-items: center;
		padding: 0.5rem 0.75rem;
		border-radius: 0.45rem;
		color: var(--color-primary);
		font-weight: 700;
	}

	.view-filter a[aria-current='page'] {
		background: var(--color-soft-primary);
		text-decoration: none;
	}

	.create-panel,
	.album-card {
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.65rem;
		background: white;
	}

	.create-panel summary {
		min-height: 3rem;
		align-content: center;
		font-weight: 700;
		cursor: pointer;
	}

	.album-form,
	.album-form label {
		display: grid;
		gap: 0.55rem;
	}

	.album-form {
		gap: 0.9rem;
		margin-top: 1rem;
	}

	.album-form label span {
		font-weight: 700;
	}

	.album-form input:not([type='checkbox']),
	.album-form textarea {
		width: 100%;
		min-height: 3rem;
		padding: 0.6rem;
		border: 1px solid var(--color-border);
		border-radius: 0.45rem;
		font: inherit;
	}

	.album-form textarea {
		min-height: 6rem;
		resize: vertical;
	}

	.field-help {
		color: var(--color-muted-text);
		font-size: 0.95rem;
	}

	.field-error {
		color: var(--color-text);
		font-size: 0.95rem;
		font-weight: 700;
	}

	.checkbox-field {
		display: flex;
		min-height: 3rem;
		align-items: center;
		gap: 0.65rem;
	}

	.checkbox-field input {
		width: 1.25rem;
		height: 1.25rem;
	}

	.album-list {
		display: grid;
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.album-card {
		display: grid;
		min-width: 0;
		grid-template-columns: minmax(0, 12rem) minmax(0, 1fr);
		gap: 1rem;
	}

	.album-card > img {
		width: 100%;
		max-height: 12rem;
		aspect-ratio: 4 / 3;
		border-radius: 0.45rem;
		object-fit: cover;
	}

	.album-info {
		display: grid;
		min-width: 0;
		align-content: start;
		gap: 0.7rem;
		overflow-wrap: anywhere;
	}

	.album-info h2 {
		font-size: 1.25rem;
	}

	.meta {
		font-weight: 700;
	}

	button,
	.secondary-button,
	.primary-button,
	.danger-button {
		display: inline-flex;
		min-height: 3rem;
		align-items: center;
		justify-content: center;
		padding: 0.55rem 0.8rem;
		border: 1px solid var(--color-border);
		border-radius: 0.45rem;
		background: white;
		color: var(--color-primary);
		font: inherit;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}

	.primary-button {
		border-color: var(--color-primary);
		background: var(--color-primary);
		color: white;
	}

	.danger-button {
		color: var(--color-text);
	}

	button:focus-visible,
	a:focus-visible,
	input:focus-visible,
	textarea:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
	}

	@media (max-width: 36rem) {
		.album-card {
			grid-template-columns: 1fr;
		}
	}
</style>

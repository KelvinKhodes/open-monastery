<script lang="ts">
	import { resolve } from '$app/paths';
	import { id } from '#lib/i18n/id.js';
	import MediaPicker from '#lib/components/MediaPicker.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const c = id.admin.gallery;
	const content = id.admin.content;
	const albumPath = $derived(resolve('/admin/gallery/[id]', { id: data.album.id }));

	function fieldValue(name: string, fallback = '') {
		const values = form?.values;
		const value = values && name in values ? values[name as keyof typeof values] : undefined;
		return typeof value === 'string' || typeof value === 'number' ? String(value) : fallback;
	}

	function fieldError(name: string) {
		const errors = form?.errors;
		return errors && name in errors ? errors[name as keyof typeof errors] : undefined;
	}

	function confirm(event: SubmitEvent, message: string) {
		if (!window.confirm(message)) event.preventDefault();
	}
</script>

<svelte:head>
	<title>{c.editAlbum} | {id.brand}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="album-page" aria-labelledby="album-title">
	<p class="eyebrow">{id.admin.title}</p>
	<a href={resolve('/admin/gallery')} class="back-link">{c.title}</a>
	<h1 id="album-title">{c.editAlbum}: {data.album.title}</h1>
	{#if data.message}<p class="status" role="status">{data.message}</p>{/if}
	{#if form?.message}<p class="status" role="alert">{form.message}</p>{/if}

	<form class="album-form" method="POST" action="?/save">
		<label>
			<span>{c.albumTitle}</span>
			<input
				name="title"
				type="text"
				maxlength="200"
				required
				value={fieldValue('title', data.album.title)}
			/>
			{#if fieldError('title')}<span class="field-error">{fieldError('title')}</span>{/if}
		</label>
		<label>
			<span>{c.slug}</span>
			<input name="slug" type="text" maxlength="200" value={fieldValue('slug', data.album.slug)} />
			<span class="field-help">{c.slugHelp}</span>
			{#if fieldError('slug')}<span class="field-error">{fieldError('slug')}</span>{/if}
		</label>
		<label>
			<span>{c.description}</span>
			<textarea name="description" maxlength="5000"
				>{fieldValue('description', data.album.description ?? '')}</textarea
			>
			{#if fieldError('description')}
				<span class="field-error">{fieldError('description')}</span>
			{/if}
		</label>
		<MediaPicker
			media={data.media}
			name="cover_media_id"
			label={c.cover}
			value={fieldValue('cover_media_id', data.album.cover_media_id ?? '')}
		/>
		<label>
			<span>{content.displayOrder}</span>
			<input
				name="sort_order"
				type="number"
				min="0"
				step="1"
				value={fieldValue('sort_order', String(data.album.sort_order))}
			/>
			{#if fieldError('sort_order')}
				<span class="field-error">{fieldError('sort_order')}</span>
			{/if}
		</label>
		<label class="checkbox-field">
			<input
				name="is_published"
				type="checkbox"
				checked={form?.values?.is_published === true || (!form && data.album.is_published)}
			/>
			<span>{c.publish}</span>
		</label>
		<button class="primary-button" type="submit">{c.save}</button>
	</form>

	<div class="album-actions">
		{#if data.album.deleted_at}
			<form method="POST" action="?/restore" onsubmit={(event) => confirm(event, c.confirmRestore)}>
				<button class="secondary-button" type="submit">{c.restore}</button>
			</form>
		{:else}
			<form method="POST" action="?/trash" onsubmit={(event) => confirm(event, c.confirmDelete)}>
				<button class="danger-button" type="submit">{c.delete}</button>
			</form>
		{/if}
	</div>

	<section class="photo-section" aria-labelledby="photos-title">
		<h2 id="photos-title">{c.photos}</h2>
		<nav class="view-filter" aria-label={c.status}>
			<a href={albumPath} aria-current={data.view === 'active' ? 'page' : undefined}>
				{c.active}
			</a>
			<a
				href={resolve('/admin/gallery/[id]?view=trash', { id: data.album.id })}
				aria-current={data.view === 'trash' ? 'page' : undefined}
			>
				{c.trash}
			</a>
		</nav>

		{#if data.view === 'active' && !data.album.deleted_at}
			<details class="add-photo">
				<summary>{c.addPhoto}</summary>
				<form method="POST" action="?/addItem" class="album-form">
					<MediaPicker media={data.media} name="media_id" label={c.image} />
					{#if fieldError('media_id')}
						<p class="field-error" role="alert">{fieldError('media_id')}</p>
					{/if}
					<label>
						<span>{c.itemTitle}</span>
						<input name="title" type="text" maxlength="200" required />
						{#if fieldError('title')}<span class="field-error">{fieldError('title')}</span>{/if}
					</label>
					<label>
						<span>{c.caption}</span>
						<textarea name="caption" maxlength="1000"></textarea>
					</label>
					<label>
						<span>{c.capturedOn}</span>
						<input name="captured_on" type="date" />
					</label>
					<label class="checkbox-field">
						<input name="is_published" type="checkbox" />
						<span>{c.publish}</span>
					</label>
					<button class="primary-button" type="submit">{c.addPhoto}</button>
				</form>
			</details>
		{/if}

		{#if data.items.length}
			<ol class="photo-list">
				{#each data.items as item, index (item.id)}
					{@const photo = data.media.find((media) => media.id === item.media_id)}
					<li class="photo-card">
						{#if photo}<img src={photo.url} alt={photo.alt_text} loading="lazy" />{/if}
						{#if data.view === 'trash'}
							<div class="photo-actions">
								<p>{item.title}</p>
								<form
									method="POST"
									action="?/restoreItem"
									onsubmit={(event) => confirm(event, c.confirmRestore)}
								>
									<input type="hidden" name="item_id" value={item.id} />
									<button class="secondary-button" type="submit">{c.restore}</button>
								</form>
							</div>
						{:else}
							<div class="photo-content">
								<form method="POST" action="?/updateItem" class="item-form">
									<input type="hidden" name="item_id" value={item.id} />
									<label>
										<span>{c.itemTitle}</span>
										<input name="title" type="text" maxlength="200" required value={item.title} />
									</label>
									<label>
										<span>{c.caption}</span>
										<textarea name="caption" maxlength="1000">{item.caption ?? ''}</textarea>
									</label>
									<label>
										<span>{c.capturedOn}</span>
										<input name="captured_on" type="date" value={item.captured_on ?? ''} />
									</label>
									<label class="checkbox-field">
										<input name="is_published" type="checkbox" checked={item.is_published} />
										<span>{c.publish}</span>
									</label>
									<button class="secondary-button" type="submit">{c.save}</button>
								</form>
								<div class="photo-actions">
									<p>{content.displayOrder}: {index + 1}</p>
									<div class="order-controls">
										{#if index > 0}
											<form method="POST" action="?/moveItem">
												<input type="hidden" name="item_id" value={item.id} />
												<input type="hidden" name="direction" value="up" />
												<button class="secondary-button" type="submit">{c.up}</button>
											</form>
										{/if}
										{#if index < data.items.length - 1}
											<form method="POST" action="?/moveItem">
												<input type="hidden" name="item_id" value={item.id} />
												<input type="hidden" name="direction" value="down" />
												<button class="secondary-button" type="submit">{c.down}</button>
											</form>
										{/if}
									</div>
									<form
										method="POST"
										action="?/trashItem"
										onsubmit={(event) => confirm(event, c.confirmItemDelete)}
									>
										<input type="hidden" name="item_id" value={item.id} />
										<button class="danger-button" type="submit">{c.delete}</button>
									</form>
								</div>
							</div>
						{/if}
					</li>
				{/each}
			</ol>
		{:else}
			<p>{data.view === 'trash' ? content.trashEmpty : c.photosEmpty}</p>
		{/if}
	</section>
</section>

<style>
	.album-page {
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
		font-size: clamp(1.6rem, 5vw, 2.25rem);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.eyebrow {
		color: var(--color-primary);
		font-weight: 700;
	}

	.back-link {
		width: fit-content;
		min-height: 3rem;
		align-content: center;
		color: var(--color-primary);
		font-weight: 700;
	}

	.album-form,
	.album-form label,
	.item-form,
	.item-form label {
		display: grid;
		gap: 0.55rem;
	}

	.album-form {
		gap: 0.9rem;
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.65rem;
		background: white;
	}

	label span {
		font-weight: 700;
	}

	.album-form input:not([type='checkbox']),
	.album-form textarea,
	.item-form input:not([type='checkbox']),
	.item-form textarea {
		width: 100%;
		min-height: 3rem;
		padding: 0.6rem;
		border: 1px solid var(--color-border);
		border-radius: 0.45rem;
		font: inherit;
	}

	textarea {
		min-height: 5rem;
		resize: vertical;
	}

	.field-help {
		color: var(--color-muted-text);
		font-size: 0.95rem;
	}

	.field-error {
		color: var(--color-text);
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

	.status {
		font-weight: 700;
	}

	.album-actions,
	.photo-actions,
	.order-controls,
	.view-filter {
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

	.photo-section {
		display: grid;
		gap: 1rem;
	}

	.photo-section h2 {
		font-size: 1.4rem;
	}

	.add-photo,
	.photo-card {
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.65rem;
		background: white;
	}

	.add-photo summary {
		min-height: 3rem;
		align-content: center;
		font-weight: 700;
		cursor: pointer;
	}

	.photo-list {
		display: grid;
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.photo-card {
		display: grid;
		grid-template-columns: minmax(0, 12rem) minmax(0, 1fr);
		align-items: start;
		gap: 1rem;
	}

	.photo-card > img {
		width: 100%;
		max-height: 14rem;
		aspect-ratio: 4 / 3;
		border-radius: 0.45rem;
		object-fit: cover;
	}

	.photo-content,
	.item-form {
		display: grid;
		min-width: 0;
		gap: 0.75rem;
	}

	.item-form {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		align-items: end;
	}

	.item-form > label,
	.item-form > button {
		min-width: 0;
	}

	.photo-actions {
		justify-content: space-between;
		padding-top: 0.5rem;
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
		.photo-card {
			grid-template-columns: 1fr;
		}
	}
</style>

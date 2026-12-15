<script lang="ts">
	import { resolve } from '$app/paths';
	import { id } from '#lib/i18n/id.js';
	import { processImage } from '#lib/media/image-processor.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const c = id.admin.media;
	let search = $state('');
	let bucketFilter = $state('all');
	let uploadForm: HTMLFormElement;
	let uploadStatus = $state('');
	let busy = $state(false);
	let uploadBucket = $derived(data.uploadBucket);
	let records = $derived(
		data.records.filter((record) => {
			const matchesText = `${record.alt_text} ${record.caption}`
				.toLocaleLowerCase()
				.includes(search.toLocaleLowerCase());
			const matchesBucket = bucketFilter === 'all' || record.storage_bucket === bucketFilter;
			return matchesText && matchesBucket;
		})
	);
	async function upload(event: SubmitEvent) {
		event.preventDefault();
		uploadStatus = '';
		busy = true;
		try {
			const formData = new FormData(uploadForm);
			const source = formData.get('file');
			if (!(source instanceof File)) throw new Error(c.invalidType);
			const processed = await processImage(source);
			formData.set('file', processed.file);
			formData.set('width', String(processed.width));
			formData.set('height', String(processed.height));
			const response = await fetch('/admin/media/upload', { method: 'POST', body: formData });
			const payload: unknown = await response.json();
			if (!response.ok) {
				const message =
					typeof payload === 'object' &&
					payload !== null &&
					'message' in payload &&
					typeof payload.message === 'string'
						? payload.message
						: c.uploadFailed;
				throw new Error(message);
			}
			uploadStatus = c.uploaded;
			uploadForm.reset();
			window.location.assign('/admin/media?uploaded=1');
		} catch (cause) {
			uploadStatus = cause instanceof Error ? cause.message : c.uploadFailed;
		} finally {
			busy = false;
		}
	}

	function confirmDelete(event: SubmitEvent) {
		if (!window.confirm(c.confirmDelete)) event.preventDefault();
	}
</script>

<svelte:head>
	<title>{c.title} | {id.brand}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="media-page" aria-labelledby="media-title">
	<p class="eyebrow">{id.admin.title}</p>
	<h1 id="media-title">{c.title}</h1>
	{#if data.uploadBucket === 'private-donations'}
		<a class="back-link" href={resolve('/admin/donations')}>{c.backToDonations}</a>
	{/if}
	<p class="notice">{c.description}</p>
	{#if data.role === 'owner'}<p class="notice">{c.privateDescription}</p>{/if}
	{#if data.message}<p class="status" role="status">{data.message}</p>{/if}
	{#if form?.message}<p class="status" role="alert">{form.message}</p>{/if}

	<form class="upload-form" bind:this={uploadForm} onsubmit={upload}>
		<h2>{c.upload}</h2>
		<label>
			<span>{c.file}</span>
			<input
				name="file"
				type="file"
				accept="image/jpeg,image/png,image/webp"
				required
				disabled={busy}
			/>
		</label>
		<label>
			<span>{c.altText}</span>
			<input name="alt_text" type="text" maxlength="500" required disabled={busy} />
		</label>
		<label>
			<span>{c.caption}</span>
			<textarea name="caption" maxlength="1000" disabled={busy}></textarea>
		</label>
		{#if data.role === 'owner'}
			<label>
				<span>{c.filter}</span>
				<select name="bucket" bind:value={uploadBucket}>
					<option value="public-images">{c.publicImages}</option>
					<option value="private-donations">{c.privateDonations}</option>
				</select>
			</label>
		{:else}
			<input type="hidden" name="bucket" value="public-images" />
		{/if}
		{#if uploadBucket === 'public-images'}
			<label class="public-consent">
				<input name="public_acknowledged" type="checkbox" required disabled={busy} />
				<span>{c.publicConfirm}</span>
			</label>
		{/if}
		<button class="primary-button" type="submit" disabled={busy}>
			{busy ? c.uploading : c.upload}
		</button>
		<p role="status" aria-live="polite">{uploadStatus}</p>
	</form>

	<div class="filters">
		<label>
			<span>{c.search}</span>
			<input bind:value={search} type="search" />
		</label>
		<label>
			<span>{c.filter}</span>
			<select bind:value={bucketFilter}>
				<option value="all">{c.allMedia}</option>
				<option value="public-images">{c.publicImages}</option>
				{#if data.role === 'owner'}
					<option value="private-donations">{c.privateDonations}</option>
				{/if}
			</select>
		</label>
	</div>

	{#if records.length}
		<ul class="media-grid">
			{#each records as record (record.id)}
				<li class="media-card">
					{#if record.url}
						<img src={record.url} alt={record.alt_text} loading="lazy" />
					{/if}
					<div class="media-info">
						<p class="metadata">
							{record.storage_bucket === 'private-donations' ? c.privateDonations : c.publicImages}
							<span>
								{c.usage}: {record.usageCount ? `${c.used} (${record.usageCount})` : c.unused}
							</span>
						</p>
						<form method="POST" action="?/update" class="edit-form">
							<input type="hidden" name="id" value={record.id} />
							<label>
								<span>{c.altText}</span>
								<input
									name="alt_text"
									type="text"
									maxlength="500"
									required
									value={record.alt_text}
								/>
							</label>
							<label>
								<span>{c.caption}</span>
								<textarea name="caption" maxlength="1000">{record.caption}</textarea>
							</label>
							<button class="secondary-button" type="submit">{c.update}</button>
						</form>
						{#if record.usageCount > 0}
							<p class="warning">{c.referenced}</p>
						{/if}
						<form method="POST" action="?/delete" onsubmit={confirmDelete}>
							<input type="hidden" name="id" value={record.id} />
							<button class="danger-button" type="submit" disabled={record.usageCount > 0}>
								{c.delete}
							</button>
						</form>
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<p>{c.empty}</p>
	{/if}
</section>

<style>
	.media-page {
		display: grid;
		gap: 1rem;
		max-width: 72rem;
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

	.notice,
	.warning {
		padding: 0.75rem;
		border-radius: 0.45rem;
		background: var(--color-soft-primary);
		overflow-wrap: anywhere;
	}

	.warning {
		background: var(--color-muted);
	}

	.status {
		font-weight: 700;
	}

	.upload-form,
	.upload-form label,
	.filters label,
	.edit-form,
	.edit-form label {
		display: grid;
		gap: 0.5rem;
	}

	.upload-form,
	.media-card {
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.65rem;
		background: white;
	}

	label span {
		font-weight: 700;
	}

	.upload-form input:not([type='file']),
	.upload-form textarea,
	.upload-form select,
	.filters input,
	.filters select,
	.edit-form input,
	.edit-form textarea {
		width: 100%;
		min-height: 3rem;
		padding: 0.6rem;
		border: 1px solid var(--color-border);
		border-radius: 0.45rem;
		font: inherit;
	}

	.upload-form input[type='file'] {
		max-width: 100%;
		min-height: 3rem;
		font: inherit;
	}

	.public-consent {
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
	}

	.public-consent input {
		width: 1.2rem;
		height: 1.2rem;
		margin-top: 0.15rem;
	}

	textarea {
		min-height: 5rem;
		resize: vertical;
	}

	.filters {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
		gap: 0.75rem;
	}

	.media-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.media-card {
		display: grid;
		min-width: 0;
		gap: 0.75rem;
	}

	.media-card > img {
		width: 100%;
		max-height: 17rem;
		aspect-ratio: 4 / 3;
		border-radius: 0.45rem;
		object-fit: contain;
		background: var(--color-background);
	}

	.media-info {
		display: grid;
		min-width: 0;
		gap: 0.75rem;
	}

	.metadata {
		display: grid;
		gap: 0.25rem;
		font-size: 0.95rem;
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	button {
		min-height: 3rem;
		padding: 0.55rem 0.8rem;
		border: 1px solid var(--color-border);
		border-radius: 0.45rem;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.primary-button {
		border-color: var(--color-primary);
		background: var(--color-primary);
		color: white;
	}

	.secondary-button {
		background: white;
		color: var(--color-primary);
	}

	.danger-button {
		background: white;
		color: var(--color-text);
	}

	button:disabled {
		cursor: not-allowed;
		opacity: 0.65;
	}

	button:focus-visible,
	input:focus-visible,
	select:focus-visible,
	textarea:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
	}
</style>

<script lang="ts">
	import { id } from '#lib/i18n/id.js';
	import { processImage } from '#lib/media/image-processor.js';
	import type { PickerMedia } from '#lib/server/media.js';

	let {
		media,
		name,
		label,
		value = $bindable(''),
		help = '',
		allowUpload = true
	}: {
		media: PickerMedia[];
		name: string;
		label: string;
		value?: string;
		help?: string;
		allowUpload?: boolean;
	} = $props();

	const c = id.admin.media;
	let dialog: HTMLDialogElement;
	let uploadForm = $state<HTMLFormElement>();
	let addedMedia = $state<PickerMedia[]>([]);
	let search = $state('');
	let status = $state('');
	let busy = $state(false);
	let available = $derived([
		...addedMedia,
		...media.filter((item) => !addedMedia.some((added) => added.id === item.id))
	]);
	let selected = $derived(available.find((item) => item.id === value));
	let filtered = $derived(
		available.filter((item) =>
			`${item.alt_text} ${item.caption}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())
		)
	);

	function openPicker() {
		status = '';
		dialog.showModal();
	}

	function choose(item: PickerMedia) {
		value = item.id;
		dialog.close();
	}

	async function upload(event: SubmitEvent) {
		event.preventDefault();
		if (!uploadForm) return;
		status = '';
		busy = true;
		try {
			const formData = new FormData(uploadForm);
			const source = formData.get('file');
			if (!(source instanceof File)) throw new Error(c.invalidType);
			const processed = await processImage(source);
			formData.set('file', processed.file);
			formData.set('width', String(processed.width));
			formData.set('height', String(processed.height));
			formData.set('bucket', 'public-images');
			const response = await fetch('/admin/media/upload', { method: 'POST', body: formData });
			const payload: unknown = await response.json();
			if (!response.ok || !isUploadResponse(payload)) {
				throw new Error(isErrorResponse(payload) ? payload.message : c.uploadFailed);
			}
			addedMedia = [payload.media, ...addedMedia.filter((item) => item.id !== payload.media.id)];
			value = payload.media.id;
			status = c.uploaded;
			uploadForm.reset();
		} catch (cause) {
			status = cause instanceof Error ? cause.message : c.uploadFailed;
		} finally {
			busy = false;
		}
	}

	function isUploadResponse(value: unknown): value is { media: PickerMedia } {
		if (typeof value !== 'object' || value === null || !('media' in value)) return false;
		const item = value.media;
		return (
			typeof item === 'object' &&
			item !== null &&
			'id' in item &&
			typeof item.id === 'string' &&
			'url' in item &&
			typeof item.url === 'string' &&
			'alt_text' in item &&
			typeof item.alt_text === 'string' &&
			'caption' in item &&
			typeof item.caption === 'string' &&
			'storage_bucket' in item &&
			(item.storage_bucket === 'public-images' || item.storage_bucket === 'site-media-public')
		);
	}

	function isErrorResponse(value: unknown): value is { message: string } {
		return (
			typeof value === 'object' &&
			value !== null &&
			'message' in value &&
			typeof value.message === 'string'
		);
	}
</script>

<div class="picker-field">
	<span class="field-label">{label}</span>
	{#if help}<p class="field-help">{help}</p>{/if}
	{#if selected}
		<div class="selected-media">
			<img src={selected.url} alt={selected.alt_text} />
			<p>{selected.alt_text}</p>
		</div>
	{/if}
	<input type="hidden" {name} {value} />
	<button class="secondary-button" type="button" onclick={openPicker}>
		{selected ? c.changeImage : c.selectImage}
	</button>

	<dialog bind:this={dialog} aria-label={label} onclose={() => (search = '')}>
		<div class="dialog-content">
			<div class="dialog-heading">
				<h2>{label}</h2>
				<button class="secondary-button" type="button" onclick={() => dialog.close()}>
					{id.admin.content.cancel}
				</button>
			</div>
			<label class="search-field">
				<span>{c.search}</span>
				<input bind:value={search} type="search" />
			</label>
			{#if filtered.length}
				<ul class="media-grid">
					{#each filtered as item (item.id)}
						<li>
							<button type="button" class="media-choice" onclick={() => choose(item)}>
								<img src={item.url} alt="" loading="lazy" />
								<span>{item.alt_text}</span>
								{#if item.caption}<span>{item.caption}</span>{/if}
							</button>
						</li>
					{/each}
				</ul>
			{:else}
				<p>{c.empty}</p>
			{/if}

			{#if allowUpload}
				<form bind:this={uploadForm} class="upload-form" onsubmit={upload}>
					<h3>{c.upload}</h3>
					<p class="field-help">{c.description}</p>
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
					<label class="public-consent">
						<input name="public_acknowledged" type="checkbox" required disabled={busy} />
						<span>{c.publicConfirm}</span>
					</label>
					<button class="primary-button" type="submit" disabled={busy}>
						{busy ? c.uploading : c.upload}
					</button>
				</form>
			{/if}
			<p role="status" aria-live="polite">{status}</p>
		</div>
	</dialog>
</div>

<style>
	.picker-field,
	.dialog-content,
	.upload-form,
	.upload-form label,
	.search-field {
		display: grid;
		gap: 0.65rem;
	}

	.field-label,
	label span {
		font-weight: 700;
	}

	.field-help {
		margin: 0;
		color: var(--color-muted-text);
	}

	.selected-media {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.selected-media img {
		width: 5rem;
		height: 5rem;
		border-radius: 0.5rem;
		object-fit: cover;
	}

	.selected-media p {
		overflow-wrap: anywhere;
	}

	dialog {
		width: min(44rem, calc(100% - 1rem));
		max-height: min(90svh, 52rem);
		padding: 0;
		border: 1px solid var(--color-border);
		border-radius: 0.75rem;
		color: var(--color-text);
	}

	dialog::backdrop {
		background: rgb(20 40 61 / 55%);
	}

	.dialog-content {
		padding: 1rem;
	}

	.dialog-heading {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.dialog-heading h2 {
		margin: 0;
	}

	.search-field input,
	.upload-form input:not([type='file']),
	.upload-form textarea {
		width: 100%;
		min-height: 3rem;
		padding: 0.65rem;
		border: 1px solid var(--color-border);
		border-radius: 0.45rem;
		font: inherit;
	}

	.media-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 9rem), 1fr));
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.media-choice {
		display: grid;
		width: 100%;
		min-height: 3rem;
		gap: 0.35rem;
		padding: 0.5rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
		color: inherit;
		font: inherit;
		text-align: left;
		overflow-wrap: anywhere;
		cursor: pointer;
	}

	.media-choice img {
		width: 100%;
		aspect-ratio: 1;
		border-radius: 0.35rem;
		object-fit: cover;
	}

	.media-choice span {
		font-size: 0.9rem;
	}

	.upload-form {
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}

	.upload-form h3,
	.upload-form p {
		margin: 0;
	}

	.upload-form input[type='file'] {
		max-width: 100%;
		min-height: 3rem;
		font: inherit;
	}

	.upload-form textarea {
		min-height: 5rem;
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

	:global(.secondary-button),
	:global(.primary-button) {
		display: inline-flex;
		min-height: 3rem;
		align-items: center;
		justify-content: center;
		padding: 0.55rem 0.8rem;
		border: 1px solid var(--color-border);
		border-radius: 0.45rem;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	:global(.secondary-button) {
		background: white;
		color: var(--color-primary);
	}

	:global(.primary-button) {
		border-color: var(--color-primary);
		background: var(--color-primary);
		color: white;
	}

	:global(button:focus-visible) {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
	}
</style>

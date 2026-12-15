<script lang="ts">
	import { resolve } from '$app/paths';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const c = id.admin.ownerPanel.donations;
	const content = id.admin.content;
</script>

<svelte:head>
	<title>{c.title} | {id.brand}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="owner-page" aria-labelledby="donations-title">
	<p class="eyebrow">{id.admin.ownerOnly}</p>
	<h1 id="donations-title">{c.title}</h1>
	<p class="intro">{c.description}</p>
	{#if data.message}<p class="notice" role="status">{data.message}</p>{/if}
	{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}

	<nav class="view-filter" aria-label={content.status}>
		<a
			href={resolve('/admin/donations')}
			aria-current={data.view === 'active' ? 'page' : undefined}
		>
			{c.active}
		</a>
		<a
			href={resolve('/admin/donations?view=trash')}
			aria-current={data.view === 'trash' ? 'page' : undefined}
		>
			{c.trashView}
		</a>
	</nav>

	{#if data.view === 'active'}
		<details class="form-panel">
			<summary>{c.create}</summary>
			<form method="POST" action="?/save" class="owner-form">
				<label>
					<span>{c.label}</span>
					<input name="label" maxlength="160" required />
				</label>
				<label>
					<span>{content.type}</span>
					<select name="method_type">
						<option value="bank_transfer">{c.bank}</option>
						<option value="qris">{c.qris}</option>
					</select>
				</label>
				<label>
					<span>{c.bankName}</span>
					<input name="bank_name" maxlength="120" />
				</label>
				<label>
					<span>{c.accountName}</span>
					<input name="account_name" maxlength="160" />
				</label>
				<label>
					<span>{c.accountNumber}</span>
					<input name="account_number" maxlength="40" inputmode="numeric" />
				</label>
				<label>
					<span>{c.qrSelect}</span>
					<select name="qr_media_id">
						<option value="">{c.qrPlaceholder}</option>
						{#each data.qrMedia as image (image.id)}
							<option value={image.id}>{image.alt_text}</option>
						{/each}
					</select>
					<a class="upload-link" href={resolve('/admin/media?bucket=private-donations')}>
						{c.qrUploadLink}
					</a>
				</label>
				<label>
					<span>{c.instructions}</span>
					<textarea name="instructions" maxlength="1000"></textarea>
				</label>
				<label>
					<span>{c.sortOrder}</span>
					<input name="sort_order" type="number" min="0" max="10000" step="1" value="0" required />
				</label>
				<label class="checkbox-field">
					<input name="is_published" type="checkbox" />
					<span>{c.published}</span>
				</label>
				<label class="checkbox-field confirmation">
					<input name="confirm_account_change" type="checkbox" required />
					<span>{c.confirmAccountChange}</span>
				</label>
				<button class="primary-button" type="submit">{c.save}</button>
			</form>
		</details>
	{/if}

	{#if data.methods.length}
		<ul class="method-list">
			{#each data.methods as method (method.id)}
				{@const qr = data.qrMedia.find((asset) => asset.id === method.qr_media_id)}
				<li class="method-card">
					{#if qr}
						<img class="qris-preview" src={qr.url} alt={qr.alt_text} loading="lazy" />
					{/if}
					<div class="method-info">
						<h2>{method.label}</h2>
						<p class="meta">
							{method.method_type === 'qris' ? c.qris : c.bank}
							<span>{method.is_published ? content.published : content.draft}</span>
						</p>
						{#if method.bank_name}<p>{method.bank_name}</p>{/if}
						{#if method.account_name}<p>{method.account_name}</p>{/if}
						{#if method.account_number}<p>{method.account_number}</p>{/if}
						{#if method.instructions}<p>{method.instructions}</p>{/if}
						<details class="edit-panel">
							<summary>{c.edit}</summary>
							<form method="POST" action="?/save" class="owner-form">
								<input type="hidden" name="id" value={method.id} />
								<label>
									<span>{c.label}</span>
									<input name="label" maxlength="160" required value={method.label} />
								</label>
								<label>
									<span>{content.type}</span>
									<select name="method_type" value={method.method_type}>
										<option value="bank_transfer">{c.bank}</option>
										<option value="qris">{c.qris}</option>
									</select>
								</label>
								<label>
									<span>{c.bankName}</span>
									<input name="bank_name" maxlength="120" value={method.bank_name ?? ''} />
								</label>
								<label>
									<span>{c.accountName}</span>
									<input name="account_name" maxlength="160" value={method.account_name ?? ''} />
								</label>
								<label>
									<span>{c.accountNumber}</span>
									<input
										name="account_number"
										maxlength="40"
										inputmode="numeric"
										value={method.account_number ?? ''}
									/>
								</label>
								<label>
									<span>{c.qrSelect}</span>
									<select name="qr_media_id" value={method.qr_media_id ?? ''}>
										<option value="">{c.qrPlaceholder}</option>
										{#each data.qrMedia as image (image.id)}
											<option value={image.id}>{image.alt_text}</option>
										{/each}
									</select>
									<a class="upload-link" href={resolve('/admin/media?bucket=private-donations')}>
										{c.qrUploadLink}
									</a>
								</label>
								<label>
									<span>{c.instructions}</span>
									<textarea name="instructions" maxlength="1000"
										>{method.instructions ?? ''}</textarea
									>
								</label>
								<label>
									<span>{c.sortOrder}</span>
									<input
										name="sort_order"
										type="number"
										min="0"
										max="10000"
										step="1"
										value={method.sort_order}
										required
									/>
								</label>
								<label class="checkbox-field">
									<input name="is_published" type="checkbox" checked={method.is_published} />
									<span>{c.published}</span>
								</label>
								<label class="checkbox-field confirmation">
									<input name="confirm_account_change" type="checkbox" required />
									<span>{c.confirmAccountChange}</span>
								</label>
								<button class="primary-button" type="submit">{c.save}</button>
							</form>
						</details>
						{#if data.view === 'trash'}
							<form method="POST" action="?/restore" class="action-form">
								<input type="hidden" name="id" value={method.id} />
								<button class="secondary-button" type="submit">{c.restore}</button>
							</form>
						{:else}
							<form method="POST" action="?/trash" class="action-form">
								<input type="hidden" name="id" value={method.id} />
								<label class="checkbox-field confirmation">
									<input name="confirm_trash" type="checkbox" required />
									<span>{c.confirmTrashCheck}</span>
								</label>
								<button class="danger-button" type="submit">{c.trash}</button>
							</form>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<p>{data.view === 'trash' ? c.trashEmpty : c.empty}</p>
	{/if}
</section>

<style>
	.owner-page {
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

	.intro,
	.notice,
	.method-card {
		overflow-wrap: anywhere;
	}

	.notice,
	.method-card,
	.form-panel {
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.85rem;
		background: white;
	}

	.view-filter,
	.method-list,
	.action-form {
		display: grid;
		gap: 0.75rem;
	}

	.view-filter {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.view-filter a,
	summary {
		min-height: 3rem;
		align-content: center;
		padding: 0.65rem 0.8rem;
		border-radius: 0.5rem;
		background: var(--color-soft-primary);
		color: var(--color-primary);
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}

	.view-filter a[aria-current='page'] {
		outline: 2px solid var(--color-primary);
	}

	.method-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.method-card {
		display: grid;
		grid-template-columns: minmax(0, 12rem) minmax(0, 1fr);
		gap: 1rem;
	}

	.qris-preview {
		width: 100%;
		max-height: 16rem;
		object-fit: contain;
		border-radius: 0.5rem;
	}

	.method-info,
	.owner-form {
		display: grid;
		min-width: 0;
		gap: 0.8rem;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		color: var(--color-muted-text);
		font-size: 0.95rem;
	}

	.edit-panel {
		margin-top: 0.5rem;
	}

	.owner-form {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		padding-top: 0.75rem;
	}

	label {
		display: grid;
		min-width: 0;
		gap: 0.35rem;
		font-weight: 600;
	}

	input,
	select,
	textarea {
		width: 100%;
		min-height: 3rem;
		padding: 0.6rem 0.7rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
		color: var(--color-text);
		font: inherit;
	}

	textarea {
		min-height: 6rem;
		resize: vertical;
	}

	.checkbox-field {
		display: flex;
		align-items: flex-start;
		gap: 0.65rem;
		font-weight: 500;
	}

	.checkbox-field input {
		width: 1.5rem;
		min-width: 1.5rem;
		min-height: 1.5rem;
		margin-top: 0.15rem;
	}

	.confirmation,
	.owner-form button {
		grid-column: 1 / -1;
	}

	.upload-link {
		min-height: 3rem;
		align-content: center;
	}

	.action-form {
		margin-top: 0.75rem;
	}

	.primary-button,
	.secondary-button,
	.danger-button {
		min-height: 3rem;
		padding: 0.55rem 0.85rem;
		border: 1px solid var(--color-primary);
		border-radius: 0.5rem;
		background: var(--color-primary);
		color: white;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.secondary-button {
		background: white;
		color: var(--color-primary);
	}

	.danger-button {
		border-color: var(--color-danger, #8b1e2d);
		background: var(--color-danger, #8b1e2d);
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

	@media (max-width: 40rem) {
		.method-card {
			grid-template-columns: minmax(0, 1fr);
		}

		.qris-preview {
			max-width: 16rem;
		}

		.owner-form {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>

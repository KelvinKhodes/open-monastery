<script lang="ts">
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const c = id.admin.ownerPanel.settings;
	let socialRows = $state<Array<{ label: string; url: string }>>([]);

	$effect(() => {
		socialRows = data.socialLinks.map((link) => ({ ...link }));
		if (data.socialLinks.length === 0) socialRows = [{ label: '', url: '' }];
	});

	function addSocialLink() {
		if (socialRows.length < 20) socialRows.push({ label: '', url: '' });
	}

	function removeSocialLink(index: number) {
		socialRows.splice(index, 1);
	}
</script>

<svelte:head>
	<title>{c.title} | {id.brand}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="settings-page" aria-labelledby="settings-title">
	<p class="eyebrow">{id.admin.ownerOnly}</p>
	<h1 id="settings-title">{c.title}</h1>
	<p class="intro">{c.description}</p>
	{#if data.message}<p class="notice" role="status">{data.message}</p>{/if}
	{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}

	<form method="POST" action="?/save" class="settings-form">
		<label>
			<span>{c.siteName}</span>
			<input name="site_name" maxlength="200" required value={data.settings.site_name} />
		</label>
		<label>
			<span>{c.tagline}</span>
			<input name="tagline" maxlength="500" value={data.settings.tagline} />
		</label>
		<label class="wide-field">
			<span>{c.address}</span>
			<textarea name="address" maxlength="5000">{data.settings.address}</textarea>
		</label>
		<label>
			<span>{c.phone}</span>
			<input name="phone" type="tel" maxlength="40" value={data.settings.phone ?? ''} />
		</label>
		<label>
			<span>{c.whatsapp}</span>
			<input
				name="contact_whatsapp"
				type="tel"
				maxlength="40"
				value={data.settings.contact_whatsapp ?? ''}
			/>
		</label>
		<label>
			<span>{c.email}</span>
			<input
				name="contact_email"
				type="email"
				maxlength="254"
				value={data.settings.contact_email ?? ''}
			/>
		</label>
		<label>
			<span>{c.mapLink}</span>
			<input
				name="public_map_url"
				type="url"
				maxlength="1000"
				value={data.settings.public_map_url ?? ''}
			/>
		</label>
		<label class="wide-field">
			<span>{c.mapEmbed}</span>
			<input
				name="map_embed_url"
				type="url"
				maxlength="2000"
				value={data.settings.map_embed_url ?? ''}
			/>
			<span class="help">{c.mapEmbedHelp}</span>
		</label>

		<fieldset class="wide-field">
			<legend>{c.socialLinks}</legend>
			<input type="hidden" name="social_count" value={socialRows.length} />
			<div class="social-grid">
				{#each socialRows as link, index (index)}
					<div class="social-row">
						<label>
							<span>{c.socialLabel} {index + 1}</span>
							<input name={`social_label_${index}`} maxlength="60" bind:value={link.label} />
						</label>
						<label>
							<span>{c.socialUrl}</span>
							<input
								name={`social_url_${index}`}
								type="url"
								maxlength="500"
								bind:value={link.url}
							/>
						</label>
						<button class="secondary-button" type="button" onclick={() => removeSocialLink(index)}>
							{c.removeSocialLink}
						</button>
					</div>
				{/each}
			</div>
			<button
				class="secondary-button add-link"
				type="button"
				disabled={socialRows.length >= 20}
				onclick={addSocialLink}
			>
				{c.addSocialLink}
			</button>
		</fieldset>

		<label>
			<span>{c.theme}</span>
			<select name="theme_preset" value={data.settings.theme_preset}>
				<option value="manggala">{c.themes.manggala}</option>
				<option value="teratai">{c.themes.teratai}</option>
				<option value="bodhi">{c.themes.bodhi}</option>
				<option value="senja">{c.themes.senja}</option>
			</select>
		</label>
		<label>
			<span>{c.timezone}</span>
			<input name="timezone" maxlength="64" required value={data.settings.timezone} />
			<span class="help">{c.timezoneHelp}</span>
		</label>
		<label>
			<span>{c.seoTitle}</span>
			<input name="seo_title" maxlength="200" required value={data.settings.seo_title} />
		</label>
		<label>
			<span>{c.seoDescription}</span>
			<textarea name="seo_description" maxlength="1000" required
				>{data.settings.seo_description}</textarea
			>
		</label>
		<button class="primary-button wide-field" type="submit">{c.save}</button>
	</form>
</section>

<style>
	.settings-page {
		display: grid;
		gap: 1rem;
		max-width: 68rem;
	}

	h1,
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
	.settings-form {
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.85rem;
		background: white;
	}

	.settings-form,
	.social-grid,
	.social-row {
		display: grid;
		min-width: 0;
		gap: 1rem;
	}

	.settings-form {
		grid-template-columns: repeat(2, minmax(0, 1fr));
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

	.help {
		color: var(--color-muted-text);
		font-size: 0.95rem;
		font-weight: 400;
	}

	fieldset {
		min-width: 0;
		margin: 0;
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.6rem;
	}

	legend {
		padding-inline: 0.35rem;
		font-weight: 700;
	}

	.social-grid {
		padding-top: 0.4rem;
	}

	.social-row {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.social-row button {
		grid-column: 1 / -1;
		justify-self: start;
	}

	.add-link {
		margin-top: 0.75rem;
	}

	.wide-field {
		grid-column: 1 / -1;
	}

	.primary-button {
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
		min-height: 3rem;
		padding: 0.55rem 0.85rem;
		border: 1px solid var(--color-primary);
		border-radius: 0.5rem;
		background: white;
		color: var(--color-primary);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	button:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	button:focus-visible,
	input:focus-visible,
	select:focus-visible,
	textarea:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
	}

	@media (max-width: 40rem) {
		.settings-form,
		.social-row {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>

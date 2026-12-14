<script lang="ts">
	import { page } from '$app/state';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let copyStatus = $state('');

	async function copyAccountNumber(value: string) {
		try {
			await navigator.clipboard.writeText(value);
			copyStatus = id.public.copied;
		} catch {
			copyStatus = id.public.copyFailed;
		}
	}
</script>

<svelte:head>
	<title>{id.public.donation} | {data.settings.site_name}</title>
	<meta name="description" content={id.public.donationDescription} />
	<link rel="canonical" href={`${page.url.origin}/donasi`} />
</svelte:head>

<section class="page-section">
	<div class="page-width">
		<h1>{id.public.donation}</h1>
		<p>{id.public.donationDescription}</p>
		<p class="text-muted">{id.public.donationNotice}</p>
		{#if data.methods.length > 0}
			<div class="content-grid">
				{#each data.methods as method (method.id)}
					<article class="content-card">
						<h2>{method.method_type === 'qris' ? id.public.qris : id.public.bankTransfer}</h2>
						<h3>{method.label}</h3>
						{#if method.method_type === 'bank_transfer'}
							{#if method.bank_name}<p>{method.bank_name}</p>{/if}
							{#if method.account_name}<p>{method.account_name}</p>{/if}
							{#if method.account_number}
								<p class="donation-number">{method.account_number}</p>
								<button
									class="secondary-button"
									type="button"
									onclick={() => copyAccountNumber(method.account_number ?? '')}
								>
									{id.public.copy}
								</button>
							{/if}
						{:else if method.qr_media_id && data.media[method.qr_media_id]}
							<img
								class="qris-image"
								src={data.media[method.qr_media_id].url}
								alt={data.media[method.qr_media_id].alt_text}
								loading="lazy"
							/>
						{/if}
						{#if method.instructions}<p>{method.instructions}</p>{/if}
					</article>
				{/each}
			</div>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}
		<p class="status-message" role="status">{copyStatus}</p>
	</div>
</section>

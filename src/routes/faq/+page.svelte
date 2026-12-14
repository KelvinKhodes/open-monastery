<script lang="ts">
	import { page } from '$app/state';
	import { id } from '#lib/i18n/id.js';
	import SafeRichText from '#lib/components/SafeRichText.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{id.public.faq} | {data.settings.site_name}</title>
	<meta name="description" content={`${id.public.faq} ${data.settings.site_name}.`} />
	<link rel="canonical" href={`${page.url.origin}/faq`} />
</svelte:head>

<section class="page-section">
	<div class="page-width">
		<h1>{id.public.faq}</h1>
		{#if data.faqs.length > 0}
			<div class="faq-list">
				{#each data.faqs as faq (faq.id)}
					<details>
						<summary>{faq.question}</summary>
						<SafeRichText document={faq.answer} />
					</details>
				{/each}
			</div>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}
	</div>
</section>

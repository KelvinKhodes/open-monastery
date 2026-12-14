<script lang="ts">
	import { page } from '$app/state';
	import QuoteCard from '#lib/components/QuoteCard.svelte';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{id.public.todaysDhamma} | {data.settings.site_name}</title>
	<meta name="description" content={`${id.public.todaysDhamma} ${data.settings.site_name}.`} />
	<link rel="canonical" href={`${page.url.origin}/dhamma`} />
</svelte:head>

<section class="page-section">
	<div class="page-width">
		<h1>{id.public.todaysDhamma}</h1>
	</div>
</section>
<QuoteCard quote={data.quote} />

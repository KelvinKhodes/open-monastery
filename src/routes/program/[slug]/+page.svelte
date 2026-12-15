<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { id } from '#lib/i18n/id.js';
	import SafeRichText from '#lib/components/SafeRichText.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const cover = $derived(
		data.program.cover_media_id ? data.media[data.program.cover_media_id] : undefined
	);
</script>

<svelte:head>
	<title>{data.program.seo_title || data.program.title} | {data.settings.site_name}</title>
	<meta name="description" content={data.program.seo_description || data.program.summary} />
	<link rel="canonical" href={`${page.url.origin}/program/${data.program.slug}`} />
	<meta property="og:title" content={data.program.seo_title || data.program.title} />
	<meta property="og:description" content={data.program.seo_description || data.program.summary} />
	<meta property="og:type" content="article" />
</svelte:head>

<article class="page-section">
	<div class="page-width article-body">
		<a href={resolve('/program')}>{id.public.back}</a>
		<h1>{data.program.title}</h1>
		<p class="article-lead">{data.program.summary}</p>
		{#if cover}<img class="media-image detail-cover" src={cover.url} alt={cover.alt_text} />{/if}
		{#if data.program.schedule_label}<p><strong>{data.program.schedule_label}</strong></p>{/if}
		{#if data.program.location}<p>{data.program.location}</p>{/if}
		<SafeRichText document={data.program.body} />
	</div>
</article>

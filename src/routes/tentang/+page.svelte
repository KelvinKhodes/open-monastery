<script lang="ts">
	import { page } from '$app/state';
	import { id } from '#lib/i18n/id.js';
	import SafeRichText from '#lib/components/SafeRichText.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const hero = $derived(
		data.about?.hero_media_id ? data.media[data.about.hero_media_id] : undefined
	);
</script>

<svelte:head>
	<title>{data.about?.title ?? id.public.about} | {data.settings.site_name}</title>
	<meta name="description" content={data.about?.lead || data.settings.seo_description} />
	<link rel="canonical" href={`${page.url.origin}/tentang`} />
</svelte:head>

<article class="page-section">
	<div class="page-width article-body">
		<h1>{data.about?.title ?? id.public.about}</h1>
		{#if data.about}
			<p class="article-lead">{data.about.lead}</p>
			{#if hero}<img class="media-image detail-cover" src={hero.url} alt={hero.alt_text} />{/if}
			<section>
				<h2>{id.public.aboutHistoryVision}</h2>
				<SafeRichText document={data.about.body} />
			</section>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}
		<section>
			<h2>{id.public.monasteryProfile}</h2>
			<p><strong>{data.settings.site_name}</strong></p>
			{#if data.settings.tagline}<p>{data.settings.tagline}</p>{/if}
			{#if data.settings.address}
				<p>{id.public.address}: {data.settings.address}</p>
			{/if}
			{#if data.settings.public_map_url}
				<p>
					<!-- The map URL is validated as HTTPS in the public settings schema. -->
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={data.settings.public_map_url} target="_blank" rel="noopener noreferrer">
						{id.public.map}
					</a>
				</p>
			{/if}
		</section>
	</div>
</article>

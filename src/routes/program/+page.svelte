<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{id.public.programs} | {data.settings.site_name}</title>
	<meta name="description" content={`${id.public.regularPrograms} ${data.settings.site_name}.`} />
	<link rel="canonical" href={`${page.url.origin}/program`} />
</svelte:head>

<section class="page-section">
	<div class="page-width">
		<h1>{id.public.programs}</h1>
		{#if data.programs.length > 0}
			<div class="content-grid">
				{#each data.programs as program (program.id)}
					{@const image = program.cover_media_id ? data.media[program.cover_media_id] : undefined}
					<article class="content-card">
						{#if image}<img
								class="media-image"
								src={image.url}
								alt={image.alt_text}
								loading="lazy"
							/>{/if}
						<h2>{program.title}</h2>
						<p>{program.summary}</p>
						{#if program.schedule_label}<p>{program.schedule_label}</p>{/if}
						{#if program.location}<p>{program.location}</p>{/if}
						<a href={resolve('/program/[slug]', { slug: program.slug })}>{id.public.readMore}</a>
					</article>
				{/each}
			</div>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}
	</div>
</section>

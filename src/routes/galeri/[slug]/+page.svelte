<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import GalleryViewer from '#lib/components/GalleryViewer.svelte';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.album.title} | {data.settings.site_name}</title>
	<meta
		name="description"
		content={data.album.description || `${id.public.album} ${data.album.title}.`}
	/>
	<link rel="canonical" href={`${page.url.origin}/galeri/${data.album.slug}`} />
	<meta property="og:title" content={data.album.title} />
	<meta property="og:description" content={data.album.description || id.public.album} />
	<meta property="og:type" content="website" />
</svelte:head>

<section class="page-section">
	<div class="page-width">
		<a href={resolve('/galeri')}>{id.public.back}</a>
		<h1>{data.album.title}</h1>
		{#if data.album.description}<p>{data.album.description}</p>{/if}
		<GalleryViewer items={data.items} media={data.media} />
	</div>
</section>

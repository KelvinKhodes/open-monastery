<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{id.public.gallery} | {data.settings.site_name}</title>
	<meta name="description" content={`${id.public.photoAlbums} ${data.settings.site_name}.`} />
	<link rel="canonical" href={`${page.url.origin}/galeri`} />
</svelte:head>

<section class="page-section">
	<div class="page-width">
		<h1>{id.public.gallery}</h1>
		{#if data.albums.length > 0}
			<div class="content-grid">
				{#each data.albums as album (album.id)}
					{@const preview = data.previewByAlbum[album.id]}
					{@const image = album.cover_media_id
						? data.media[album.cover_media_id]
						: preview
							? data.media[preview.media_id]
							: undefined}
					<article class="content-card">
						{#if image}<img
								class="media-image"
								src={image.url}
								alt={image.alt_text}
								loading="lazy"
							/>{/if}
						<h2>{album.title}</h2>
						{#if album.description}<p>{album.description}</p>{/if}
						<a href={resolve('/galeri/[slug]', { slug: album.slug })}>{id.public.readMore}</a>
					</article>
				{/each}
			</div>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}
	</div>
</section>

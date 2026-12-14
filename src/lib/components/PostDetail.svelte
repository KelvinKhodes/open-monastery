<script lang="ts">
	import { resolve } from '$app/paths';
	import { id } from '#lib/i18n/id.js';
	import SafeRichText from '#lib/components/SafeRichText.svelte';
	import type { PublicPost } from '#lib/server/public-data.js';

	let { post, timezone }: { post: PublicPost; timezone: string } = $props();

	const publishedDate = $derived(
		post.published_at
			? new Intl.DateTimeFormat('id-ID', {
					dateStyle: 'long',
					timeZone: timezone
				}).format(new Date(post.published_at))
			: null
	);
</script>

<article class="page-section">
	<div class="page-width article-body">
		<a href={resolve(post.type === 'news' ? '/berita' : '/artikel')}>{id.public.back}</a>
		<h1>{post.title}</h1>
		<p class="text-muted">
			{#if publishedDate}{id.public.published}: {publishedDate}{/if}
			{#if post.author_display_name}
				· {post.author_display_name}{/if}
		</p>
		<p class="article-lead">{post.excerpt}</p>
		<SafeRichText document={post.body} />
	</div>
</article>

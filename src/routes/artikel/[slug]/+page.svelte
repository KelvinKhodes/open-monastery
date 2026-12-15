<script lang="ts">
	import { page } from '$app/state';
	import PostDetail from '#lib/components/PostDetail.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.post.seo_title || data.post.title} | {data.settings.site_name}</title>
	<meta name="description" content={data.post.seo_description || data.post.excerpt} />
	<link rel="canonical" href={`${page.url.origin}/artikel/${data.post.slug}`} />
	<meta property="og:title" content={data.post.seo_title || data.post.title} />
	<meta property="og:description" content={data.post.seo_description || data.post.excerpt} />
	<meta property="og:type" content="article" />
</svelte:head>

<PostDetail post={data.post} timezone={data.settings.timezone} />

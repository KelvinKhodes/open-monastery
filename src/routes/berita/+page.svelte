<script lang="ts">
	import { page } from '$app/state';
	import PostList from '#lib/components/PostList.svelte';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{id.public.news} | {data.settings.site_name}</title>
	<meta name="description" content={`${id.public.latestNews} ${data.settings.site_name}.`} />
	<link rel="canonical" href={`${page.url.origin}/berita`} />
</svelte:head>

<PostList
	posts={data.posts}
	path="/berita"
	heading={id.public.news}
	pageNumber={data.pageNumber}
	search={data.search}
	hasMore={data.hasMore}
	timezone={data.settings.timezone}
/>

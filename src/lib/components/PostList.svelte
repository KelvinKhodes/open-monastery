<script lang="ts">
	import { resolve } from '$app/paths';
	import { id } from '#lib/i18n/id.js';
	import type { PublicPost } from '#lib/server/public-data.js';

	let {
		posts,
		path,
		heading,
		pageNumber,
		search,
		hasMore,
		timezone
	}: {
		posts: PublicPost[];
		path: '/berita' | '/artikel';
		heading: string;
		pageNumber: number;
		search: string;
		hasMore: boolean;
		timezone: string;
	} = $props();

	function formatDate(value: string | null): string {
		return value
			? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: timezone }).format(
					new Date(value)
				)
			: '';
	}

	function pageQuery(page: number): string {
		return `page=${page}${search ? `&q=${encodeURIComponent(search)}` : ''}`;
	}
</script>

<section class="page-section">
	<div class="page-width">
		<h1>{heading}</h1>
		<form class="search-form" method="GET" action={path}>
			<label for="post-search">{id.public.searchTitle}</label>
			<div>
				<input id="post-search" type="search" name="q" value={search} maxlength="80" />
				<button class="secondary-button" type="submit">{id.public.search}</button>
			</div>
		</form>

		{#if posts.length > 0}
			<div class="content-grid">
				{#each posts as post (post.id)}
					<article class="content-card">
						<h2>{post.title}</h2>
						<p>{post.excerpt}</p>
						{#if post.published_at}
							<p class="text-muted">{formatDate(post.published_at)}</p>
						{/if}
						<a
							href={path === '/berita'
								? resolve('/berita/[slug]', { slug: post.slug })
								: resolve('/artikel/[slug]', { slug: post.slug })}
						>
							{id.public.readMore}
						</a>
					</article>
				{/each}
			</div>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}

		<nav class="pagination" aria-label={id.public.pagination}>
			{#if pageNumber > 1}
				<!-- The pathname is resolved before the encoded page and search query are appended. -->
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					class="secondary-button"
					href={`${path === '/berita' ? resolve('/berita') : resolve('/artikel')}?${pageQuery(pageNumber - 1)}`}
				>
					{id.public.newer}
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/if}
			<span>{id.public.page} {pageNumber}</span>
			{#if hasMore}
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					class="secondary-button"
					href={`${path === '/berita' ? resolve('/berita') : resolve('/artikel')}?${pageQuery(pageNumber + 1)}`}
				>
					{id.public.older}
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/if}
		</nav>
	</div>
</section>

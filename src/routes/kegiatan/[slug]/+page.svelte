<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { id } from '#lib/i18n/id.js';
	import SafeRichText from '#lib/components/SafeRichText.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const cover = $derived(
		data.event.cover_media_id ? data.media[data.event.cover_media_id] : undefined
	);

	function formatDate(value: string): string {
		return new Intl.DateTimeFormat('id-ID', {
			dateStyle: 'long',
			timeZone: data.settings.timezone
		}).format(new Date(value));
	}

	function formatTime(value: string): string {
		return new Intl.DateTimeFormat('id-ID', {
			hour: '2-digit',
			minute: '2-digit',
			timeZone: data.settings.timezone
		}).format(new Date(value));
	}
</script>

<svelte:head>
	<title>{data.event.seo_title || data.event.title} | {data.settings.site_name}</title>
	<meta name="description" content={data.event.seo_description || data.event.summary} />
	<link rel="canonical" href={`${page.url.origin}/kegiatan/${data.event.slug}`} />
	<meta property="og:title" content={data.event.seo_title || data.event.title} />
	<meta property="og:description" content={data.event.seo_description || data.event.summary} />
	<meta property="og:type" content="event" />
</svelte:head>

<article class="page-section">
	<div class="page-width article-body">
		<a href={resolve('/kegiatan')}>{id.public.back}</a>
		<h1>{data.event.title}</h1>
		<p class="article-lead">{data.event.summary}</p>
		{#if cover}
			<img class="media-image detail-cover" src={cover.url} alt={cover.alt_text} />
		{/if}
		<dl class="event-details">
			<div>
				<dt>{id.public.eventTime}</dt>
				<dd>
					<time datetime={data.event.starts_at}>
						{formatDate(data.event.starts_at)}, {formatTime(data.event.starts_at)}
					</time>
					-
					<time datetime={data.event.ends_at}>
						{formatDate(data.event.ends_at)}, {formatTime(data.event.ends_at)}
					</time>
				</dd>
			</div>
			<div>
				<dt>{id.public.eventPlace}</dt>
				<dd>
					{data.event.venue}{#if data.event.address}, {data.event.address}{/if}
				</dd>
			</div>
		</dl>
		<SafeRichText document={data.event.body} />
		{#if data.volunteerStatus === 'open' && data.event.volunteer_url}
			<p>{id.public.volunteerOpen}</p>
			<!-- The loader allows only HTTPS Google Forms URLs. -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				class="primary-button"
				href={data.event.volunteer_url}
				target="_blank"
				rel="noopener noreferrer"
			>
				{id.public.volunteerAction}
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{:else if data.volunteerStatus === 'not-open'}
			<p class="empty-state">{id.public.volunteerNotOpen}</p>
		{:else if data.volunteerStatus === 'closed'}
			<p class="empty-state">{id.public.volunteerClosed}</p>
		{/if}
	</div>
</article>

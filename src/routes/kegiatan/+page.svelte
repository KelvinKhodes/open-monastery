<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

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
	<title>{id.public.events} | {data.settings.site_name}</title>
	<meta name="description" content={`${id.public.upcomingEvents} ${data.settings.site_name}.`} />
	<link rel="canonical" href={`${page.url.origin}/kegiatan`} />
</svelte:head>

<section class="page-section">
	<div class="page-width">
		<h1>{id.public.events}</h1>
		<h2>{id.public.upcomingEvents}</h2>
		{#if data.upcoming.length > 0}
			<div class="content-grid">
				{#each data.upcoming as event (event.id)}
					<article class="content-card">
						{#if data.media[event.cover_media_id ?? '']}
							<img
								class="media-image"
								src={data.media[event.cover_media_id ?? ''].url}
								alt={data.media[event.cover_media_id ?? ''].alt_text}
								loading="lazy"
							/>
						{/if}
						<h3>{event.title}</h3>
						<p>{event.summary}</p>
						<p>
							<strong>{formatDate(event.starts_at)}, {formatTime(event.starts_at)}</strong><br />
							{id.public.eventPlace}: {event.venue}
						</p>
						{#if data.volunteerStatuses[event.id] === 'open'}
							<p>{id.public.volunteerOpen}</p>
						{:else if data.volunteerStatuses[event.id] === 'not-open'}
							<p>{id.public.volunteerNotOpen}</p>
						{:else if data.volunteerStatuses[event.id] === 'closed'}
							<p>{id.public.volunteerClosed}</p>
						{/if}
						<a href={resolve('/kegiatan/[slug]', { slug: event.slug })}>{id.public.readMore}</a>
					</article>
				{/each}
			</div>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}

		<h2 class="section-subheading">{id.public.pastEvents}</h2>
		{#if data.past.length > 0}
			<div class="content-grid">
				{#each data.past as event (event.id)}
					<article class="content-card">
						<h3>{event.title}</h3>
						<p>{event.summary}</p>
						<p>{formatDate(event.starts_at)} · {event.venue}</p>
						{#if data.volunteerStatuses[event.id] === 'closed'}
							<p>{id.public.volunteerClosed}</p>
						{/if}
						<a href={resolve('/kegiatan/[slug]', { slug: event.slug })}>{id.public.readMore}</a>
					</article>
				{/each}
			</div>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}
	</div>
</section>

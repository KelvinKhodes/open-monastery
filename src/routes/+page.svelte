<script lang="ts">
	import { resolve } from '$app/paths';
	import QuoteCard from '#lib/components/QuoteCard.svelte';
	import SafeRichText from '#lib/components/SafeRichText.svelte';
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
	<title>{data.settings.seo_title}</title>
	<meta name="description" content={data.settings.seo_description} />
	<link rel="canonical" href={`${data.origin}/`} />
</svelte:head>

<section class="hero">
	<div class="page-width">
		<h1>{id.public.heroTitle}</h1>
		<p>{data.settings.tagline || id.public.heroDescription}</p>
		<div class="hero-actions">
			<a class="primary-button" href={resolve('/kegiatan')}>{id.public.allEvents}</a>
			<a class="secondary-button" href={resolve('/jadwal')}>{id.public.schedule}</a>
		</div>
	</div>
</section>

<section class="page-section">
	<div class="page-width">
		<div class="schedule-strip">
			<div>
				<h2>{id.public.schedule}</h2>
				{#if data.schedules.length > 0}
					{#each data.schedules.slice(0, 3) as schedule (schedule.id)}
						<p>
							<strong>{id.public.dayNames[schedule.day_of_week - 1]}:</strong>
							{schedule.category}, {schedule.label}, {schedule.start_time.slice(0, 5)} -
							{schedule.end_time.slice(0, 5)}
						</p>
					{/each}
				{:else}
					<p class="text-muted">{id.public.empty}</p>
				{/if}
				<a href={resolve('/jadwal')}>{id.public.viewAll}</a>
			</div>
			<div>
				<h2>{id.public.address}</h2>
				{#if data.settings.address}
					<p>{data.settings.address}</p>
					{#if data.settings.public_map_url}
						<!-- The map URL is validated as HTTPS in the public settings schema. -->
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
						<a href={data.settings.public_map_url} target="_blank" rel="noopener noreferrer">
							{id.public.map}
						</a>
					{/if}
				{:else}
					<p class="text-muted">{id.public.empty}</p>
				{/if}
			</div>
		</div>
	</div>
</section>

<section class="page-section">
	<div class="page-width">
		<div class="section-heading">
			<h2>{id.public.upcomingEvents}</h2>
			<a href={resolve('/kegiatan')}>{id.public.viewAll}</a>
		</div>
		{#if data.events.length > 0}
			<div class="content-grid">
				{#each data.events as event (event.id)}
					{@const eventMedia = event.cover_media_id ? data.media[event.cover_media_id] : undefined}
					<article class="content-card">
						{#if eventMedia}
							<img
								class="media-image"
								src={eventMedia.url}
								alt={eventMedia.alt_text}
								loading="lazy"
							/>
						{/if}
						<h3>{event.title}</h3>
						<p>{event.summary}</p>
						<p>
							<strong>{formatDate(event.starts_at)}, {formatTime(event.starts_at)}</strong><br />
							{event.venue}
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
	</div>
</section>

<section class="page-section">
	<div class="page-width">
		<div class="section-heading">
			<h2>{id.public.regularPrograms}</h2>
			<a href={resolve('/program')}>{id.public.viewAll}</a>
		</div>
		{#if data.programs.length > 0}
			<div class="content-grid">
				{#each data.programs as program (program.id)}
					{@const programMedia = program.cover_media_id
						? data.media[program.cover_media_id]
						: undefined}
					<article class="content-card">
						{#if programMedia}
							<img
								class="media-image"
								src={programMedia.url}
								alt={programMedia.alt_text}
								loading="lazy"
							/>
						{/if}
						<h3>{program.title}</h3>
						<p>{program.summary}</p>
						{#if program.schedule_label}<p>{program.schedule_label}</p>{/if}
						<a href={resolve('/program/[slug]', { slug: program.slug })}>{id.public.readMore}</a>
					</article>
				{/each}
			</div>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}
	</div>
</section>

<QuoteCard quote={data.quote} />

<section class="page-section">
	<div class="page-width">
		<div class="section-heading">
			<h2>{id.public.aboutSection}</h2>
			<a href={resolve('/tentang')}>{id.public.readMore}</a>
		</div>
		{#if data.about}
			<p>{data.about.lead}</p>
			<SafeRichText document={data.about.body} />
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}
	</div>
</section>

<section class="page-section">
	<div class="page-width">
		<div class="section-heading">
			<h2>{id.public.latestNews}</h2>
			<a href={resolve('/berita')}>{id.public.allNews}</a>
		</div>
		{#if data.news.length > 0}
			<div class="content-grid">
				{#each data.news as post (post.id)}
					<article class="content-card">
						<h3>{post.title}</h3>
						<p>{post.excerpt}</p>
						{#if post.published_at}
							<p class="text-muted">{formatDate(post.published_at)}</p>
						{/if}
						<a href={resolve('/berita/[slug]', { slug: post.slug })}>{id.public.readMore}</a>
					</article>
				{/each}
			</div>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}
	</div>
</section>

<section class="page-section">
	<div class="page-width">
		<div class="section-heading">
			<h2>{id.public.photoAlbums}</h2>
			<a href={resolve('/galeri')}>{id.public.allAlbums}</a>
		</div>
		{#if data.albums.length > 0}
			<div class="content-grid">
				{#each data.albums as album (album.id)}
					<article class="content-card">
						<h3>{album.title}</h3>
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

<section class="page-section">
	<div class="page-width">
		<div class="content-card">
			<h2>{id.public.volunteerCta}</h2>
			<p>{id.public.volunteerDescription}</p>
			{#if data.volunteerEvents.length > 0}
				<ul>
					{#each data.volunteerEvents as event (event.id)}
						<li>
							<a href={resolve('/kegiatan/[slug]', { slug: event.slug })}>{event.title}</a>
						</li>
					{/each}
				</ul>
			{/if}
			<a class="secondary-button" href={resolve('/kegiatan')}>{id.public.allEvents}</a>
		</div>
		<div class="content-card cta-card">
			<h2>{id.public.donationCta}</h2>
			<p>{id.public.donationDescription}</p>
			<a class="primary-button" href={resolve('/donasi')}>{id.public.donation}</a>
		</div>
	</div>
</section>

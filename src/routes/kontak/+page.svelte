<script lang="ts">
	import { page } from '$app/state';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{id.public.contact} | {data.settings.site_name}</title>
	<meta name="description" content={`${id.public.contact} ${data.settings.site_name}.`} />
	<link rel="canonical" href={`${page.url.origin}/kontak`} />
</svelte:head>

<section class="page-section">
	<div class="page-width">
		<h1>{id.public.contact}</h1>
		<div class="contact-grid">
			<section class="content-card">
				<h2>{id.public.address}</h2>
				<p>{data.settings.address || id.public.empty}</p>
				{#if data.settings.public_map_url}
					<!-- The map URL is validated as HTTPS in the public settings schema. -->
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={data.settings.public_map_url} target="_blank" rel="noopener noreferrer">
						{id.public.map}
					</a>
				{/if}
				{#if data.settings.map_embed_url}
					<iframe
						class="map-embed"
						src={data.settings.map_embed_url}
						title={id.public.mapEmbed}
						loading="lazy"
						referrerpolicy="no-referrer-when-downgrade"
					></iframe>
				{/if}
				{#if data.settings.phone}
					<p><a href={`tel:${data.settings.phone}`}>{id.public.phone}: {data.settings.phone}</a></p>
				{/if}
				{#if data.settings.contact_whatsapp}
					<!-- The destination is derived from a digits-only WhatsApp number. -->
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<p>
						<a
							href={`https://wa.me/${data.settings.contact_whatsapp.replace(/\D/g, '')}`}
							target="_blank"
							rel="noopener noreferrer"
						>
							{id.public.whatsapp}: {data.settings.contact_whatsapp}
						</a>
					</p>
				{/if}
				{#if data.settings.contact_email}
					<p>
						<a href={`mailto:${data.settings.contact_email}`}>
							{id.public.email}: {data.settings.contact_email}
						</a>
					</p>
				{/if}
			</section>

			<style>
				.contact-grid,
				.content-card {
					min-width: 0;
				}

				.map-embed {
					display: block;
					width: 100%;
					min-height: 16rem;
					margin-block: 1rem;
					border: 0;
					border-radius: 0.75rem;
				}
			</style>
			<section class="content-card">
				<h2>{id.public.schedule}</h2>
				{#if data.schedules.length > 0}
					<ul>
						{#each data.schedules as schedule (schedule.id)}
							<li>
								<strong>{id.public.dayNames[schedule.day_of_week - 1]}</strong>:
								{schedule.category}, {schedule.label}, {schedule.start_time.slice(0, 5)} -
								{schedule.end_time.slice(0, 5)}
							</li>
						{/each}
					</ul>
				{:else}
					<p class="text-muted">{id.public.empty}</p>
				{/if}
			</section>
		</div>
	</div>
</section>

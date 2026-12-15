<script lang="ts">
	import { page } from '$app/state';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const days = $derived(
		id.public.dayNames
			.map((name, index) => ({
				name,
				items: data.schedules.filter((schedule) => schedule.day_of_week === index + 1)
			}))
			.filter((day) => day.items.length > 0)
	);
</script>

<svelte:head>
	<title>{id.public.schedule} | {data.settings.site_name}</title>
	<meta name="description" content={`${id.public.schedule} ${data.settings.site_name}.`} />
	<link rel="canonical" href={`${page.url.origin}/jadwal`} />
</svelte:head>

<section class="page-section">
	<div class="page-width">
		<h1>{id.public.schedule}</h1>
		{#if days.length > 0}
			<div class="schedule-list">
				{#each days as day (day.name)}
					<section class="schedule-group">
						<h2>{day.name}</h2>
						{#each day.items as item (item.id)}
							<div class="schedule-row">
								<strong>{item.start_time.slice(0, 5)} - {item.end_time.slice(0, 5)}</strong>
								<div>
									<p><strong>{item.category}</strong></p>
									<strong>{item.label}</strong>
									{#if item.details}<p>{item.details}</p>{/if}
									{#if item.location}<p>{item.location}</p>{/if}
								</div>
							</div>
						{/each}
					</section>
				{/each}
			</div>
		{:else}
			<p class="empty-state">{id.public.empty}</p>
		{/if}
	</div>
</section>

<script lang="ts">
	import type { PageProps } from './$types';
	import { id } from '#lib/i18n/id.js';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{id.admin.home} | {id.brand}</title>
	<meta name="description" content={id.admin.overview} />
</svelte:head>

<section class="dashboard" aria-labelledby="dashboard-title">
	<p class="eyebrow">{id.admin.title}</p>
	<h1 id="dashboard-title">{id.admin.greeting}, {data.profile.display_name}</h1>
	<p class="intro">{id.admin.overview}</p>

	<div class="status-grid">
		<article class="status-card">
			<h2>{id.admin.secureSession}</h2>
			<p>{id.admin.secureSessionDetail}</p>
		</article>
		<article class="status-card">
			<h2>{id.admin.roleTitle}</h2>
			<p>
				{data.profile.role === 'owner' ? id.admin.role.owner : id.admin.role.editor}
			</p>
		</article>
	</div>

	<section class="workspace-card" aria-labelledby="workspace-title">
		<h2 id="workspace-title">{id.admin.nextStepsTitle}</h2>
		<p>{id.admin.nextSteps}</p>
		{#if data.profile.role === 'owner'}
			<p class="owner-note">{id.admin.ownerOnly}</p>
		{/if}
	</section>
</section>

<style>
	.dashboard {
		max-width: 58rem;
	}

	.eyebrow {
		margin: 0 0 0.5rem;
		color: var(--color-primary);
		font-size: 0.95rem;
		font-weight: 700;
	}

	h1 {
		max-width: 18ch;
		margin: 0;
		font-size: clamp(1.8rem, 6vw, 2.75rem);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.intro {
		max-width: 52ch;
		margin: 1rem 0 2rem;
		line-height: 1.65;
	}

	.status-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
	}

	.status-card,
	.workspace-card {
		padding: clamp(1rem, 3vw, 1.5rem);
		border: 1px solid var(--color-border);
		border-radius: 1rem;
		background: white;
	}

	h2 {
		margin: 0;
		font-size: 1.2rem;
		line-height: 1.4;
	}

	.status-card p,
	.workspace-card p {
		margin: 0.65rem 0 0;
		line-height: 1.6;
	}

	.workspace-card {
		margin-top: 1rem;
	}

	.owner-note {
		width: fit-content;
		padding: 0.35rem 0.65rem;
		border-radius: 999px;
		background: var(--color-muted);
		font-weight: 600;
	}

	@media (max-width: 38rem) {
		.status-grid {
			grid-template-columns: 1fr;
		}
	}
</style>

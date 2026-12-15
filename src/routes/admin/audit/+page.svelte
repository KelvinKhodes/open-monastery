<script lang="ts">
	import { resolve } from '$app/paths';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const c = id.admin.ownerPanel.audit;

	function formatTime(value: string) {
		return new Intl.DateTimeFormat('id-ID', {
			dateStyle: 'medium',
			timeStyle: 'short',
			timeZone: data.timezone
		}).format(new Date(value));
	}

	function displayName(profileId: string | null) {
		return data.staff.find((profile) => profile.id === profileId)?.display_name ?? c.unknownActor;
	}
</script>

<svelte:head>
	<title>{c.title} | {id.brand}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="audit-page" aria-labelledby="audit-title">
	<p class="eyebrow">{id.admin.ownerOnly}</p>
	<h1 id="audit-title">{c.title}</h1>
	<p class="intro">{c.description}</p>

	<form method="GET" class="filters">
		<label>
			<span>{c.table}</span>
			<select name="table" value={data.filters.table}>
				<option value="">{c.allRecords}</option>
				<option value="profiles">{c.tables.profiles}</option>
				<option value="donation_methods">{c.tables.donation_methods}</option>
				<option value="site_settings">{c.tables.site_settings}</option>
			</select>
		</label>
		<label>
			<span>{c.action}</span>
			<select name="action" value={data.filters.action}>
				<option value="">{c.allRecords}</option>
				<option value="insert">{c.actions.insert}</option>
				<option value="update">{c.actions.update}</option>
				<option value="delete">{c.actions.delete}</option>
			</select>
		</label>
		<label>
			<span>{c.actor}</span>
			<select name="actor" value={data.filters.actor}>
				<option value="">{c.allActors}</option>
				{#each data.staff as profile (profile.id)}
					<option value={profile.id}>{profile.display_name}</option>
				{/each}
			</select>
		</label>
		<label>
			<span>{c.from}</span>
			<input name="from" type="date" value={data.filters.from} />
		</label>
		<label>
			<span>{c.to}</span>
			<input name="to" type="date" value={data.filters.to} />
		</label>
		<div class="filter-actions">
			<button class="primary-button" type="submit">{c.filter}</button>
			<a class="secondary-button" href={resolve('/admin/audit')}>{c.clear}</a>
		</div>
	</form>

	{#if data.logs.length}
		<ul class="audit-list">
			{#each data.logs as log (log.id)}
				<li class="audit-card">
					<h2>{log.summary}</h2>
					<dl>
						<div>
							<dt>{c.when}</dt>
							<dd>{formatTime(log.created_at)}</dd>
						</div>
						<div>
							<dt>{c.table}</dt>
							<dd>{c.tables[log.entity_table]}</dd>
						</div>
						<div>
							<dt>{c.action}</dt>
							<dd>{c.actions[log.action]}</dd>
						</div>
						<div>
							<dt>{c.actor}</dt>
							<dd>{displayName(log.actor_profile_id)}</dd>
						</div>
						<div class="target">
							<dt>{c.target}</dt>
							<dd>{log.entity_id}</dd>
						</div>
					</dl>
					<details>
						<summary>{c.details}</summary>
						<div class="payload-grid">
							<section>
								<h3>{c.before}</h3>
								<pre>{JSON.stringify(log.before_data, null, 2) ?? 'null'}</pre>
							</section>
							<section>
								<h3>{c.after}</h3>
								<pre>{JSON.stringify(log.after_data, null, 2) ?? 'null'}</pre>
							</section>
						</div>
					</details>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty-state">{c.empty}</p>
	{/if}
</section>

<style>
	.audit-page {
		display: grid;
		gap: 1rem;
		max-width: 72rem;
	}

	h1,
	h2,
	h3,
	p,
	dl {
		margin: 0;
	}

	h1 {
		font-size: clamp(1.75rem, 5vw, 2.5rem);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.eyebrow {
		color: var(--color-primary);
		font-weight: 700;
	}

	.filters,
	.audit-card {
		display: grid;
		min-width: 0;
		gap: 1rem;
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.85rem;
		background: white;
	}

	.filters {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	label {
		display: grid;
		min-width: 0;
		gap: 0.35rem;
		font-weight: 600;
	}

	select,
	input {
		width: 100%;
		min-height: 3rem;
		padding: 0.6rem 0.7rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
		color: var(--color-text);
		font: inherit;
	}

	.filter-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.65rem;
	}

	.primary-button,
	.secondary-button {
		display: inline-flex;
		min-height: 3rem;
		align-items: center;
		justify-content: center;
		padding: 0.55rem 0.85rem;
		border: 1px solid var(--color-primary);
		border-radius: 0.5rem;
		background: var(--color-primary);
		color: white;
		font: inherit;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}

	.secondary-button {
		background: white;
		color: var(--color-primary);
	}

	.audit-list {
		display: grid;
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.audit-card {
		overflow-wrap: anywhere;
	}

	h2 {
		font-size: 1.2rem;
	}

	dl {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
	}

	dt {
		font-weight: 700;
	}

	dd {
		margin: 0.2rem 0 0;
	}

	.target {
		grid-column: 1 / -1;
	}

	details {
		min-width: 0;
	}

	summary {
		min-height: 3rem;
		align-content: center;
		color: var(--color-primary);
		font-weight: 700;
		cursor: pointer;
	}

	.payload-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
	}

	pre {
		max-width: 100%;
		max-height: 24rem;
		overflow: auto;
		padding: 0.8rem;
		border-radius: 0.5rem;
		background: var(--color-muted);
		font-size: 0.875rem;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	a:focus-visible,
	button:focus-visible,
	input:focus-visible,
	select:focus-visible,
	summary:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
	}

	@media (max-width: 40rem) {
		.filters,
		dl,
		.payload-grid {
			grid-template-columns: minmax(0, 1fr);
		}

		.target {
			grid-column: auto;
		}
	}
</style>

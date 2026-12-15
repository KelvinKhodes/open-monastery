<script lang="ts">
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const c = id.admin.ownerPanel.users;

	function confirmSubmit(event: SubmitEvent, message: string) {
		if (!window.confirm(message)) event.preventDefault();
	}

	function confirmStaffChange(event: SubmitEvent, isActive: boolean) {
		const formData = new FormData(event.currentTarget as HTMLFormElement);
		const deactivating = isActive && formData.get('is_active') === 'false';
		confirmSubmit(event, deactivating ? c.confirmDeactivate : c.confirmAction);
	}
</script>

<svelte:head>
	<title>{c.title} | {id.brand}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="users-page" aria-labelledby="users-title">
	<p class="eyebrow">{id.admin.ownerOnly}</p>
	<h1 id="users-title">{c.title}</h1>
	<p class="intro">{c.description}</p>
	{#if data.message}<p class="notice" role="status">{data.message}</p>{/if}
	{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}

	<details class="invite-panel">
		<summary>{c.invite}</summary>
		<form method="POST" action="?/invite" class="user-form">
			<label>
				<span>{c.displayName}</span>
				<input name="display_name" maxlength="120" required />
			</label>
			<label>
				<span>{c.email}</span>
				<input name="email" type="email" maxlength="254" required />
			</label>
			<label>
				<span>{c.role}</span>
				<select name="role">
					<option value="editor">{c.editor}</option>
					<option value="owner">{c.owner}</option>
				</select>
			</label>
			<button class="primary-button" type="submit">{c.save}</button>
		</form>
	</details>

	{#if data.staff.length}
		<ul class="staff-list">
			{#each data.staff as staff (staff.id)}
				<li class="staff-card">
					<div class="staff-heading">
						<h2>{staff.display_name}</h2>
						<p class="meta">{staff.role === 'owner' ? c.owner : c.editor}</p>
					</div>
					<p class="state">{staff.is_active ? c.active : c.inactive}</p>
					{#if staff.id === data.adminId}
						<p class="self-note">{c.confirmSelf}</p>
					{:else}
						<form
							method="POST"
							action="?/update"
							class="user-form"
							onsubmit={(event) => confirmStaffChange(event, staff.is_active)}
						>
							<input type="hidden" name="id" value={staff.id} />
							<label>
								<span>{c.changeRole}</span>
								<select name="role" value={staff.role}>
									<option value="editor">{c.editor}</option>
									<option value="owner">{c.owner}</option>
								</select>
							</label>
							<label>
								<span>{c.status}</span>
								<select name="is_active" value={String(staff.is_active)}>
									<option value="true">{c.active}</option>
									<option value="false">{c.inactive}</option>
								</select>
							</label>
							<label class="confirmation">
								<input name="confirm_action" type="checkbox" required />
								<span>{c.confirmAction}</span>
							</label>
							<button class="primary-button" type="submit">{c.update}</button>
						</form>
						<form
							method="POST"
							action="?/resetMfa"
							class="reset-form"
							onsubmit={(event) => confirmSubmit(event, c.confirmResetMfa)}
						>
							<input type="hidden" name="id" value={staff.id} />
							<p>{c.resetMfaHelp}</p>
							<label class="confirmation">
								<input name="confirm_mfa" type="checkbox" required />
								<span>{c.confirmResetMfa}</span>
							</label>
							<button class="secondary-button" type="submit">{c.resetMfa}</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	{:else}
		<p>{c.empty}</p>
	{/if}
</section>

<style>
	.users-page {
		display: grid;
		gap: 1rem;
		max-width: 68rem;
	}

	h1,
	h2,
	p {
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

	.notice,
	.invite-panel,
	.staff-card {
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.85rem;
		background: white;
		overflow-wrap: anywhere;
	}

	summary {
		min-height: 3rem;
		align-content: center;
		padding: 0.5rem;
		color: var(--color-primary);
		font-weight: 700;
		cursor: pointer;
	}

	.staff-list,
	.user-form,
	.reset-form {
		display: grid;
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.user-form {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		margin-top: 0.75rem;
	}

	.staff-heading {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.75rem;
	}

	h2 {
		font-size: 1.25rem;
	}

	.meta,
	.state,
	.self-note {
		color: var(--color-muted-text);
	}

	label {
		display: grid;
		min-width: 0;
		gap: 0.35rem;
		font-weight: 600;
	}

	input,
	select {
		width: 100%;
		min-height: 3rem;
		padding: 0.6rem 0.7rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
		color: var(--color-text);
		font: inherit;
	}

	.confirmation {
		display: flex;
		align-items: flex-start;
		gap: 0.65rem;
		font-weight: 500;
	}

	.confirmation input {
		width: 1.5rem;
		min-width: 1.5rem;
		min-height: 1.5rem;
		margin-top: 0.15rem;
	}

	.user-form button,
	.confirmation {
		grid-column: 1 / -1;
	}

	.reset-form {
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}

	.primary-button,
	.secondary-button {
		min-height: 3rem;
		padding: 0.55rem 0.85rem;
		border: 1px solid var(--color-primary);
		border-radius: 0.5rem;
		background: var(--color-primary);
		color: white;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.secondary-button {
		background: white;
		color: var(--color-primary);
	}

	button:focus-visible,
	input:focus-visible,
	select:focus-visible,
	summary:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
	}

	@media (max-width: 40rem) {
		.user-form {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>

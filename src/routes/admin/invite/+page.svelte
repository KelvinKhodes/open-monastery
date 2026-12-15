<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { createBrowserSupabaseClient } from '#lib/supabase.js';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let browserReady = $state(false);
	let browserMessage = $state('');
	let ready = $derived(data.ready || browserReady);
	let message = $derived(data.message || browserMessage);

	onMount(async () => {
		if (!data.checkBrowserSession || ready) return;
		const supabase = createBrowserSupabaseClient();
		const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
		if (sessionError) {
			browserMessage = id.invite.invalidLink;
			return;
		}
		if (sessionData.session) {
			browserReady = true;
			browserMessage = '';
		}
	});
</script>

<svelte:head>
	<title>{id.invite.title} | {id.brand}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="auth-page">
	<section class="auth-card" aria-labelledby="invite-title">
		<a class="brand-link" href={resolve('/')}>{id.brand}</a>
		<h1 id="invite-title">{id.invite.title}</h1>
		<p class="intro">{id.invite.description}</p>

		{#if ready}
			<form method="POST" action="?/setPassword">
				<label for="password">{id.invite.password}</label>
				<input
					id="password"
					name="password"
					type="password"
					autocomplete="new-password"
					minlength="12"
					maxlength="128"
					required
				/>
				<p class="help">{id.invite.passwordHelp}</p>
				<label for="confirm-password">{id.invite.confirmPassword}</label>
				<input
					id="confirm-password"
					name="confirm_password"
					type="password"
					autocomplete="new-password"
					minlength="12"
					maxlength="128"
					required
				/>
				{#if form?.message}<p class="form-message" role="alert">{form.message}</p>{/if}
				<button class="primary-button" type="submit">{id.invite.submit}</button>
			</form>
		{:else}
			<p class="form-message" role="status">{message}</p>
		{/if}
	</section>
</main>

<style>
	.auth-page {
		display: grid;
		min-height: 100svh;
		place-items: center;
		padding: 1.25rem;
		background: var(--color-background);
		color: var(--color-text);
		font-size: 1.0625rem;
	}

	.auth-card {
		width: min(100%, 30rem);
		padding: clamp(1.25rem, 5vw, 2.5rem);
		border: 1px solid var(--color-border);
		border-radius: 1.25rem;
		background: white;
	}

	.brand-link {
		color: var(--color-primary);
		font-weight: 700;
		text-decoration: none;
	}

	h1 {
		margin: 1.75rem 0 0.5rem;
		font-size: clamp(1.75rem, 7vw, 2.25rem);
		line-height: 1.2;
	}

	.intro {
		margin: 0 0 1.5rem;
		line-height: 1.6;
	}

	form {
		display: grid;
		gap: 0.75rem;
	}

	label {
		font-weight: 600;
	}

	input {
		width: 100%;
		min-height: 3rem;
		padding: 0.65rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
		color: var(--color-text);
		font: inherit;
	}

	.help {
		margin: 0;
		color: var(--color-muted-text);
	}

	.primary-button {
		min-height: 3rem;
		margin-top: 0.75rem;
		padding: 0.65rem 1rem;
		border: 0;
		border-radius: 0.5rem;
		background: var(--color-primary);
		color: white;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.form-message {
		margin: 0.75rem 0 0;
		color: var(--color-error);
		overflow-wrap: anywhere;
	}

	input:focus-visible,
	button:focus-visible,
	a:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
	}
</style>

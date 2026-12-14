<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import { id } from '#lib/i18n/id.js';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>{id.login.title} | {id.brand}</title>
	<meta name="description" content={id.login.description} />
</svelte:head>

<main class="auth-page">
	<section class="auth-card" aria-labelledby="login-title">
		<a class="brand-link" href={resolve('/')}>{id.brand}</a>
		<h1 id="login-title">{id.login.title}</h1>
		<p class="intro">{id.login.description}</p>

		<form method="POST">
			<label for="email">{id.login.email}</label>
			<input
				id="email"
				name="email"
				type="email"
				autocomplete="username"
				required
				value={form?.email ?? ''}
			/>

			<label for="password">{id.login.password}</label>
			<input
				id="password"
				name="password"
				type="password"
				autocomplete="current-password"
				required
			/>

			{#if form?.message}
				<p class="form-message" role="alert">{form.message}</p>
			{/if}

			<button class="primary-button" type="submit">{id.login.submit}</button>
		</form>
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
		width: min(100%, 28rem);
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
		margin: 0 0 1.75rem;
		line-height: 1.6;
	}

	form {
		display: grid;
		gap: 0.75rem;
	}

	label {
		margin-top: 0.5rem;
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

	input:focus-visible,
	button:focus-visible,
	a:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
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
		margin: 0;
		color: var(--color-error);
	}
</style>

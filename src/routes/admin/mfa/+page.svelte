<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { createBrowserSupabaseClient } from '#lib/supabase.js';
	import { id } from '#lib/i18n/id.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let factorId = $state<string | null>(null);
	let activeFactorId = $derived(factorId ?? data.verifiedFactorId);
	let qrCode = $state<string | null>(null);
	let secret = $state<string | null>(null);
	let code = $state('');
	let message = $state('');
	let busy = $state(false);

	async function enroll() {
		busy = true;
		message = '';

		const supabase = createBrowserSupabaseClient();
		const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
		if (listError) {
			message = id.mfa.enrollError;
			busy = false;
			return;
		}

		for (const factor of factors.all.filter(
			(item) => item.factor_type === 'totp' && item.status === 'unverified'
		)) {
			const { error: unenrollError } = await supabase.auth.mfa.unenroll({
				factorId: factor.id
			});
			if (unenrollError) {
				message = id.mfa.enrollError;
				busy = false;
				return;
			}
		}

		const { data: enrollment, error: enrollError } = await supabase.auth.mfa.enroll({
			factorType: 'totp',
			friendlyName: 'OpenMonastery'
		});
		if (enrollError) {
			message = id.mfa.enrollError;
			busy = false;
			return;
		}

		factorId = enrollment.id;
		qrCode = `data:image/svg+xml;utf-8,${enrollment.totp.qr_code}`;
		secret = enrollment.totp.secret;
		busy = false;
	}

	async function verify(event: SubmitEvent) {
		event.preventDefault();
		if (!activeFactorId || !/^\d{6}$/.test(code)) {
			message = id.mfa.genericError;
			return;
		}

		busy = true;
		message = '';
		const supabase = createBrowserSupabaseClient();
		const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
			factorId: activeFactorId,
			code
		});
		if (verifyError) {
			message = id.mfa.genericError;
			busy = false;
			return;
		}

		const { data: assurance, error: assuranceError } =
			await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
		if (assuranceError || assurance.currentLevel !== 'aal2') {
			message = id.mfa.genericError;
			busy = false;
			return;
		}

		await goto(resolve('/admin'));
	}
</script>

<svelte:head>
	<title>{id.mfa.title} | {id.brand}</title>
	<meta name="description" content={id.mfa.description} />
</svelte:head>

<main class="auth-page">
	<section class="auth-card" aria-labelledby="mfa-title">
		<a class="brand-link" href={resolve('/')}>{id.brand}</a>
		<h1 id="mfa-title">{id.mfa.title}</h1>
		<p class="intro">{id.mfa.description}</p>

		{#if !activeFactorId}
			<p>{id.mfa.enrollHelp}</p>
			<button class="primary-button" type="button" disabled={busy} onclick={enroll}>
				{id.mfa.enroll}
			</button>
		{:else}
			{#if qrCode && secret}
				<div class="setup-details">
					<img src={qrCode} alt={id.mfa.enrollHelp} width="220" height="220" />
					<p>{id.mfa.secretHelp}</p>
					<code>{secret}</code>
				</div>
			{/if}

			<form onsubmit={verify}>
				<label for="totp-code">{id.mfa.code}</label>
				<input
					id="totp-code"
					name="code"
					type="text"
					inputmode="numeric"
					autocomplete="one-time-code"
					pattern="[0-9]{6}"
					minlength="6"
					maxlength="6"
					required
					bind:value={code}
				/>
				<button class="primary-button" type="submit" disabled={busy}>
					{id.mfa.verify}
				</button>
			</form>
		{/if}

		{#if message}
			<p class="form-message" role="alert">{message}</p>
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

	.setup-details {
		display: grid;
		justify-items: start;
		gap: 0.5rem;
		margin: 1.5rem 0;
	}

	img {
		max-width: min(100%, 220px);
		height: auto;
		padding: 0.5rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
	}

	.setup-details p {
		margin: 0.75rem 0 0;
		line-height: 1.5;
	}

	code {
		overflow-wrap: anywhere;
		padding: 0.5rem;
		border-radius: 0.375rem;
		background: var(--color-muted);
		font-size: 1rem;
	}

	form {
		display: grid;
		gap: 0.75rem;
		margin-top: 1.25rem;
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

	.primary-button:disabled {
		opacity: 0.7;
		cursor: wait;
	}

	.form-message {
		margin: 1rem 0 0;
		color: var(--color-error);
	}
</style>

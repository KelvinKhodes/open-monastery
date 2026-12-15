<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	import { id } from '#lib/i18n/id.js';

	let { children, data }: LayoutProps = $props();
	const contentLinks = [
		{ href: resolve('/admin/[resource]', { resource: 'posts' }), label: id.admin.content.posts },
		{ href: resolve('/admin/[resource]', { resource: 'events' }), label: id.admin.content.events },
		{
			href: resolve('/admin/[resource]', { resource: 'programs' }),
			label: id.admin.content.programs
		},
		{ href: resolve('/admin/[resource]', { resource: 'about' }), label: id.admin.content.about },
		{
			href: resolve('/admin/[resource]', { resource: 'schedules' }),
			label: id.admin.content.schedules
		},
		{
			href: resolve('/admin/[resource]', { resource: 'announcements' }),
			label: id.admin.content.announcements
		},
		{ href: resolve('/admin/[resource]', { resource: 'faqs' }), label: id.admin.content.faqs },
		{ href: resolve('/admin/[resource]', { resource: 'quotes' }), label: id.admin.content.quotes },
		{ href: resolve('/admin/media'), label: id.admin.media.title },
		{ href: resolve('/admin/gallery'), label: id.admin.gallery.title }
	];
	const ownerLinks = [
		{ href: resolve('/admin/donations'), label: id.admin.ownerPanel.navigation.donations },
		{ href: resolve('/admin/settings'), label: id.admin.ownerPanel.navigation.settings },
		{ href: resolve('/admin/users'), label: id.admin.ownerPanel.navigation.users },
		{ href: resolve('/admin/audit'), label: id.admin.ownerPanel.navigation.audit }
	];
	let isAuthenticationPage = $derived(
		page.url.pathname === '/admin/login' ||
			page.url.pathname === '/admin/mfa' ||
			page.url.pathname === '/admin/invite'
	);
</script>

{#if isAuthenticationPage}
	{@render children()}
{:else}
	<div class="admin-shell">
		<aside class="admin-sidebar">
			<a class="admin-brand" href={resolve('/admin')}>{id.brand}</a>
			<p class="workspace-label">{id.admin.title}</p>
			<nav aria-label={id.admin.navigation}>
				<a
					class="nav-link"
					href={resolve('/admin')}
					aria-current={page.url.pathname === '/admin' ? 'page' : undefined}
				>
					{id.admin.home}
				</a>
				{#each contentLinks as link (link.href)}
					<a
						class="nav-link"
						href={link.href}
						aria-current={page.url.pathname.startsWith(link.href) ? 'page' : undefined}
					>
						{link.label}
					</a>
				{/each}
				{#if data.profile?.role === 'owner'}
					{#each ownerLinks as link (link.href)}
						<a
							class="nav-link"
							href={link.href}
							aria-current={page.url.pathname.startsWith(link.href) ? 'page' : undefined}
						>
							{link.label}
						</a>
					{/each}
				{/if}
			</nav>
			<div class="sidebar-profile">
				<span class="profile-name">{data.profile?.display_name}</span>
				<span class="role-badge">
					{data.profile?.role === 'owner' ? id.admin.role.owner : id.admin.role.editor}
				</span>
			</div>
			<form method="POST" action="/admin?/logout">
				<button class="sign-out" type="submit">{id.admin.signOut}</button>
			</form>
		</aside>

		<div class="admin-content">
			<main class="admin-main">
				{@render children()}
			</main>
		</div>
	</div>
{/if}

<style>
	.admin-shell {
		display: grid;
		min-height: 100svh;
		grid-template-columns: minmax(14rem, 17rem) minmax(0, 1fr);
		background: var(--color-background);
		color: var(--color-text);
		font-size: 1.0625rem;
	}

	.admin-sidebar {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
		padding: 1.5rem;
		border-right: 1px solid var(--color-border);
		background: white;
	}

	.admin-brand {
		width: fit-content;
		color: var(--color-primary);
		font-size: 1.25rem;
		font-weight: 700;
		text-decoration: none;
	}

	.workspace-label {
		margin: 0;
		color: var(--color-muted-text);
		font-size: 0.95rem;
	}

	nav {
		display: grid;
		gap: 0.5rem;
	}

	.nav-link {
		display: flex;
		min-height: 3rem;
		align-items: center;
		padding: 0.5rem 0.75rem;
		border-radius: 0.5rem;
		background: var(--color-soft-primary);
		color: var(--color-primary);
		font-weight: 700;
		text-decoration: none;
	}

	.sidebar-profile {
		display: grid;
		gap: 0.35rem;
		margin-top: auto;
		padding-top: 1rem;
		min-width: 0;
	}

	.profile-name {
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.role-badge {
		width: fit-content;
		padding: 0.2rem 0.55rem;
		border-radius: 999px;
		background: var(--color-muted);
		font-size: 0.875rem;
	}

	.sign-out {
		width: 100%;
		min-height: 3rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
		color: var(--color-text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.admin-content {
		min-width: 0;
	}

	.admin-main {
		width: min(100%, 72rem);
		margin: 0 auto;
		padding: clamp(1.25rem, 4vw, 3rem);
	}

	a:focus-visible,
	button:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
	}

	@media (max-width: 48rem) {
		.admin-shell {
			display: block;
		}

		.admin-sidebar {
			display: flex;
			flex-direction: column;
			gap: 0.65rem;
			padding: 0.85rem 1rem;
			border-right: 0;
			border-bottom: 1px solid var(--color-border);
		}

		nav {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.sidebar-profile {
			margin-top: 0;
			padding-top: 0;
		}

		.admin-sidebar form {
			width: 100%;
		}

		.sign-out {
			min-height: 3rem;
			text-align: center;
		}

		.admin-main {
			padding: 1.25rem 1rem 2rem;
		}
	}
</style>

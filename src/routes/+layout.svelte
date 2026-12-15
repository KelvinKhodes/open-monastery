<script lang="ts">
	import './layout.css';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	import { id } from '#lib/i18n/id.js';

	let { children, data }: LayoutProps = $props();
	let menuOpen = $state(false);
	let announcementDismissed = $state(false);
	let isAdmin = $derived(page.url.pathname === '/admin' || page.url.pathname.startsWith('/admin/'));

	$effect(() => {
		if (page.url.pathname.startsWith('/')) {
			menuOpen = false;
			announcementDismissed = false;
		}
	});

	function safeAnnouncementUrl(value: string | null): boolean {
		if (!value) return false;
		try {
			return new URL(value).protocol === 'https:';
		} catch {
			return false;
		}
	}
</script>

<div class="app-shell" data-theme={data.settings.theme_preset}>
	{#if isAdmin}
		{@render children()}
	{:else}
		<a class="skip-link" href="#main-content">{id.public.skipToContent}</a>
		{#if data.announcements.length > 0 && !announcementDismissed}
			<aside class="announcement" aria-label={id.public.announcement}>
				<div class="announcement-inner">
					<div>
						<strong>{data.announcements[0].title}</strong>
						<p class="announcement-level">
							{id.public.announcementLevel[data.announcements[0].severity]}
						</p>
						<p>{data.announcements[0].message}</p>
						{#if data.announcements[0].link_label && safeAnnouncementUrl(data.announcements[0].link_url)}
							<!-- This link is schema-validated HTTPS and intentionally leaves the site. -->
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
							<a href={data.announcements[0].link_url} target="_blank" rel="noopener noreferrer">
								{data.announcements[0].link_label}
							</a>
						{/if}
					</div>
					<button
						class="announcement-dismiss"
						type="button"
						aria-label={id.public.dismissAnnouncement}
						onclick={() => (announcementDismissed = true)}
					>
						{id.public.dismissAnnouncement}
					</button>
				</div>
			</aside>
		{/if}

		<header class="site-header">
			<div class="header-inner">
				<a
					class="brand"
					href={resolve('/')}
					aria-label={`${data.settings.site_name}, ${id.public.home}`}
				>
					<span class="brand-name">{data.settings.site_name}</span>
					{#if data.settings.tagline}
						<span class="brand-tagline">{data.settings.tagline}</span>
					{/if}
				</a>
				<button
					class="menu-toggle"
					type="button"
					aria-expanded={menuOpen}
					aria-controls="primary-navigation"
					onclick={() => (menuOpen = !menuOpen)}
				>
					{menuOpen ? id.public.menuClose : id.public.menuOpen}
				</button>
				<nav
					id="primary-navigation"
					class:open={menuOpen}
					class="primary-nav"
					aria-label={id.public.navLabel}
				>
					<a href={resolve('/')}>{id.public.home}</a>
					<a href={resolve('/program')}>{id.public.programs}</a>
					<a href={resolve('/kegiatan')}>{id.public.events}</a>
					<a href={resolve('/artikel')}>{id.public.articles}</a>
					<a href={resolve('/galeri')}>{id.public.gallery}</a>
					<a href={resolve('/tentang')}>{id.public.about}</a>
					<a class="donation-link" href={resolve('/donasi')}>{id.public.donation}</a>
				</nav>
			</div>
		</header>

		<main id="main-content" class="site-main">
			{@render children()}
		</main>

		<footer class="site-footer">
			<div class="footer-inner">
				<div>
					<a class="footer-brand" href={resolve('/')}>{data.settings.site_name}</a>
					{#if data.settings.address}
						<p>{id.public.address}: {data.settings.address}</p>
					{/if}
					<div class="footer-contact">
						{#if data.settings.phone}
							<a href={`tel:${data.settings.phone}`}>{id.public.phone}: {data.settings.phone}</a>
						{/if}
						{#if data.settings.contact_whatsapp}
							<!-- The destination is derived from a digits-only WhatsApp number. -->
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
							<a
								href={`https://wa.me/${data.settings.contact_whatsapp.replace(/\D/g, '')}`}
								target="_blank"
								rel="noopener noreferrer"
							>
								{id.public.whatsapp}
							</a>
						{/if}
						{#if data.settings.contact_email}
							<a href={`mailto:${data.settings.contact_email}`}>
								{id.public.email}: {data.settings.contact_email}
							</a>
						{/if}
					</div>
				</div>
				<nav class="footer-nav" aria-label={id.public.footerNavLabel}>
					<a href={resolve('/berita')}>{id.public.news}</a>
					<a href={resolve('/faq')}>{id.public.faq}</a>
					<a href={resolve('/kontak')}>{id.public.contact}</a>
				</nav>
			</div>
			<p class="footer-note">{data.settings.site_name}</p>
		</footer>
	{/if}
</div>

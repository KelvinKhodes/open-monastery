import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { id as copy } from '#lib/i18n/id.js';
import { defaultSettings } from '#lib/server/public-data.js';
import { requireOwnerContext } from '#lib/server/owner-admin.js';

const c = copy.admin.ownerPanel.settings;
const themes = ['manggala', 'teratai', 'bodhi', 'senja'] as const;

function readText(formData: FormData, name: string): string | null {
	const value = formData.get(name);
	return typeof value === 'string' ? value.trim() : null;
}

function validHttpsUrl(value: string, mapsEmbed = false): boolean {
	try {
		const url = new URL(value);
		if (url.protocol !== 'https:' || url.username || url.password) return false;
		if (!mapsEmbed) return true;
		return (
			url.hostname === 'www.google.com' && url.pathname === '/maps/embed' && Boolean(url.search)
		);
	} catch (cause) {
		if (cause instanceof TypeError) return false;
		throw cause;
	}
}

function validTimezone(value: string): boolean {
	try {
		new Intl.DateTimeFormat('en', { timeZone: value });
		return true;
	} catch (cause) {
		if (cause instanceof RangeError) return false;
		throw cause;
	}
}

function isThemePreset(value: string | null): value is (typeof themes)[number] {
	return value !== null && themes.some((theme) => theme === value);
}

function optionalText(value: string | null, maxLength: number): string | null | false {
	if (value === null) return false;
	if (value.length > maxLength) return false;
	return value || null;
}

export const load: PageServerLoad = async (event) => {
	const { client } = await requireOwnerContext(event);
	const { data: settings, error: settingsError } = await client
		.from('site_settings')
		.select('*')
		.eq('id', true)
		.maybeSingle();
	if (settingsError) error(503, c.unavailable);
	const record = settings ?? defaultSettings;
	const links = Array.isArray(record.social_links)
		? record.social_links.flatMap((entry) => {
				if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return [];
				const label = entry.label;
				const url = entry.url;
				return typeof label === 'string' && typeof url === 'string' ? [{ label, url }] : [];
			})
		: [];
	return {
		settings: record,
		socialLinks: links,
		message: event.url.searchParams.get('saved') === '1' ? c.saved : ''
	};
};

export const actions: Actions = {
	save: async (event) => {
		const { client, profile } = await requireOwnerContext(event);
		const formData = await event.request.formData();
		const siteName = readText(formData, 'site_name');
		const tagline = readText(formData, 'tagline');
		const address = readText(formData, 'address');
		const phone = readText(formData, 'phone');
		const whatsapp = readText(formData, 'contact_whatsapp');
		const email = readText(formData, 'contact_email');
		const mapUrl = readText(formData, 'public_map_url');
		const mapEmbedUrl = readText(formData, 'map_embed_url');
		const theme = readText(formData, 'theme_preset');
		const timezone = readText(formData, 'timezone');
		const seoTitle = readText(formData, 'seo_title');
		const seoDescription = readText(formData, 'seo_description');

		if (
			!siteName ||
			siteName.length > 200 ||
			tagline === null ||
			tagline.length > 500 ||
			address === null ||
			address.length > 5000 ||
			phone === null ||
			phone.length > 40 ||
			!/^[+0-9(). -]*$/.test(phone) ||
			whatsapp === null ||
			whatsapp.length > 40 ||
			!/^[+0-9(). -]*$/.test(whatsapp) ||
			email === null ||
			email.length > 254 ||
			(email !== '' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) ||
			mapUrl === null ||
			mapUrl.length > 1000 ||
			(mapUrl !== '' && !validHttpsUrl(mapUrl)) ||
			mapEmbedUrl === null ||
			mapEmbedUrl.length > 2000 ||
			(mapEmbedUrl !== '' && !validHttpsUrl(mapEmbedUrl, true)) ||
			!isThemePreset(theme) ||
			!timezone ||
			timezone.length > 64 ||
			!validTimezone(timezone) ||
			seoTitle === null ||
			seoTitle.length > 200 ||
			!seoTitle ||
			seoDescription === null ||
			seoDescription.length > 1000 ||
			!seoDescription
		) {
			return fail(400, { message: c.invalid });
		}

		const socialCountValue = readText(formData, 'social_count');
		if (!socialCountValue || !/^\d+$/.test(socialCountValue) || Number(socialCountValue) > 20) {
			return fail(400, { message: c.socialLimit });
		}
		const links: Array<{ label: string; url: string }> = [];
		for (let index = 0; index < Number(socialCountValue); index += 1) {
			const label = readText(formData, `social_label_${index}`);
			const url = readText(formData, `social_url_${index}`);
			if (label === null || url === null || label.length > 60 || url.length > 500) {
				return fail(400, { message: c.invalid });
			}
			if (!label && !url) continue;
			if (!label || !url || !validHttpsUrl(url)) return fail(400, { message: c.invalid });
			links.push({ label, url });
		}

		const parsedPhone = optionalText(phone, 40);
		const parsedWhatsapp = optionalText(whatsapp, 40);
		const parsedEmail = optionalText(email, 254);
		const parsedMapUrl = optionalText(mapUrl, 1000);
		const parsedMapEmbedUrl = optionalText(mapEmbedUrl, 2000);
		if (
			parsedPhone === false ||
			parsedWhatsapp === false ||
			parsedEmail === false ||
			parsedMapUrl === false ||
			parsedMapEmbedUrl === false
		) {
			return fail(400, { message: c.invalid });
		}

		const { error: saveError } = await client.from('site_settings').upsert(
			{
				id: true,
				site_name: siteName,
				tagline,
				address,
				phone: parsedPhone,
				contact_whatsapp: parsedWhatsapp,
				contact_email: parsedEmail,
				public_map_url: parsedMapUrl,
				map_embed_url: parsedMapEmbedUrl,
				social_links: links,
				theme_preset: theme,
				timezone,
				locale: 'id-ID',
				seo_title: seoTitle,
				seo_description: seoDescription,
				updated_by: profile.id
			},
			{ onConflict: 'id' }
		);
		if (saveError) error(503, c.actionUnavailable);
		redirect(303, '/admin/settings?saved=1');
	}
};

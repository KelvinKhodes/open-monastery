import { error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { RequestEvent } from '@sveltejs/kit';
import {
	getContentDefinition,
	loadContentPage,
	makeContentActions
} from '#lib/server/admin-content.js';
import { id } from '#lib/i18n/id.js';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	if (!locals.supabase) error(503, id.admin.content.errors.serviceUnavailable);
	const resource = getContentDefinition(params.resource);
	if (!resource) error(404, id.admin.content.errors.pageNotFound);
	return loadContentPage(locals.supabase, resource, url);
};

type ActionName = keyof ReturnType<typeof makeContentActions>;

function dispatch(name: ActionName) {
	return async (event: RequestEvent) => {
		const resourceValue = event.params.resource;
		if (!resourceValue) error(404, id.admin.content.errors.pageNotFound);
		const resource = getContentDefinition(resourceValue);
		if (!resource) error(404, id.admin.content.errors.pageNotFound);
		return makeContentActions(resource, null)[name](event);
	};
}

export const actions: Actions = {
	save: dispatch('save'),
	trash: dispatch('trash'),
	restore: dispatch('restore'),
	toggle: dispatch('toggle'),
	restoreRevision: dispatch('restoreRevision')
};

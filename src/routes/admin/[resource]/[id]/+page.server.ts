import { error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { RequestEvent } from '@sveltejs/kit';
import {
	getContentDefinition,
	loadContentForm,
	makeContentActions
} from '#lib/server/admin-content.js';
import { id } from '#lib/i18n/id.js';

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.supabase) error(503, id.admin.content.errors.serviceUnavailable);
	const resource = getContentDefinition(params.resource);
	if (!resource || resource.key === 'about') error(404, id.admin.content.errors.pageNotFound);
	return loadContentForm(locals.supabase, resource, params.id);
};

type ActionName = keyof ReturnType<typeof makeContentActions>;

function dispatch(name: ActionName) {
	return async (event: RequestEvent) => {
		const resourceValue = event.params.resource;
		const idValue = event.params.id;
		if (!resourceValue || !idValue) error(404, id.admin.content.errors.pageNotFound);
		const resource = getContentDefinition(resourceValue);
		if (!resource || resource.key === 'about') error(404, id.admin.content.errors.pageNotFound);
		return makeContentActions(resource, idValue)[name](event);
	};
}

export const actions: Actions = {
	save: dispatch('save'),
	trash: dispatch('trash'),
	restore: dispatch('restore'),
	toggle: dispatch('toggle'),
	restoreRevision: dispatch('restoreRevision')
};

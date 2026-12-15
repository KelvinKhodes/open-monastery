import type { RequestHandler } from './$types';
import { createRobotsTxt } from '#lib/server/seo.js';

export const GET: RequestHandler = ({ url }) =>
	new Response(createRobotsTxt(url.origin), {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' }
	});

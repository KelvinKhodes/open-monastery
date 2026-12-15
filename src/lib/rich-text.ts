import { id } from '#lib/i18n/id.js';
import type { Json } from '#lib/types/database.js';

type RichTextNode = {
	type: string;
	attrs?: Record<string, Json>;
	content?: RichTextNode[];
	text?: string;
	marks?: Json[];
};

const blockedHtmlElements = new Set([
	'script',
	'style',
	'iframe',
	'object',
	'embed',
	'svg',
	'math'
]);
const htmlNodeTypes: Record<string, string> = {
	p: 'paragraph',
	h2: 'heading',
	h3: 'heading',
	ul: 'bulletList',
	ol: 'orderedList',
	li: 'listItem',
	blockquote: 'blockquote'
};

export function formatRichText(document: Json): string {
	if (
		!isRecord(document) ||
		document.type !== 'doc' ||
		!Array.isArray(document.content) ||
		JSON.stringify(document).length > 100_000 ||
		!isValidNodes(document.content, 0)
	) {
		return `<p>${escapeHtml(id.public.richTextUnavailable)}</p>`;
	}
	return renderNodes(document.content, 0);
}

export function sanitizeRichTextHtml(value: unknown): Json {
	if (typeof value !== 'string' || value.length > 100_000) {
		throw new Error('Rich text must be a string under 100 KB.');
	}

	const root: RichTextNode = { type: 'doc', content: [] };
	const frames: Array<{ tag: string; node: RichTextNode }> = [];
	const marks: Json[] = [];
	const blocked: string[] = [];
	const tokens = value.match(/<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+|</g) ?? [];

	for (const token of tokens) {
		if (token.startsWith('<!--')) continue;
		const tagMatch = token.match(/^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)([\s\S]*?)>$/);
		if (!tagMatch) {
			if (blocked.length === 0) appendText(root, frames, marks, decodeEntities(token));
			continue;
		}

		const closing = tagMatch[1] === '/';
		const tag = tagMatch[2].toLowerCase();
		if (blocked.length > 0) {
			if (closing && blocked.at(-1) === tag) blocked.pop();
			else if (!closing && blockedHtmlElements.has(tag)) blocked.push(tag);
			continue;
		}
		if (blockedHtmlElements.has(tag)) {
			if (!closing) blocked.push(tag);
			continue;
		}

		if (tag === 'br' && !closing) {
			currentContent(root, frames).push({ type: 'hardBreak' });
			continue;
		}
		const nodeType = htmlNodeTypes[tag];
		if (nodeType) {
			if (closing) {
				closeFrame(frames, tag);
				continue;
			}
			const node: RichTextNode = { type: nodeType, content: [] };
			if (tag === 'h2' || tag === 'h3') node.attrs = { level: tag === 'h3' ? 3 : 2 };
			currentContent(root, frames).push(node);
			if (!token.endsWith('/>')) frames.push({ tag, node });
			continue;
		}

		const mark = getHtmlMark(tag, tagMatch[3]);
		if (!mark) continue;
		if (closing) {
			removeMark(marks, mark.type);
		} else if (mark.type !== 'link' || mark.attrs) {
			marks.push(mark);
		}
	}

	if (!isValidRichTextDocument(root)) {
		throw new Error('Rich text contains unsupported structure.');
	}
	return root;
}

export function isValidRichTextDocument(value: unknown): value is Json {
	return (
		isRecord(value) &&
		value.type === 'doc' &&
		Array.isArray(value.content) &&
		JSON.stringify(value).length <= 100_000 &&
		isValidNodes(value.content, 0)
	);
}

function isValidNodes(nodes: Json[], depth: number): boolean {
	if (depth > 32) return false;
	return nodes.every((node) => {
		if (!isRecord(node) || typeof node.type !== 'string') return false;
		if (
			![
				'paragraph',
				'heading',
				'bulletList',
				'orderedList',
				'listItem',
				'blockquote',
				'hardBreak',
				'text'
			].includes(node.type)
		) {
			return false;
		}
		if (node.type === 'text') {
			if (typeof node.text !== 'string' || node.content !== undefined) return false;
			if (!Array.isArray(node.marks)) return node.marks === undefined;
			return node.marks.every((mark) => {
				if (!isRecord(mark) || typeof mark.type !== 'string') return false;
				if (mark.type === 'bold' || mark.type === 'italic' || mark.type === 'code') {
					return mark.attrs === undefined;
				}
				return (
					mark.type === 'link' &&
					isRecord(mark.attrs) &&
					Object.keys(mark.attrs).length === 1 &&
					Boolean(safeHref(mark.attrs.href))
				);
			});
		}
		if (node.type === 'heading') {
			if (
				!isRecord(node.attrs) ||
				Object.keys(node.attrs).length !== 1 ||
				(node.attrs.level !== 2 && node.attrs.level !== 3)
			) {
				return false;
			}
		} else if (node.attrs !== undefined) {
			return false;
		}
		if (node.content !== undefined) {
			return Array.isArray(node.content) && isValidNodes(node.content, depth + 1);
		}
		return node.type === 'hardBreak';
	});
}

function currentContent(root: RichTextNode, frames: Array<{ tag: string; node: RichTextNode }>) {
	return frames.at(-1)?.node.content ?? root.content!;
}

function appendText(
	root: RichTextNode,
	frames: Array<{ tag: string; node: RichTextNode }>,
	marks: Json[],
	text: string
) {
	if (!text) return;
	currentContent(root, frames).push({
		type: 'text',
		text,
		...(marks.length ? { marks: marks.map((mark) => structuredClone(mark)) } : {})
	});
}

function closeFrame(frames: Array<{ tag: string; node: RichTextNode }>, tag: string) {
	const index = frames.findLastIndex((frame) => frame.tag === tag);
	if (index >= 0) frames.length = index;
}

function getHtmlMark(
	tag: string,
	attributes: string
): { type: string; attrs?: Record<string, Json> } | null {
	if (tag === 'strong' || tag === 'b') return { type: 'bold' };
	if (tag === 'em' || tag === 'i') return { type: 'italic' };
	if (tag === 'code') return { type: 'code' };
	if (tag !== 'a') return null;

	const hrefMatch = attributes.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
	const href = safeHref(decodeEntities(hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? ''));
	return href ? { type: 'link', attrs: { href } } : { type: 'link' };
}

function removeMark(marks: Json[], type: string) {
	const index = marks.findLastIndex((mark) => isRecord(mark) && mark.type === type);
	if (index >= 0) marks.splice(index, 1);
}

function decodeEntities(value: string): string {
	return value.replace(
		/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,
		(entity, name: string) => {
			if (name[0] === '#') {
				const codePoint =
					name[1].toLowerCase() === 'x'
						? Number.parseInt(name.slice(2), 16)
						: Number.parseInt(name.slice(1), 10);
				return Number.isFinite(codePoint) && codePoint > 0 && codePoint <= 0x10ffff
					? String.fromCodePoint(codePoint)
					: entity;
			}
			return (
				{ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }[name.toLowerCase()] ??
				entity
			);
		}
	);
}

function renderNodes(nodes: Json[], depth: number): string {
	if (depth > 32) return '';
	return nodes.map((node) => renderNode(node, depth)).join('');
}

function renderNode(node: Json, depth: number): string {
	if (!isRecord(node) || typeof node.type !== 'string') return '';
	const content = Array.isArray(node.content) ? renderNodes(node.content, depth + 1) : '';
	switch (node.type) {
		case 'doc':
			return content;
		case 'paragraph':
			return `<p>${content}</p>`;
		case 'heading': {
			const level = isRecord(node.attrs) && node.attrs.level === 3 ? 3 : 2;
			return `<h${level}>${content}</h${level}>`;
		}
		case 'bulletList':
			return `<ul>${content}</ul>`;
		case 'orderedList':
			return `<ol>${content}</ol>`;
		case 'listItem':
			return `<li>${content}</li>`;
		case 'blockquote':
			return `<blockquote>${content}</blockquote>`;
		case 'hardBreak':
			return '<br>';
		case 'text':
			return applyMarks(escapeHtml(typeof node.text === 'string' ? node.text : ''), node.marks);
		default:
			return '';
	}
}

function applyMarks(text: string, marks: Json | undefined): string {
	if (!Array.isArray(marks)) return text;
	return marks.reduce<string>((value, mark) => {
		if (!isRecord(mark)) return value;
		if (mark.type === 'bold') return `<strong>${value}</strong>`;
		if (mark.type === 'italic') return `<em>${value}</em>`;
		if (mark.type === 'code') return `<code>${value}</code>`;
		if (mark.type === 'link' && isRecord(mark.attrs)) {
			const href = safeHref(mark.attrs.href);
			if (href) {
				return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${value}</a>`;
			}
		}
		return value;
	}, text);
}

function safeHref(value: Json | undefined): string | null {
	if (typeof value !== 'string') return null;
	if (
		[...value].some((character) => character.charCodeAt(0) <= 31 || character.charCodeAt(0) === 127)
	) {
		return null;
	}
	if (value.startsWith('//')) return null;
	try {
		const url = new URL(value);
		return url.protocol === 'https:' || url.protocol === 'mailto:' ? value : null;
	} catch {
		return null;
	}
}

function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

function isRecord(value: unknown): value is { [key: string]: Json | undefined } {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

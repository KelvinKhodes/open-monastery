import { id } from '#lib/i18n/id.js';
import type { Json } from '#lib/types/database.js';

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

function isRecord(value: Json | undefined): value is { [key: string]: Json | undefined } {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

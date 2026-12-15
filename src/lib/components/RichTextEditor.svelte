<script lang="ts">
	import { id } from '#lib/i18n/id.js';
	import { formatRichText } from '#lib/rich-text.js';
	import type { Json } from '#lib/types/database.js';

	let {
		name,
		label,
		value,
		help,
		toolbarLabel
	}: { name: string; label: string; value: Json; help?: string; toolbarLabel: string } = $props();

	const c = id.admin.content;
	let editor: HTMLDivElement;
	let submittedHtml = $state<string | null>(null);
	let html = $derived(formatRichText(value));

	function updateValue() {
		submittedHtml = editor.innerHTML;
	}

	function format(command: string, value?: string) {
		editor.focus();
		document.execCommand(command, false, value);
		updateValue();
	}
</script>

<div class="editor-field">
	<span class="field-label" id={`${name}-label`}>{label}</span>
	{#if help}<p class="field-help" id={`${name}-help`}>{help}</p>{/if}
	<div class="toolbar" role="group" aria-label={toolbarLabel}>
		<button
			type="button"
			onpointerdown={(event) => event.preventDefault()}
			onclick={() => format('bold')}
		>
			{c.bold}
		</button>
		<button
			type="button"
			onpointerdown={(event) => event.preventDefault()}
			onclick={() => format('italic')}
		>
			{c.italic}
		</button>
		<button
			type="button"
			onpointerdown={(event) => event.preventDefault()}
			onclick={() => format('formatBlock', 'h2')}
		>
			{c.heading}
		</button>
		<button
			type="button"
			onpointerdown={(event) => event.preventDefault()}
			onclick={() => format('insertUnorderedList')}
		>
			{c.bulletList}
		</button>
		<button
			type="button"
			onpointerdown={(event) => event.preventDefault()}
			onclick={() => format('insertOrderedList')}
		>
			{c.orderedList}
		</button>
	</div>
	<!-- eslint-disable svelte/no-at-html-tags -->
	<div
		bind:this={editor}
		class="rich-editor"
		contenteditable="true"
		role="textbox"
		aria-multiline="true"
		aria-labelledby={`${name}-label`}
		aria-describedby={help ? `${name}-help` : undefined}
		oninput={updateValue}
	>
		{@html html}
	</div>
	<!-- eslint-enable svelte/no-at-html-tags -->
	<input type="hidden" {name} value={submittedHtml ?? html} />
</div>

<style>
	.editor-field {
		display: grid;
		gap: 0.5rem;
	}

	.field-label {
		font-weight: 700;
	}

	.field-help {
		margin: 0;
		color: var(--color-muted-text);
		font-size: 0.95rem;
		line-height: 1.5;
	}

	.toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.toolbar button {
		min-height: 3rem;
		padding: 0.55rem 0.8rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
		color: var(--color-text);
		font: inherit;
		cursor: pointer;
	}

	.rich-editor {
		min-height: 16rem;
		padding: 0.85rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: white;
		line-height: 1.65;
		overflow-wrap: anywhere;
	}

	.rich-editor:focus-visible,
	button:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 3px;
	}

	.rich-editor :global(p:first-child) {
		margin-top: 0;
	}

	.rich-editor :global(p:last-child) {
		margin-bottom: 0;
	}
</style>

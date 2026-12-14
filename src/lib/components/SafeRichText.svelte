<script lang="ts">
	import { formatRichText } from '#lib/rich-text.js';
	import type { Json } from '#lib/types/database.js';

	let { document }: { document: Json } = $props();
</script>

<!-- The serializer validates every node and escapes text before returning its allowlisted markup. -->
<!-- eslint-disable svelte/no-at-html-tags -->
<div class="rich-text">{@html formatRichText(document)}</div>

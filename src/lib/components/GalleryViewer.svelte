<script lang="ts">
	import { id } from '#lib/i18n/id.js';
	import type { PublicGalleryItem, PublicMedia } from '#lib/server/public-data.js';

	let { items, media }: { items: PublicGalleryItem[]; media: Record<string, PublicMedia> } =
		$props();
	let dialog = $state<HTMLDialogElement>();
	let currentIndex = $state<number | null>(null);
	let visibleItems = $derived(items.filter((item) => media[item.media_id]));
	let currentItem = $derived(currentIndex === null ? null : (visibleItems[currentIndex] ?? null));

	function openViewer(index: number) {
		currentIndex = index;
		dialog?.showModal();
	}

	function closeViewer() {
		dialog?.close();
		currentIndex = null;
	}

	function moveImage(direction: number) {
		if (currentIndex === null || visibleItems.length === 0) return;
		currentIndex = (currentIndex + direction + visibleItems.length) % visibleItems.length;
	}
</script>

{#if visibleItems.length > 0}
	<div class="gallery-grid">
		{#each visibleItems as item, index (item.id)}
			{@const image = media[item.media_id]}
			{#if image}
				<button
					class="gallery-item"
					type="button"
					aria-label={`${id.public.openImage}: ${item.title}`}
					onclick={() => openViewer(index)}
				>
					<img src={image.url} alt={image.alt_text} loading="lazy" />
					<span>{item.caption || item.title}</span>
				</button>
			{/if}
		{/each}
	</div>

	<dialog
		bind:this={dialog}
		class="viewer-panel"
		aria-label={id.public.album}
		onclose={() => (currentIndex = null)}
	>
		{#if currentItem}
			<div class="viewer-controls">
				<button type="button" onclick={() => moveImage(-1)}>{id.public.previousImage}</button>
				<button type="button" onclick={closeViewer}>{id.public.closeViewer}</button>
				<button type="button" onclick={() => moveImage(1)}>{id.public.nextImage}</button>
			</div>
			{@const image = media[currentItem.media_id]}
			{#if image}
				<img src={image.url} alt={image.alt_text} />
			{/if}
			<p>{currentItem.caption || currentItem.title}</p>
		{/if}
	</dialog>
{:else}
	<p class="empty-state">{id.public.empty}</p>
{/if}

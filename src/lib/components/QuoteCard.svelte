<script lang="ts">
	import { id } from '#lib/i18n/id.js';
	import type { PublicQuote } from '#lib/server/public-data.js';

	let { quote }: { quote: PublicQuote | null } = $props();
	let canvas = $state<HTMLCanvasElement>();

	function downloadQuoteCard() {
		if (!quote || !canvas) return;
		const context = canvas.getContext('2d');
		if (!context) return;

		canvas.width = 1200;
		canvas.height = 630;
		const tokens = getComputedStyle(canvas);
		context.fillStyle = tokens.getPropertyValue('--color-background').trim() || '#F8FBFD';
		context.fillRect(0, 0, canvas.width, canvas.height);
		context.fillStyle = tokens.getPropertyValue('--color-primary').trim() || '#14618F';
		context.fillRect(0, 0, 18, canvas.height);
		context.fillStyle = tokens.getPropertyValue('--color-text').trim() || '#14283D';
		context.font = '44px Fraunces, Georgia, serif';
		context.textBaseline = 'top';

		const quoteLines = wrapText(context, `“${quote.quote_text}”`, 1020);
		const lineHeight = 62;
		const displayedLines = quoteLines.length > 6 ? [...quoteLines.slice(0, 5), '...'] : quoteLines;
		const quoteHeight = displayedLines.length * lineHeight;
		let y = Math.max(90, (canvas.height - quoteHeight - 130) / 2);
		for (const line of displayedLines) {
			context.fillText(line, 88, y, 1020);
			y += lineHeight;
		}

		context.fillStyle = tokens.getPropertyValue('--color-muted-text').trim() || '#42586B';
		context.font = '26px Arial, sans-serif';
		context.fillText(
			`${quote.source_work} ${quote.source_reference} | ${quote.translator} | ${quote.license_label}`,
			88,
			Math.min(canvas.height - 70, y + 34),
			1020
		);

		const download = document.createElement('a');
		download.download = `kutipan-dhammapada-${quote.display_date}.png`;
		download.href = canvas.toDataURL('image/png');
		download.click();
	}

	function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
		const words = text.split(/\s+/);
		const lines: string[] = [];
		let line = '';
		for (const word of words) {
			const candidate = line ? `${line} ${word}` : word;
			if (line && context.measureText(candidate).width > maxWidth) {
				lines.push(line);
				line = word;
			} else {
				line = candidate;
			}
		}
		if (line) lines.push(line);
		return lines;
	}
</script>

<section class="page-section">
	<div class="page-width">
		<h2>{id.public.todaysDhamma}</h2>
		{#if quote}
			<div class="quote-panel">
				<p class="quote-text">{quote.quote_text}</p>
				<p class="quote-credit">
					{quote.source_work}
					{quote.source_reference}. {quote.translator}. {quote.license_label}.
				</p>
				<button class="secondary-button" type="button" onclick={downloadQuoteCard}>
					{id.public.quoteCardDownload}
				</button>
				<canvas
					bind:this={canvas}
					class="quote-canvas"
					width="1200"
					height="630"
					aria-label={`${quote.quote_text}. ${quote.source_work} ${quote.source_reference}. ${quote.translator}.`}
				>
					{quote.quote_text}
				</canvas>
			</div>
		{:else}
			<p class="empty-state">{id.public.quoteUnavailable}</p>
		{/if}
	</div>
</section>

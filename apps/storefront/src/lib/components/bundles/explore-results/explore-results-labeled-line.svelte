<!--
	One of a business's counted lines, the title of one of its card's rows: its word in emerald
	(--row-title, Joe 2026-11-30), then the counts, e.g. "Offers: 4 pickup · 3 delivery" (Joe,
	2026-11-27).
-->
<script lang="ts">
	import type { LabeledLine } from './explore-results-lines.ts';

	let { line }: { line: NonNullable<LabeledLine> } = $props();
</script>

<p data-slot="explore-results-line" class="text-sidebar-foreground/85">
	<span class="font-medium text-row-title">{line.label}:</span>
	{line.text}
</p>

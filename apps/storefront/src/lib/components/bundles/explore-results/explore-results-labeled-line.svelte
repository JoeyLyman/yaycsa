<!--
	One of a business's counted lines: its word, dimmer, then the counts, e.g. "Offers: 4 pickup
	· 3 delivery" (Joe, 2026-11-27). On cards, and above a business sheet's Sales and Purchases
	lists (Joe, 2026-11-28).
-->
<script lang="ts">
	import type { LabeledLine } from './explore-results-lines.ts';

	let { line }: { line: NonNullable<LabeledLine> } = $props();
</script>

<p data-slot="explore-results-line" class="text-sidebar-foreground/85">
	<span class="text-muted-foreground">{line.label}:</span>
	{line.text}
</p>

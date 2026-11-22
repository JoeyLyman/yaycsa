<!--
	PaneHeader: the title row at the top of every column (primary sidebar, secondary panel,
	page). All three use it, so their titles and buttons sit on the same line and look the
	same: a 48px row, the title 16px in from the edge, icon buttons 8px from the edge.

	The 48px height and 8px padding also fit the collapsed sidebar's 48px icon rail, where
	only the button shows.

	Slots:
	- children: the title (brand, panel name, page name). Pass the element that fits
	  (span, h1, h2); it inherits the font, size and weight from here.
	- actions:  optional buttons on the right, e.g. the sidebar toggle or a ✕.
	  Use ghost icon buttons (`variant="ghost" size="icon"`) so they match.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/components/utils.ts';

	let {
		titleClass,
		children,
		actions
	}: {
		/** Extra classes for the title wrapper, e.g. to hide it when the sidebar collapses. */
		titleClass?: string;
		children: Snippet;
		actions?: Snippet;
	} = $props();
</script>

<div data-slot="pane-header" class="flex h-12 shrink-0 items-center justify-between gap-2 px-2">
	<div
		data-slot="pane-header-title"
		class={cn('min-w-0 truncate ps-2 font-heading text-lg font-bold', titleClass)}
	>
		{@render children()}
	</div>
	{#if actions}
		<div class="flex shrink-0 items-center gap-1">
			{@render actions()}
		</div>
	{/if}
</div>

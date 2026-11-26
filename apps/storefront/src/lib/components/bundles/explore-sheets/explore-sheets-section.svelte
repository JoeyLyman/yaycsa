<!--
	A titled section of a sheet ("Pick up", "Find its food at"). `tone` puts a dot in the
	pins' color before the title, so the list and its pins on the map read as one.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { sheetPinTones, type SheetPinTone } from './explore-sheets-pins.ts';

	let {
		title,
		tone,
		children
	}: {
		title: string;
		/** The color of this section's pins, if it has any. */
		tone?: SheetPinTone;
		children: Snippet;
	} = $props();
</script>

<section class="flex flex-col gap-1">
	<h3 class="flex items-center gap-2 font-heading text-base font-bold text-sidebar-foreground">
		{#if tone}
			<span
				aria-hidden="true"
				class="size-2.5 shrink-0 rounded-full ring-2 ring-white"
				style:background-color="var({sheetPinTones[tone]})"
			></span>
		{/if}
		{title}
	</h3>
	{@render children()}
</section>

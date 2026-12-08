<!--
	A titled section of a sheet ("Sellers here"). The title is text, or a snippet when part of
	it is a name that keeps its capitals. Its cards sit 16px apart, like the list's (Joe,
	2026-12-01). No pin-color dot by the title: its cards' pins each have their kind's color.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		children
	}: {
		title: string | Snippet;
		children: Snippet;
	} = $props();
</script>

<section class="flex flex-col gap-4">
	<h3 class="flex items-center gap-2 font-heading text-base font-bold text-sidebar-foreground">
		{#if typeof title === 'string'}{title}{:else}<span>{@render title()}</span>{/if}
	</h3>
	{@render children()}
</section>

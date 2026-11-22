<!--
	Stand-in for a tab's page until Joe sketches it: a heading and a line saying what the
	page is. No secondary panel (Explore, the one page with a panel, has its own
	placeholder). Delete this once no page uses it.
-->
<script lang="ts">
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';

	let {
		title
	}: {
		/** The tab's name, e.g. "Cart": the page heading and the browser tab's title. */
		title: string;
	} = $props();
</script>

<svelte:head>
	<title>{title} · yaycsa</title>
</svelte:head>

<PaneHeader>
	<h1 class="truncate">{title}</h1>
</PaneHeader>
<div class="px-4 pb-4 text-sm">
	<p class="text-muted-foreground">The {title} page goes here.</p>
</div>

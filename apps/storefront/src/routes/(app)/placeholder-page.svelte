<!--
	Stand-in for a tab's page until Joe sketches it: a secondary panel and a page area, each
	saying what it is. Every tab under (app) uses it for now. Delete it once no page does.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';
	import { SidePanel } from '#lib/components/layouts/side-panel/index.ts';

	let {
		title,
		children
	}: {
		/** The tab's name, e.g. "Cart": the panel's title, the page heading and the browser tab. */
		title: string;
		/** Optional extra content under the page's placeholder text. */
		children?: Snippet;
	} = $props();
</script>

<svelte:head>
	<title>{title} · yaycsa</title>
</svelte:head>

<SidePanel {title}>
	{#snippet panel()}
		<p class="text-muted-foreground">The {title} panel's content goes here.</p>
	{/snippet}

	<PaneHeader>
		<h1 class="truncate">{title}</h1>
	</PaneHeader>
	<div class="flex flex-col items-start gap-3 px-4 pb-4 text-sm">
		<p class="text-muted-foreground">The {title} page goes here.</p>
		{@render children?.()}
	</div>
</SidePanel>

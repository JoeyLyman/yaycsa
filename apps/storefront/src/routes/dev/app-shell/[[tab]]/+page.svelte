<!--
	Placeholder page for the app-shell preview: shows which tab you're on and lets you
	open and close the secondary panel.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';
	import { SidePanel } from '#lib/components/layouts/side-panel/index.ts';
	import { previewTabs } from '../preview-tabs.ts';

	/**
	 * Label of the tab this placeholder stands for, from the URL (/dev/app-shell/offers →
	 * "Offers"). Falls back to the first tab when the URL has no tab.
	 */
	const tabLabel = $derived(
		previewTabs.find((tab) => tab.href.endsWith(`/${page.params.tab}`))?.label ??
			previewTabs[0].label
	);

	/** Whether the secondary panel is open. Starts open so both sidebars show; ✕ closes it. */
	let panelOpen = $state(true);
</script>

<SidePanel bind:open={panelOpen} title="Panel">
	{#snippet panel()}
		<p class="text-muted-foreground">Secondary sidebar content goes here.</p>
	{/snippet}

	<PaneHeader>
		<h1 class="truncate">{tabLabel}</h1>
	</PaneHeader>
	<div class="flex flex-col items-start gap-3 px-4 pb-4 text-sm">
		<p class="text-muted-foreground">Placeholder page.</p>
		{#if !panelOpen}
			<Button variant="outline" onclick={() => (panelOpen = true)}>Open panel</Button>
		{/if}
	</div>
</SidePanel>

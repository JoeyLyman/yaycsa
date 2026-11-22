<!--
	SidePanel: the secondary sidebar that opens and closes, like Apple Maps' "Search" panel.
	It sits at the left edge of the page area (right of the primary sidebar), with a title,
	a ✕ close button, and a body that scrolls on its own. The page content goes beside it.

	Wide (md and up): a fixed-width, full-height column; the page fills the rest.
	Narrow: for now the open panel covers the screen, closed with ✕. The phone version
	hasn't been sketched yet, so this is a placeholder.

	Slots:
	- panel:    what's inside the panel
	- children: the page content beside it
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import XIcon from 'phosphor-svelte/lib/XIcon';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';

	let {
		open = $bindable(false),
		title,
		panel,
		children
	}: {
		/** Whether the panel is showing. ✕ sets it to false; the page decides what opens it. */
		open?: boolean;
		/** Heading at the top of the panel, e.g. "Search". Also its accessible name. */
		title: string;
		panel: Snippet;
		children: Snippet;
	} = $props();
</script>

<div class="flex min-h-svh">
	{#if open}
		<aside
			aria-label={title}
			class="fixed inset-0 z-40 flex flex-col bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:z-auto md:h-svh md:w-[26rem] md:shrink-0 md:self-start md:border-e"
		>
			<div class="flex items-center justify-between gap-2 p-4">
				<h2 class="truncate text-xl font-semibold">{title}</h2>
				<Button
					variant="secondary"
					size="icon"
					class="shrink-0 rounded-full"
					aria-label="Close {title}"
					onclick={() => (open = false)}
				>
					<XIcon />
				</Button>
			</div>
			<div class="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
				{@render panel()}
			</div>
		</aside>
	{/if}
	<div class="min-w-0 flex-1">
		{@render children()}
	</div>
</div>

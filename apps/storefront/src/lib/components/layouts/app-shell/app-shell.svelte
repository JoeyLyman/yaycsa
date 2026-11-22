<!--
	AppShell: the outermost frame of every page that has navigation (modeled on Apple Maps).

	Wide (md, 768px and up): a primary sidebar on the left with the brand, a collapse
	toggle and the nav, and no top bar. The sidebar collapses to an icon rail with the
	toggle (or Cmd/Ctrl+B) and expands again the same way. shadcn's Sidebar remembers the
	state in the "sidebar_state" cookie; pass it back in as `sidebarOpen` from a server
	load so a reload renders the same state without a flash.

	Narrow: the primary sidebar is hidden. On phones, navigation moves to a bottom tab
	bar (not built yet: the next piece).

	Slots:
	- brand:    the name/logo at the top of the sidebar (hidden when collapsed)
	- nav:      the sidebar's nav sections, e.g. a SidebarNav with the mode's tabs
	- children: the page
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Sidebar from '#lib/components/bits-shadcn/sidebar/index.ts';
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';

	let {
		sidebarOpen = true,
		brand,
		nav,
		children
	}: {
		/**
		 * Whether the primary sidebar starts expanded (true) or collapsed to icons (false).
		 * Read from the "sidebar_state" cookie on the server; defaults to expanded.
		 */
		sidebarOpen?: boolean;
		brand: Snippet;
		nav: Snippet;
		children: Snippet;
	} = $props();
</script>

<!-- Width roughly matches Apple Maps' primary sidebar (~205px); collapsed, it's shadcn's 3rem rail. -->
<Sidebar.Provider open={sidebarOpen} style="--sidebar-width: 13rem;">
	<Sidebar.Root collapsible="icon">
		<!-- PaneHeader brings its own padding, so the shadcn header's p-2 is dropped. -->
		<Sidebar.Header class="p-0">
			<PaneHeader titleClass="group-data-[collapsible=icon]:hidden">
				{@render brand()}
				{#snippet actions()}
					<!-- size-8 matches PaneHeader's other icon buttons and the collapsed nav icons -->
					<Sidebar.Trigger class="size-8" />
				{/snippet}
			</PaneHeader>
		</Sidebar.Header>
		<Sidebar.Content>
			{@render nav()}
		</Sidebar.Content>
	</Sidebar.Root>
	<Sidebar.Inset>
		{@render children()}
	</Sidebar.Inset>
</Sidebar.Provider>

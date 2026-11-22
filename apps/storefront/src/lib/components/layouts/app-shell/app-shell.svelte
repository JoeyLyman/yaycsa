<!--
	AppShell: the outermost frame of every page that has navigation (modeled on Apple Maps).

	Wide (md, 768px and up): a primary sidebar on the left with the brand, a collapse
	toggle and the nav, and no top bar. The sidebar collapses to an icon rail with the
	toggle (or Cmd/Ctrl+B) and expands again the same way. shadcn's Sidebar remembers the
	state in the "sidebar_state" cookie; pass it back in as `sidebarOpen` from a server
	load so a reload renders the same state without a flash.

	Narrow: no sidebar. The nav floats at the bottom of the screen instead (`bottomNav`),
	over the page.

	The shell also owns the secondary panel's open/closed state (see app-shell-panel.svelte.ts):
	the nav toggles it with `usePanel()`, and each page's SidePanel shows it.

	Slots:
	- brand:     the name/logo at the top of the sidebar (hidden when collapsed)
	- nav:       the sidebar's contents under the header, e.g. the mode's tabs (and later,
	             filters below them). Wide only.
	- bottomNav: the floating nav at the bottom of the screen. Narrow only.
	- children:  the page
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Sidebar from '#lib/components/bits-shadcn/sidebar/index.ts';
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';
	import { PanelState, setPanel } from './app-shell-panel.svelte.ts';

	let {
		sidebarOpen = true,
		brand,
		nav,
		bottomNav,
		children
	}: {
		/**
		 * Whether the primary sidebar starts expanded (true) or collapsed to icons (false).
		 * Read from the "sidebar_state" cookie on the server; defaults to expanded.
		 */
		sidebarOpen?: boolean;
		brand: Snippet;
		nav: Snippet;
		bottomNav: Snippet;
		children: Snippet;
	} = $props();

	/** The secondary panel's open/closed state, shared with the nav and the pages' SidePanels. */
	setPanel(new PanelState());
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
	<!-- On narrow screens, room at the bottom so the floating nav doesn't cover the end of the page. -->
	<Sidebar.Inset class="max-md:pb-24">
		{@render children()}
	</Sidebar.Inset>

	<!--
		Narrow only: the floating nav, centered near the bottom edge (above the iPhone home
		indicator). The full-width strip lets clicks through; only the nav itself catches them.
		z-50 keeps it above the narrow full-screen panel, so you can always switch tabs.
	-->
	<div
		class="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(--spacing(4),env(safe-area-inset-bottom))] md:hidden"
	>
		<div class="pointer-events-auto max-w-full">
			{@render bottomNav()}
		</div>
	</div>
</Sidebar.Provider>

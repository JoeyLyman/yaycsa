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

	/**
	 * The secondary panel's open/closed state, shared with the nav and the pages' SidePanels.
	 * Its `sheetsOpen` also tells the sidebar to hide under a page's sheets (wide).
	 */
	const panelState = new PanelState();
	setPanel(panelState);
</script>

<!--
	--sidebar-width roughly matches Apple Maps' primary sidebar (~205px); collapsed, it's
	shadcn's 3rem rail.
	--bottom-nav-space (narrow only): how much of the bottom of the screen the floating nav
	takes, from the screen edge to its top: the 66px pill (56px buttons + padding + border)
	plus the gap under it (16px, or the iPhone home-indicator area if that's bigger). Pages
	and the bottom sheet use it to keep clear of the nav.
-->
<Sidebar.Provider
	open={sidebarOpen}
	style="--sidebar-width: 13rem; --bottom-nav-space: calc(4.125rem + max(1rem, env(safe-area-inset-bottom)));"
>
	<!--
		backdrop-blur: the sidebar is a little see-through (the theme's --sidebar), and slides
		over a page's background (Explore's map), which shows through it blurred.

		Wide, while a page's sheets are open (panelState.sheetsOpen): they lie over the sidebar
		(Joe, 2026-12-19), so it hides, once they've slid over it (visibility waits out the
		200ms transition), and shows again at once when the last one goes. Hidden, it's out of
		the tab order too. It keeps its expanded or collapsed state. The transition list repeats
		shadcn's own (left, right, width) and adds visibility.
	-->
	<Sidebar.Root
		collapsible="icon"
		data-sheets-open={panelState.sheetsOpen || undefined}
		class={[
			'backdrop-blur-xl md:transition-[left,right,width,visibility]',
			panelState.sheetsOpen && 'md:invisible'
		]}
	>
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
	<Sidebar.Inset class="max-md:pb-[calc(var(--bottom-nav-space)+1rem)]">
		{@render children()}
	</Sidebar.Inset>

	<!--
		Narrow only: the floating nav, centered near the bottom edge (above the iPhone home
		indicator). It spans the screen minus 16px gutters, up to 28rem, so it grows a bit on
		bigger phones. The full-width strip lets clicks through; only the nav catches them.
		z-50 keeps it above a page's bottom sheet, so you can always switch tabs.
	-->
	<div
		class="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(--spacing(4),env(safe-area-inset-bottom))] md:hidden"
	>
		<div class="pointer-events-auto flex w-full max-w-md justify-center">
			{@render bottomNav()}
		</div>
	</div>
</Sidebar.Provider>

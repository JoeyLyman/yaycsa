<!--
	SidePanel: the frame for a page that has a secondary panel (Apple Maps style), e.g.
	Explore. The panel's nav item must be marked `hasPanel`, so the nav shows its chevron.

	Its state comes from the shell (`usePanel()`), so it stays as you left it when you move
	between pages. There's no close button in the panel itself. Must be rendered inside
	AppShell.

	Wide (md and up): a full-height column between the primary sidebar and the page. The
	nav opens and closes it (click the current tab, or the chevron on it). It slides out
	from behind the primary sidebar, with the same 200ms width animation the primary
	sidebar uses to collapse. Starts open.

	Narrow: a bottom sheet over the page, with two heights:
	- peek: just the drag handle and the summary line, a little above the floating nav;
	- expanded: the full screen height, minus the top bar if the page has one.
	Starts peeking, so the page (Explore's map) shows first. Switch by dragging the handle
	(finger or mouse), tapping it, tapping the current tab, or pulling the list down while
	it's scrolled to the top.

	Slots:
	- panel:    what's inside the panel / sheet
	- panelTop: optional row under the wide panel's title, above the list (e.g. search)
	- summary:  optional one-liner on the sheet's handle, e.g. "32 farms · 13 restaurants"
	            (narrow only; the title shows if there's none)
	- topBar:   optional bar floating at the top of the screen, e.g. search (narrow only);
	            the expanded sheet stops just below it
	- background: optional content that fills the whole screen behind everything, e.g.
	            Explore's map. Wide: the primary sidebar and the panel slide over it
	            (both are a little see-through), so it never moves when they open or
	            close. Narrow: behind the top bar, the sheet and the nav. It's told how much
	            of it those cover (--background-inset-top / -bottom / -left).
	- layers:   optional sheets stacked on top of the panel (e.g. a business opened from
	            Explore's list): SidePanelLayer components. Wide: each slides in from the
	            screen's left edge, over the primary sidebar and the panel, as wide as both
	            together (--layer-width, 41rem), whether they're open or not (Joe,
	            2026-12-19). The panel keeps its open or closed state under them. Narrow: each
	            is its own bottom sheet over this one. Pass `covered` while any are open, so
	            the panel (and, wide, the primary sidebar) under them hides once they've slid in.
	- children: the page content: beside the panel (wide) or behind the sheet (narrow).
	            With a background, it comes after the background, so keep it out of the
	            flow (e.g. a screen-reader-only heading) or position it over the background.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useSidebar } from '#lib/components/bits-shadcn/sidebar/index.ts';
	import { IsMobile } from '#lib/components/hooks/is-mobile.svelte.ts';
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';
	import { usePanel } from '#lib/components/layouts/app-shell/index.ts';
	import { SheetDrag, SNAP_DISTANCE } from './side-panel-sheet-drag.svelte.ts';

	let {
		title,
		covered = false,
		panel,
		panelTop,
		summary,
		topBar,
		background,
		layers,
		children
	}: {
		/** The panel's name, e.g. "Explore": its heading (wide) and accessible name. */
		title: string;
		/**
		 * True while a layer (`layers`) is open on top of the panel. The panel then hides
		 * (once the layer has slid over it), so a see-through layer doesn't show it through, and
		 * so does the primary sidebar on a wide screen (AppShell, through panelState.sheetsOpen).
		 */
		covered?: boolean;
		panel: Snippet;
		panelTop?: Snippet;
		summary?: Snippet;
		topBar?: Snippet;
		background?: Snippet;
		layers?: Snippet;
		children: Snippet;
	} = $props();

	/** The shell's shared panel state: `open` (wide side panel) and `sheetExpanded` (narrow sheet). */
	const panelState = usePanel();

	/**
	 * The narrow sheet's drag gestures, and how far it's being dragged right now. Two
	 * heights: dragging past SNAP_DISTANCE switches; a tap on the handle toggles.
	 */
	const drag = new SheetDrag({
		get atPeek() {
			return !panelState.sheetExpanded;
		},
		release(distance) {
			if (panelState.sheetExpanded && distance > SNAP_DISTANCE) panelState.collapseSheet();
			else if (!panelState.sheetExpanded && distance < -SNAP_DISTANCE) panelState.expandSheet();
		},
		tap() {
			panelState.toggleSheet();
		}
	});

	/**
	 * Tell the shell while layers are open, so the primary sidebar hides under them (wide).
	 * Cleared again when this page goes, so a page without sheets shows the sidebar.
	 */
	$effect(() => {
		panelState.sheetsOpen = covered;
		return () => {
			panelState.sheetsOpen = false;
		};
	});

	/** The shell's primary sidebar (shadcn): `state` is "expanded" or "collapsed" to icons. */
	const sidebar = useSidebar();

	/**
	 * Wide screens: how much of the screen's left side is covered, as a CSS length: while
	 * layers are open, their width (they lie over the sidebars); otherwise the primary
	 * sidebar (full or icon width) plus this panel while it's open. The background uses it to
	 * know what part of it you can see.
	 */
	const coveredLeft = $derived(
		covered
			? 'var(--layer-width)'
			: `calc(${sidebar.state === 'collapsed' ? 'var(--sidebar-width-icon)' : 'var(--sidebar-width)'} + ${panelState.open ? 'var(--panel-width)' : '0px'})`
	);

	/**
	 * True below the md breakpoint, where the panel is a bottom sheet. Only used for
	 * accessibility (`inert`), never for layout, which is all CSS. False on the server.
	 */
	const isMobile = new IsMobile();

	/**
	 * True when the content is out of view: the wide panel is closed, or the narrow sheet
	 * is only peeking. It's then `inert`: hidden from screen readers and out of the tab order.
	 */
	const contentHidden = $derived(isMobile.current ? !panelState.sheetExpanded : !panelState.open);

	/** The element that slides (wide: animates its width; narrow: moves up and down). */
	let wrapper = $state<HTMLDivElement>();

	/**
	 * Just before the panel opens (or the sheet expands), measure the wrapper. That makes
	 * the browser lay out the closed state first, so it animates the change. Without it, a
	 * panel that opens on a page that has only just appeared (the nav opens it right after
	 * moving to Explore) would pop open with no slide, because the browser never saw it closed.
	 */
	$effect.pre(() => {
		const opening = panelState.open || panelState.sheetExpanded;
		if (opening && wrapper) wrapper.getBoundingClientRect();
	});

	/**
	 * The sheet's distance down from fully expanded, as a CSS length: 0 when expanded, the
	 * full travel (expanded height minus peek height) when peeking, plus the drag in
	 * progress, and never past either end.
	 */
	const sheetOffset = $derived(
		`clamp(0px, calc(${panelState.sheetExpanded ? '0px' : 'var(--sheet-travel)'} + ${drag.distance ?? 0}px), var(--sheet-travel))`
	);
</script>

<!--
	Sizes, as CSS variables:
	- panel-width: the wide panel's width (the first version's 26rem, made a bit wider).
	- layer-width: a wide layer's width: the primary sidebar's full width plus the panel's
	  (13rem + 28rem = 41rem), so with both open the map shows as much as before it opened.
	- top-bar-height: room at the top of a narrow screen for the page's top bar (16px top
	  padding, or 8px below the notch, whichever is lower, + 40px bar + 16px gap), or just
	  the padding if there's no top bar. The expanded sheet starts below it, so the gap under
	  the bar matches the 16px margin above it (Joe, 2026-11-22). FullScreenOverlay puts its
	  top bar at the same spot, so a search bar seems to stay put when it opens.
	- sheet-height: the expanded sheet's height.
	- sheet-peek: how much of the peeking sheet shows: the floating nav's space (from
	  AppShell), an 8px gap, and the 56px handle row.
	- sheet-travel: how far the sheet moves between its two heights.
-->
<div
	class="flex min-h-svh"
	style:--panel-width="28rem"
	style:--layer-width="calc(var(--sidebar-width) + var(--panel-width))"
	style:--top-bar-height={topBar
		? 'calc(max(1rem, calc(env(safe-area-inset-top) + 0.5rem)) + 3.5rem)'
		: 'max(1rem, calc(env(safe-area-inset-top) + 0.5rem))'}
	style:--sheet-height="calc(100svh - var(--top-bar-height))"
	style:--sheet-peek="calc(var(--bottom-nav-space, 0px) + 4rem)"
	style:--sheet-travel="calc(var(--sheet-height) - var(--sheet-peek))"
>
	<!-- Narrow only: the page's top bar (e.g. search), floating over the page. -->
	{#if topBar}
		<div
			class="fixed inset-x-0 top-0 z-30 h-(--top-bar-height) px-4 pt-[max(1rem,calc(env(safe-area-inset-top)+0.5rem))] md:hidden"
		>
			{@render topBar()}
		</div>
	{/if}

	<!--
		The panel stays mounted when closed, so it can animate and keeps its scroll position.

		Wide: this wrapper's width animates between 0 and the panel width, clipping the panel,
		which is pinned to the wrapper's right edge: so the panel's right edge appears first
		and it seems to slide out from behind the primary sidebar. When closed it's `inert`.

		Narrow: this wrapper is fixed to the bottom of the screen at the expanded sheet's height,
		and lets clicks through to the map (pointer-events-none). The sheet inside it (the
		aside) is moved down by sheetOffset. The floating nav (z-50) stays on top.

		Wide, z-5: above the page's background (e.g. the map), below the primary sidebar (z-10).

		No animation for people who turn on "reduce motion" (motion-safe).
	-->
	<div
		bind:this={wrapper}
		data-slot="side-panel"
		data-state={panelState.open ? 'open' : 'closed'}
		data-sheet={panelState.sheetExpanded ? 'expanded' : 'peek'}
		inert={!isMobile.current && !panelState.open}
		style:--sheet-offset={sheetOffset}
		class={[
			'max-md:pointer-events-none max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:h-(--sheet-height)',
			'md:sticky md:top-0 md:z-5 md:flex md:h-svh md:w-0 md:shrink-0 md:justify-end md:self-start md:overflow-hidden md:duration-200 md:ease-linear md:data-[state=open]:w-(--panel-width) md:motion-safe:transition-[width]'
		]}
	>
		<!--
			bg-sidebar is a little see-through (the theme's --sidebar color), and backdrop-blur
			softens whatever is behind it (e.g. the map), like Apple Maps.

			Covered by a layer: hidden, but only once the layer has slid over it (visibility
			waits out the 300ms transition), and shown again at once when the layer goes.

			Wide, also hidden while the panel is closed (once it has slid shut).
		-->
		<aside
			aria-label={title}
			data-covered={covered || undefined}
			class={[
				'flex h-full w-full flex-col bg-sidebar text-sidebar-foreground backdrop-blur-xl max-md:pointer-events-auto max-md:translate-y-(--sheet-offset) max-md:rounded-t-3xl max-md:border-t max-md:shadow-[0_-4px_16px_rgb(0_0_0/0.08)] max-md:ease-out md:w-(--panel-width) md:shrink-0 md:border-e',
				drag.distance === null
					? 'max-md:motion-safe:transition-[translate,visibility] max-md:motion-safe:duration-300'
					: 'motion-safe:transition-[visibility] motion-safe:duration-300',
				'md:motion-safe:transition-[visibility] md:motion-safe:duration-300',
				covered && 'invisible',
				!panelState.open && 'md:invisible'
			]}
		>
			<!--
				Wide: the title row, lined up with the sidebar's and the page's header rows, then
				the page's own row if it has one (e.g. search), with the same 16px side gutters as
				the list below. On a narrow screen the handle row below takes their place.
			-->
			<div class="max-md:hidden">
				<PaneHeader>
					<h2 class="truncate">{title}</h2>
				</PaneHeader>
				{#if panelTop}
					<div data-slot="side-panel-top" class="px-4 pb-3">
						{@render panelTop()}
					</div>
				{/if}
			</div>

			<!--
				Narrow: the handle row. Drag it (touch-none: the browser doesn't scroll instead),
				or tap/click/press Enter to switch between the two heights.
			-->
			<button
				type="button"
				aria-expanded={panelState.sheetExpanded}
				class="flex h-14 w-full shrink-0 cursor-grab touch-none flex-col items-center gap-2 pt-2 select-none active:cursor-grabbing md:hidden"
				{...drag.handle}
			>
				<span aria-hidden="true" class="h-1 w-10 rounded-full bg-muted-foreground/30"></span>
				<span class="text-sm font-medium">
					{#if summary}
						{@render summary()}
					{:else}
						{title}
					{/if}
				</span>
			</button>

			<!--
				The content (the list). Out of reach while hidden. On a narrow screen it's also
				invisible while the sheet peeks, so it doesn't show around the floating nav under
				the handle; it stays visible during a drag, and while sliding down (visibility is
				animated too, so it only switches off once the sheet is down).
				overscroll-contain: scrolling past its ends doesn't scroll the page behind.
			-->
			<div
				data-slot="side-panel-content"
				inert={contentHidden}
				{@attach drag.pullDown}
				class={[
					'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 text-sm max-md:pb-[calc(var(--bottom-nav-space)+1rem)] max-md:duration-300 max-md:motion-safe:transition-[visibility]',
					!panelState.sheetExpanded && drag.distance === null && 'max-md:invisible'
				]}
			>
				{@render panel()}
			</div>
		</aside>
	</div>

	<!--
		The layers' box. It lets clicks through (pointer-events-none) where no layer is; each
		layer catches its own.

		Narrow: the same box as the panel's wrapper (fixed to the bottom at the expanded sheet's
		height, z-40), and after it, so each layer is its own bottom sheet over the panel's. The
		box must not move: a moved (transformed) box would drag along the layers' positioning.

		Wide: the screen's left edge, full height, --layer-width wide, z-20: over the primary
		sidebar (z-10) and the panel (z-5), whatever they're doing (Joe, 2026-12-19).
	-->
	{#if layers}
		<div
			data-slot="side-panel-layers"
			class="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-(--sheet-height) md:top-0 md:right-auto md:z-20 md:h-svh md:w-(--layer-width)"
		>
			{@render layers()}
		</div>
	{/if}

	<div class={['min-w-0 flex-1', topBar && 'max-md:pt-(--top-bar-height)']}>
		<!--
			The background fills the whole screen, fixed behind everything: the primary
			sidebar (z-10), the panel (z-5), and on a narrow screen the top bar, sheet and nav.
			So the sidebars slide over it and it never moves. It's told what's covered:
			- wide: the sidebars on the left (coveredLeft);
			- narrow: the top bar at the top, the peeking sheet (with the nav in it) at the bottom.
		-->
		{#if background}
			<div
				data-slot="side-panel-background"
				style:--covered-left={coveredLeft}
				class="fixed inset-0 max-md:[--background-inset-bottom:var(--sheet-peek)] max-md:[--background-inset-top:var(--top-bar-height)] md:[--background-inset-left:var(--covered-left)]"
			>
				{@render background()}
			</div>
		{/if}
		{@render children()}
	</div>
</div>

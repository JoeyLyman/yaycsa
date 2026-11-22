<!--
	SidePanel: the frame for a page that has a secondary panel (Apple Maps style), e.g.
	Explore. The panel's nav item must be marked `hasPanel`, so the nav shows its chevron.

	Open/closed comes from the shell (`usePanel()`): the nav toggles it (click the current
	tab, or the chevron on it); there's no close button in the panel itself. It stays as you
	left it when you move between pages. Must be rendered inside AppShell.

	Wide (md and up): a full-height column between the primary sidebar and the page, with
	the title at the top. Opening and closing slide it out from behind the primary sidebar,
	with the same 200ms width animation the primary sidebar uses to collapse.

	Narrow: a bottom sheet over the page, with two heights:
	- closed ("peek"): just the drag handle and the summary line, a little above the
	  floating nav;
	- open: the full screen height, minus the top bar if the page has one.
	Drag the handle up or down to switch (finger or mouse), or tap/click it.

	Slots:
	- panel:    what's inside the panel / sheet
	- summary:  optional one-liner on the sheet's handle, e.g. "32 farms · 13 restaurants"
	            (narrow only; the title shows if there's none)
	- topBar:   optional bar floating at the top of the screen, e.g. search (narrow only);
	            the open sheet stops just below it
	- children: the page content: beside the panel (wide) or behind the sheet (narrow)
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { IsMobile } from '#lib/components/hooks/is-mobile.svelte.ts';
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';
	import { usePanel } from '#lib/components/layouts/app-shell/index.ts';

	let {
		title,
		panel,
		summary,
		topBar,
		children
	}: {
		/** The panel's name, e.g. "Explore": its heading (wide) and accessible name. */
		title: string;
		panel: Snippet;
		summary?: Snippet;
		topBar?: Snippet;
		children: Snippet;
	} = $props();

	/** The shell's shared open/closed state for the panel. */
	const panelState = usePanel();

	/**
	 * True below the md breakpoint, where the panel is a bottom sheet. Only used for
	 * accessibility (`inert`), never for layout, which is all CSS. False on the server.
	 */
	const isMobile = new IsMobile();

	/** The element that slides (wide: animates its width; narrow: moves up and down). */
	let wrapper = $state<HTMLDivElement>();

	/**
	 * Just before the panel opens, measure the wrapper. That makes the browser lay out the
	 * closed state first, so it animates the change. Without it, a panel that opens on a
	 * page that has only just appeared (the nav opens it right after moving to a new tab)
	 * would pop open with no slide, because the browser never saw it closed.
	 */
	$effect.pre(() => {
		const opening = panelState.open;
		if (opening && wrapper) wrapper.getBoundingClientRect();
	});

	/** How far (px) the sheet must be dragged to switch heights on release; shorter drags spring back. */
	const SNAP_DISTANCE = 60;

	/**
	 * How far the sheet is being dragged right now, in px from where it rests (down is
	 * positive). null when no drag is in progress, which also turns the sheet's animation
	 * back on (while dragging, it follows the finger with no delay).
	 */
	let dragDistance = $state<number | null>(null);

	/**
	 * The press on the handle in progress: where it started, and whether it has moved far
	 * enough to be a drag rather than a tap. null when nothing is pressed. Only the pointer
	 * handlers read it, so it isn't reactive.
	 */
	let press: { startY: number; isDrag: boolean } | null = null;

	/**
	 * True for a moment after a drag ends: the browser also fires a click when the pointer
	 * is released, and that click must not toggle the sheet a second time.
	 */
	let ignoreNextClick = false;

	/**
	 * The sheet's distance down from fully open, as a CSS length: 0 when open, the full
	 * travel (open height minus peek height) when closed, plus the drag in progress, and
	 * never past either end.
	 */
	const sheetOffset = $derived(
		`clamp(0px, calc(${panelState.open ? '0px' : 'var(--sheet-travel)'} + ${dragDistance ?? 0}px), var(--sheet-travel))`
	);

	function startPress(event: PointerEvent) {
		if (!event.isPrimary || event.button !== 0) return;
		press = { startY: event.clientY, isDrag: false };
		// Keep getting move/up events even if the pointer leaves the handle.
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function movePress(event: PointerEvent) {
		if (!press) return;
		const distance = event.clientY - press.startY;
		// Small wobbles during a tap don't count as dragging.
		if (!press.isDrag && Math.abs(distance) < 6) return;
		press.isDrag = true;
		dragDistance = distance;
	}

	function endPress() {
		if (!press) return;
		const { isDrag } = press;
		const distance = dragDistance ?? 0;
		press = null;
		dragDistance = null;
		// A tap is handled by the click that follows it (which also covers the keyboard).
		if (!isDrag) return;
		ignoreNextClick = true;
		setTimeout(() => (ignoreNextClick = false));
		if (panelState.open && distance > SNAP_DISTANCE) panelState.close();
		else if (!panelState.open && distance < -SNAP_DISTANCE) panelState.show();
	}

	function cancelPress() {
		press = null;
		dragDistance = null;
	}

	function clickHandle() {
		if (ignoreNextClick) return;
		panelState.toggle();
	}
</script>

<!--
	Sizes, as CSS variables:
	- panel-width: the wide panel's width (the first version's 26rem, made a bit wider).
	- top-bar-height: room at the top of a narrow screen for the page's top bar (12px top
	  padding or the notch, whichever is bigger, + 40px bar + 8px gap), or just the padding
	  if there's no top bar. The open sheet starts below it.
	- sheet-height: the open sheet's height.
	- sheet-peek: how much of the closed sheet shows: the floating nav's space (from
	  AppShell), an 8px gap, and the 56px handle row.
	- sheet-travel: how far the sheet moves between its two heights.
-->
<div
	class="flex min-h-svh"
	style:--panel-width="28rem"
	style:--top-bar-height={topBar
		? 'calc(max(0.75rem, env(safe-area-inset-top)) + 3rem)'
		: 'max(0.75rem, env(safe-area-inset-top))'}
	style:--sheet-height="calc(100svh - var(--top-bar-height))"
	style:--sheet-peek="calc(var(--bottom-nav-space, 0px) + 4rem)"
	style:--sheet-travel="calc(var(--sheet-height) - var(--sheet-peek))"
>
	<!-- Narrow only: the page's top bar (e.g. search), floating over the page. -->
	{#if topBar}
		<div
			class="fixed inset-x-0 top-0 z-30 h-(--top-bar-height) px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:hidden"
		>
			{@render topBar()}
		</div>
	{/if}

	<!--
		The panel stays mounted when closed, so it can animate and keeps its scroll position.

		Wide: this wrapper's width animates between 0 and the panel width, clipping the panel,
		which is pinned to the wrapper's right edge: so the panel's right edge appears first
		and it seems to slide out from behind the primary sidebar. When closed it's `inert`
		(hidden from screen readers and out of the tab order).

		Narrow: this wrapper is the sheet, fixed to the bottom of the screen at its open
		height, and moved down by sheetOffset. The floating nav (z-50) stays on top of it.

		No animation for people who turn on "reduce motion" (motion-safe).
	-->
	<div
		bind:this={wrapper}
		data-slot="side-panel"
		data-state={panelState.open ? 'open' : 'closed'}
		inert={!isMobile.current && !panelState.open}
		style:--sheet-offset={sheetOffset}
		class={[
			'max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:h-(--sheet-height) max-md:translate-y-(--sheet-offset) max-md:duration-300 max-md:ease-out',
			dragDistance === null && 'max-md:motion-safe:transition-[translate]',
			'md:sticky md:top-0 md:flex md:h-svh md:w-0 md:shrink-0 md:justify-end md:self-start md:overflow-hidden md:duration-200 md:ease-linear md:data-[state=open]:w-(--panel-width) md:motion-safe:transition-[width]'
		]}
	>
		<aside
			aria-label={title}
			class="flex h-full w-full flex-col bg-sidebar text-sidebar-foreground max-md:rounded-t-3xl max-md:border-t max-md:shadow-[0_-4px_16px_rgb(0_0_0/0.08)] md:w-(--panel-width) md:shrink-0 md:border-e"
		>
			<!-- Wide: the title row, lined up with the sidebar's and the page's. -->
			<div class="max-md:hidden">
				<PaneHeader>
					<h2 class="truncate">{title}</h2>
				</PaneHeader>
			</div>

			<!--
				Narrow: the handle row. Drag it (touch-none: the browser doesn't scroll instead),
				or tap/click/press Enter to switch between the two heights.
			-->
			<button
				type="button"
				aria-expanded={panelState.open}
				class="flex h-14 w-full shrink-0 cursor-grab touch-none flex-col items-center gap-2 pt-2 select-none active:cursor-grabbing md:hidden"
				onpointerdown={startPress}
				onpointermove={movePress}
				onpointerup={endPress}
				onpointercancel={cancelPress}
				onclick={clickHandle}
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
				The content. Out of reach while closed. On a narrow screen it's also invisible
				then, so it doesn't show around the floating nav under the peeking handle; it
				stays visible during a drag, and while sliding closed (visibility is animated
				too, so it only switches off once the sheet is down).
			-->
			<div
				inert={!panelState.open}
				class={[
					'min-h-0 flex-1 overflow-y-auto px-4 pb-4 text-sm max-md:pb-[calc(var(--bottom-nav-space)+1rem)] max-md:duration-300 max-md:motion-safe:transition-[visibility]',
					!panelState.open && dragDistance === null && 'max-md:invisible'
				]}
			>
				{@render panel()}
			</div>
		</aside>
	</div>

	<div class={['min-w-0 flex-1', topBar && 'max-md:pt-(--top-bar-height)']}>
		{@render children()}
	</div>
</div>

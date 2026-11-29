<!--
	SidePanelLayer: a sheet stacked on top of SidePanel's panel, like Apple Maps' place cards
	(e.g. a business opened from Explore's list). Render it in SidePanel's `layers` slot;
	several can stack, the newest on top. Its ✕ (top right) calls `onclose`; the page decides
	what closing means (usually going back one step in the history).

	Wide (md and up): the same size and place as the panel, sliding in over it from the left
	(from behind the primary sidebar). It opens and closes with the panel.

	Narrow: its own bottom sheet over the Explore sheet, with three heights:
	- peek: the handle row (its title and ✕), above the floating nav;
	- middle: about half the screen, where it opens, so the map shows above it;
	- full: the whole screen, over the page's top bar (e.g. the search bar), stopping under the
	  phone's status bar (Joe, 2026-11-28).
	Drag the handle (finger or mouse) or pull the content down from its top to move between
	them; tapping the handle switches between middle and full.

	A layer with another one on top of it (`covered`) hides once that one has slid over it,
	so see-through sheets don't show each other.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import XIcon from 'phosphor-svelte/lib/XIcon';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';
	import { IsMobile } from '#lib/components/hooks/is-mobile.svelte.ts';
	import { SheetDrag, SNAP_DISTANCE } from './side-panel-sheet-drag.svelte.ts';

	let {
		title,
		titleClass,
		covered = false,
		onclose,
		children
	}: {
		/** What the layer shows, e.g. the business's name: its heading and accessible name. */
		title: string;
		/** Extra classes for the title, e.g. normal-case for a name that keeps its capitals. */
		titleClass?: string;
		/** True while another layer is open on top of this one. */
		covered?: boolean;
		/** Called by the ✕. */
		onclose: () => void;
		children: Snippet;
	} = $props();

	/** The narrow sheet's three heights, lowest last. */
	const heights = ['full', 'middle', 'peek'] as const;

	/**
	 * Narrow screens: the height the sheet rests at. Starts in the middle, so the map (with
	 * the business's pins) shows above it. Ignored on wide screens.
	 */
	let height = $state<(typeof heights)[number]>('middle');

	/** The sheet's drag gestures (narrow), and how far it's being dragged right now. */
	const drag = new SheetDrag({
		get atPeek() {
			return height === 'peek';
		},
		release(distance) {
			if (Math.abs(distance) < SNAP_DISTANCE) return;
			// One height per drag; a long fling (over 40% of the screen) goes two.
			const steps = Math.abs(distance) > window.innerHeight * 0.4 ? 2 : 1;
			const index = heights.indexOf(height) + Math.sign(distance) * steps;
			height = heights[Math.min(heights.length - 1, Math.max(0, index))];
		},
		tap() {
			height = height === 'middle' ? 'full' : 'middle';
		}
	});

	/**
	 * True below the md breakpoint, where the layer is a bottom sheet. Only used for
	 * accessibility (`inert`), never for layout, which is all CSS. False on the server.
	 */
	const isMobile = new IsMobile();

	/**
	 * The sheet's distance down from full height, as a CSS length, plus the drag in progress,
	 * never past either end. Middle leaves --layer-middle-height (half the screen) showing;
	 * peek leaves the Explore sheet's peek height (--sheet-peek). --layer-height is the layer's
	 * own box: the whole screen under the status bar, taller than the Explore sheet's.
	 */
	const offset = $derived(
		`clamp(0px, calc(${
			height === 'full'
				? '0px'
				: height === 'middle'
					? 'max(0px, calc(var(--layer-height) - var(--layer-middle-height)))'
					: 'calc(var(--layer-height) - var(--sheet-peek))'
		} + ${drag.distance ?? 0}px), calc(var(--layer-height) - var(--sheet-peek)))`
	);

	/**
	 * Slides the layer in and out: up from the bottom on a narrow screen, in from the left on a
	 * wide one. No motion for people who turn on "reduce motion".
	 */
	function slide(node: Element) {
		const view = node.ownerDocument.defaultView ?? window;
		const narrow = view.matchMedia('(max-width: 767px)').matches;
		const reduce = view.matchMedia('(prefers-reduced-motion: reduce)').matches;
		return {
			duration: reduce ? 0 : 300,
			easing: cubicOut,
			css: (t: number) =>
				narrow
					? `transform: translateY(${(1 - t) * 100}%)`
					: `transform: translateX(${(t - 1) * 100}%)`
		};
	}
</script>

{#snippet closeButton()}
	<Button
		variant="secondary"
		size="icon-sm"
		class="rounded-full"
		aria-label="Close {title}"
		onclick={onclose}
	>
		<XIcon />
	</Button>
{/snippet}

<!--
	The box: the panel's box on a wide screen (right-aligned in SidePanel's wrapper, so it's
	clipped and moves with it). On a narrow one, the whole screen under the status bar,
	anchored to the bottom of SidePanel's wrapper and reaching up past it over the top bar, so
	the sheet can cover the search bar at full height. It lets clicks through to the map where
	the sheet isn't (pointer-events-none).
-->
<section
	aria-label={title}
	data-slot="side-panel-layer"
	data-height={height}
	data-covered={covered || undefined}
	transition:slide
	class="absolute inset-0 max-md:pointer-events-none max-md:top-auto max-md:h-(--layer-height) md:left-auto md:w-(--panel-width)"
	style:--layer-middle-height="50svh"
	style:--layer-height="calc(100svh - env(safe-area-inset-top))"
>
	<div
		style:--layer-offset={offset}
		class={[
			'flex h-full flex-col bg-sidebar text-sidebar-foreground backdrop-blur-xl',
			'max-md:pointer-events-auto max-md:translate-y-(--layer-offset) max-md:rounded-t-3xl max-md:border-t max-md:shadow-[0_-4px_16px_rgb(0_0_0/0.12)] max-md:ease-out',
			drag.distance === null
				? 'max-md:motion-safe:transition-[translate,visibility] max-md:motion-safe:duration-300'
				: 'motion-safe:transition-[visibility] motion-safe:duration-300',
			'md:border-e md:shadow-[4px_0_16px_rgb(0_0_0/0.12)] md:motion-safe:transition-[visibility] md:motion-safe:duration-300',
			covered && 'invisible'
		]}
	>
		<!-- Wide: a title row like the panel's, with the ✕ on the right. -->
		<div class="max-md:hidden">
			<PaneHeader>
				<h2 class={['truncate', titleClass]}>{title}</h2>
				{#snippet actions()}
					{@render closeButton()}
				{/snippet}
			</PaneHeader>
		</div>

		<!--
			Narrow: the handle row (drag it, or tap it to switch heights), with the title under
			the grabber and the ✕ on top of the row's right end.
		-->
		<div class="relative shrink-0 md:hidden">
			<button
				type="button"
				aria-label="{title}: {height === 'full' ? 'make smaller' : 'make taller'}"
				aria-expanded={height !== 'peek'}
				class="flex h-14 w-full cursor-grab touch-none flex-col items-center gap-1.5 pt-2 select-none active:cursor-grabbing"
				{...drag.handle}
			>
				<span aria-hidden="true" class="h-1 w-10 rounded-full bg-muted-foreground/30"></span>
				<span
					aria-hidden="true"
					class={[
						'w-full truncate ps-4 pe-14 text-start font-heading text-lg font-bold',
						titleClass
					]}
				>
					{title}
				</span>
			</button>
			<div class="absolute end-3 top-3">
				{@render closeButton()}
			</div>
		</div>

		<!--
			The content. Narrow: invisible and out of reach while the sheet only peeks (but it
			stays visible during a drag); pulling it down from its top drags the sheet.
		-->
		<div
			data-slot="side-panel-layer-content"
			inert={isMobile.current && height === 'peek'}
			{@attach drag.pullDown}
			class={[
				'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 text-sm max-md:pb-[calc(var(--bottom-nav-space)+1rem)] max-md:duration-300 max-md:motion-safe:transition-[visibility]',
				height === 'peek' && drag.distance === null && 'max-md:invisible'
			]}
		>
			{@render children()}
		</div>
	</div>
</section>

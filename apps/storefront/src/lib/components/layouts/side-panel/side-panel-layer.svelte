<!--
	SidePanelLayer: a sheet stacked on top of SidePanel's panel, like Apple Maps' place cards
	(e.g. a business opened from Explore's list). Render it in SidePanel's `layers` slot;
	several can stack, the newest on top. Its ✕ (top right) and Escape (on the top layer,
	unless a menu or dialog took it) call `onclose`; the page decides what closing means
	(usually going back one step in the history).

	Wide (md and up): slides in from the screen's left edge, over the primary sidebar and the
	panel, as wide as both together (SidePanel's --layer-width, 41rem), whether they're open
	or not (Joe, 2026-12-19).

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
		titleAction = 'Show on the map',
		covered = false,
		cover = false,
		onclose,
		ontitleclick,
		children
	}: {
		/**
		 * True when the content starts with a cover photo (marked `data-layer-cover`), like a
		 * business's page on Apple Maps (Joe, 2026-12-16). Wide: the content starts at the very
		 * top, the title row lies over it, showing only the ✕ over the photo until the photo has
		 * scrolled up under it, then the title on the sheet's solid header color. Narrow: no
		 * change (the handle row with the title stays on top; the cover sits under it).
		 */
		cover?: boolean;
		/** What the layer shows, e.g. the business's name: its heading and accessible name. */
		title: string;
		/** Extra classes for the title, e.g. normal-case for a name that keeps its capitals. */
		titleClass?: string;
		/** What clicking the title does, for its tooltip and screen readers (with `ontitleclick`). */
		titleAction?: string;
		/** True while another layer is open on top of this one. */
		covered?: boolean;
		/** Called by the ✕. */
		onclose: () => void;
		/**
		 * Makes the title clickable (e.g. Explore centers the map on the business, Joe
		 * 2026-11-28). Wide: the title is a button. Narrow: tapping the title in the handle row
		 * calls it, while tapping elsewhere on the row still switches heights.
		 */
		ontitleclick?: () => void;
		children: Snippet;
	} = $props();

	/**
	 * Narrow: true while the click being handled landed on the title in the handle row, so the
	 * tap calls `ontitleclick` instead of switching heights. A plain variable: set and read
	 * within one click.
	 */
	let tappedTitle = false;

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
			if (tappedTitle && ontitleclick) {
				ontitleclick();
				return;
			}
			height = height === 'middle' ? 'full' : 'middle';
		}
	});

	/**
	 * The handle row's click: note whether it landed on the title, then let the drag decide
	 * (a click that ends a drag is ignored; a tap calls `tap` above).
	 */
	function handleClick(event: MouseEvent) {
		tappedTitle = !!(event.target as Element | null)?.closest('[data-layer-title]');
		drag.handle.onclick();
		tappedTitle = false;
	}

	/**
	 * True below the md breakpoint, where the layer is a bottom sheet. Only used for
	 * accessibility (`inert`), never for layout, which is all CSS. False on the server.
	 */
	const isMobile = new IsMobile();

	/**
	 * Escape closes the top layer (Joe, 2026-12-19), wherever the focus is (e.g. on the map
	 * after clicking a pin). Not when something else already took it: an open menu or dialog
	 * (bits-ui marks its Escape handled), or the search box clearing what was typed.
	 */
	function windowKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape' || event.defaultPrevented || covered) return;
		event.preventDefault();
		onclose();
	}

	/**
	 * True while the content is scrolled down from its top. The title row then takes the
	 * sheet's frosted background (`frosted`), so what scrolls up under it doesn't show
	 * through, and it reads as one header with anything the content pins under it (a business
	 * page's tabs, Joe 2026-12-16). False at the top, where the row is see-through.
	 */
	let scrolled = $state(false);

	/**
	 * Wide, with a `cover`: true once the cover photo has scrolled up under the title row (its
	 * bottom at or above the row's 48px), so the row shows the title on its solid color. False
	 * while the photo shows under the row (only the ✕ shows over it).
	 */
	let pastCover = $state(false);

	/** The wide title row's height, which a cover scrolls up under. */
	const TITLE_ROW_HEIGHT = 48;

	/** The content scrolled: note whether it's off its top, and whether a cover is past the row. */
	function contentScrolled(content: HTMLElement) {
		scrolled = content.scrollTop > 0;
		const photo = cover ? content.querySelector('[data-layer-cover]') : null;
		pastCover =
			!!photo &&
			photo.getBoundingClientRect().bottom <=
				content.getBoundingClientRect().top + TITLE_ROW_HEIGHT;
	}

	/** True when the wide title row lies over a cover photo that still shows (see `cover`). */
	const overCover = $derived(cover && !pastCover);

	/**
	 * The title row's background while the content is scrolled: the sheet's color made solid
	 * (--sheet-bar), so what scrolls up under it doesn't show through.
	 */
	const frosted = 'bg-sheet-bar';

	/** The title row fades its background in and out as the content leaves or reaches its top. */
	const fades = 'motion-safe:transition-colors motion-safe:duration-200';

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

<svelte:window onkeydown={windowKeydown} />

<!--
	The box: SidePanel's layers box on a wide screen (the screen's left edge, --layer-width
	wide). On a narrow one, the whole screen under the status bar, anchored to the bottom of
	SidePanel's layers box and reaching up past it over the top bar, so the sheet can cover the
	search bar at full height. It lets clicks through to the map where the sheet isn't
	(pointer-events-none); the sheet inside catches them.
-->
<section
	aria-label={title}
	data-slot="side-panel-layer"
	data-height={height}
	data-covered={covered || undefined}
	transition:slide
	class="pointer-events-none absolute inset-0 max-md:top-auto max-md:h-(--layer-height)"
	style:--layer-middle-height="50svh"
	style:--layer-height="calc(100svh - env(safe-area-inset-top))"
>
	<div
		style:--layer-offset={offset}
		class={[
			'pointer-events-auto flex h-full flex-col bg-sidebar text-sidebar-foreground backdrop-blur-xl',
			'max-md:translate-y-(--layer-offset) max-md:rounded-t-3xl max-md:border-t max-md:shadow-[0_-4px_16px_rgb(0_0_0/0.12)] max-md:ease-out',
			drag.distance === null
				? 'max-md:motion-safe:transition-[translate,visibility] max-md:motion-safe:duration-300'
				: 'motion-safe:transition-[visibility] motion-safe:duration-300',
			'md:border-e md:shadow-[4px_0_16px_rgb(0_0_0/0.12)] md:motion-safe:transition-[visibility] md:motion-safe:duration-300',
			covered && 'invisible'
		]}
	>
		<!--
			Wide: a title row like the panel's, with the ✕ on the right. Positioned above the
			content (z-20), which reaches up under the row's bottom (and the ✕'s last 2px), and
			above anything the content pins to its top (e.g. a business page's tabs, z-10).
			Frosted while the content is scrolled. With a `cover`, it lies over the top of the
			content (absolute): only the ✕ shows over the photo, then the title on the solid color
			once the photo has scrolled up under it.
		-->
		<div
			class={[
				'relative z-20 max-md:hidden',
				fades,
				cover && 'md:absolute md:inset-x-0 md:top-0',
				(cover ? pastCover : scrolled) && frosted
			]}
		>
			<PaneHeader>
				<h2
					class={[
						'truncate motion-safe:transition-opacity',
						titleClass,
						overCover && 'pointer-events-none opacity-0'
					]}
				>
					{#if ontitleclick}
						<!--
							titleClass again here: the app lowercases buttons on their own (layout.css), so
							a business's name only keeps its capitals with normal-case on the button too.
						-->
						<button
							type="button"
							title={titleAction}
							aria-label="{title}: {titleAction}"
							class={[
								'max-w-full truncate text-start underline-offset-4 hover:underline',
								titleClass
							]}
							onclick={ontitleclick}
						>
							{title}
						</button>
					{:else}
						{title}
					{/if}
				</h2>
				{#snippet actions()}
					{@render closeButton()}
				{/snippet}
			</PaneHeader>
		</div>

		<!--
			Narrow: the handle row (drag it, or tap it to switch heights), with the title under
			the grabber and the ✕ on top of the row's right end. Frosted while the content is
			scrolled, with the sheet's rounded top corners.
		-->
		<div class={['relative z-20 shrink-0 rounded-t-3xl md:hidden', fades, scrolled && frosted]}>
			<button
				type="button"
				aria-label="{title}: {height === 'full' ? 'make smaller' : 'make taller'}"
				aria-expanded={height !== 'peek'}
				class="flex h-14 w-full cursor-grab touch-none flex-col items-center gap-1.5 pt-2 select-none active:cursor-grabbing"
				{...drag.handle}
				onclick={handleClick}
			>
				<span aria-hidden="true" class="h-1 w-10 rounded-full bg-muted-foreground/30"></span>
				<!-- With ontitleclick, a tap on the name itself (not the whole row) calls it. -->
				<span class="w-full truncate ps-4 pe-14 text-start">
					<span
						aria-hidden="true"
						data-layer-title={ontitleclick ? '' : undefined}
						class={['font-heading text-lg font-bold', titleClass]}
					>
						{title}
					</span>
				</span>
			</button>
			<div class="absolute end-3 top-3">
				{@render closeButton()}
			</div>
		</div>

		<!--
			The content. Narrow: invisible and out of reach while the sheet only peeks (but it
			stays visible during a drag); pulling it down from its top drags the sheet.
			It starts 12px up into the title row's empty bottom (-mt-3), so with the sheets' own
			4px (pt-1) its first line sits 2px under the title's line, the same as the lines under
			it (Joe, 2026-12-01). The title and ✕ don't move: the wide row still lines up with the
			other columns' title rows. Wide with a `cover`, it starts at the very top instead
			(md:mt-0), under the title row lying over it.
		-->
		<div
			data-slot="side-panel-layer-content"
			inert={isMobile.current && height === 'peek'}
			{@attach drag.pullDown}
			onscroll={(event) => contentScrolled(event.currentTarget)}
			class={[
				'-mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 text-sm max-md:pb-[calc(var(--bottom-nav-space)+1rem)] max-md:duration-300 max-md:motion-safe:transition-[visibility]',
				cover && 'md:mt-0',
				height === 'peek' && drag.distance === null && 'max-md:invisible'
			]}
		>
			{@render children()}
		</div>
	</div>
</section>

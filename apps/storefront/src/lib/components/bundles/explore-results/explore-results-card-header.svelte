<!--
	A business card's first row (Joe, 2026-11-28): its name on the left (keeps its capitals);
	on the right its kinds, town and distance ("Farm · Albany, OR · 2.5 mi"). When the name and
	all of that with the kinds' words don't fit on one line, the kinds show as icons only (the
	words stay as a tooltip and for screen readers); if it still doesn't fit, the name wraps.

	Whether they fit is measured, since it depends on the name, the kinds and the card's width:
	invisible copies of the name and the worded right side, on one line each, are compared with
	the row's width, again whenever the row changes size (and once the fonts have loaded).
-->
<script lang="ts">
	import type { BusinessKind } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsKinds from './explore-results-kinds.svelte';

	let {
		name,
		kinds,
		town = '',
		distance = ''
	}: {
		/** The business's name. */
		name: string;
		/** What the business is, in the order it gave them. */
		kinds: BusinessKind[];
		/** Its town, e.g. "Albany, OR"; '' for none. */
		town?: string;
		/** How far away, e.g. "2.5 mi"; '' for none. */
		distance?: string;
	} = $props();

	/** The space between the name and the kinds, in px (gap-3). */
	const GAP = 12;

	/**
	 * True when the name and the kinds' words don't fit on one line, so the kinds show as
	 * icons only. Starts false (words) until measured in the browser.
	 */
	let iconsOnly = $state(false);

	/** Attachment: measure whether the words fit now and whenever the row's width changes. */
	function fitKinds(row: HTMLElement) {
		const nameCopy = row.querySelector<HTMLElement>('[data-measure="name"]');
		const kindsCopy = row.querySelector<HTMLElement>('[data-measure="kinds"]');
		const check = () => {
			if (!nameCopy || !kindsCopy) return;
			iconsOnly = nameCopy.offsetWidth + GAP + kindsCopy.offsetWidth > row.clientWidth;
		};
		const observer = new ResizeObserver(check);
		observer.observe(row);
		void document.fonts?.ready.then(check);
		check();
		return () => observer.disconnect();
	}
</script>

<div class="relative flex items-start justify-between gap-3" {@attach fitKinds}>
	<h3
		class="min-w-0 font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case"
	>
		{name}
	</h3>
	<ExploreResultsKinds {kinds} {iconsOnly} {town} {distance} class="shrink-0 pt-0.5" />
	<!-- The measured copies: never seen or read, clipped so they can't widen the page. -->
	<div aria-hidden="true" class="pointer-events-none invisible absolute inset-0 overflow-hidden">
		<span
			data-measure="name"
			class="absolute font-heading text-base font-bold whitespace-nowrap normal-case"
		>
			{name}
		</span>
		<div data-measure="kinds" class="absolute whitespace-nowrap">
			<ExploreResultsKinds {kinds} {town} {distance} class="flex-nowrap" />
		</div>
	</div>
</div>

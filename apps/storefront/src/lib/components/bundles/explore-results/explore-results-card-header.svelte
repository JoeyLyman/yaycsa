<!--
	A business card's first row (Joe, 2026-11-28): its name on the left (keeps its capitals),
	its kinds on the right. When the name and the kinds with their words don't fit on one line,
	the kinds show as icons only (the words stay as a tooltip and for screen readers).

	Whether they fit is measured, since it depends on the name, the kinds and the card's width:
	invisible copies of the name and the worded kinds, on one line each, are compared with the
	row's width, again whenever the row changes size (and once the fonts have loaded).
-->
<script lang="ts">
	import type { BusinessKind } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsKinds from './explore-results-kinds.svelte';

	let {
		name,
		kinds
	}: {
		/** The business's name. */
		name: string;
		/** What the business is, in the order it gave them. */
		kinds: BusinessKind[];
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
	<ExploreResultsKinds {kinds} {iconsOnly} class="shrink-0 pt-0.5" />
	<!-- The measured copies: never seen or read, clipped so they can't widen the page. -->
	<div aria-hidden="true" class="pointer-events-none invisible absolute inset-0 overflow-hidden">
		<span
			data-measure="name"
			class="absolute font-heading text-base font-bold whitespace-nowrap normal-case"
		>
			{name}
		</span>
		<div data-measure="kinds" class="absolute whitespace-nowrap">
			<ExploreResultsKinds {kinds} class="flex-nowrap" />
		</div>
	</div>
</div>

<!--
	One business as a card (design/explore.md, "The card"), in Explore's list and in the
	sheets' lists (Joe, 2026-11-28): ExploreResultsCardBody
	(name, facts, photos) as a link to the business's page, looking like Apple Maps' cards
	(exploreCardClass).

	The whole card is a link to the business's page (`href`): a plain click calls `onopen`
	instead, so the page can open the business's sheet on top of the list; Cmd/Ctrl-click
	and middle-click still open it in a new tab. It can't be dragged like a normal link
	(draggable="false"): with a mouse, pulling the list down must drag the sheet, and the
	browser's own link dragging would cancel that. With a mouse, pointing at the card calls
	`onhover` (its pin lights up), and `highlighted` lights the card up (its pin is pointed at).
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import type { ExploreCardBusiness } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsCardBody from './explore-results-card-body.svelte';
	import { exploreCardClass } from './explore-results-card-style.ts';

	let {
		business,
		href,
		highlighted = false,
		dealings,
		extra,
		onopen,
		onhover
	}: {
		business: ExploreCardBusiness;
		/** The orders with another business, in place of its own Sales and Purchases rows. */
		dealings?: ComponentProps<typeof ExploreResultsCardBody>['dealings'];
		/** Lines added after its facts (see ExploreResultsCardBody). */
		extra?: Snippet;
		/** The business's page, /@slug (resolved), with the current search and filters. */
		href: string;
		/** True while its pin is pointed at on the map. */
		highlighted?: boolean;
		/** A plain click: open the business. */
		onopen: (slug: string) => void;
		/** The mouse moved onto the card (its slug) or off it (null). */
		onhover?: (slug: string | null) => void;
	} = $props();

	function click(event: MouseEvent) {
		// Leave Cmd/Ctrl/Shift/Alt-clicks and middle-clicks (new tab or window) to the browser.
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return;
		}
		event.preventDefault();
		onopen(business.slug);
	}
</script>

<!-- The href is resolved by the caller (the business's page plus the current query). -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->
<a
	{href}
	data-slot="explore-results-card"
	data-slug={business.slug}
	data-highlighted={highlighted || undefined}
	draggable="false"
	onclick={click}
	onpointerenter={(event) => event.pointerType === 'mouse' && onhover?.(business.slug)}
	onpointerleave={(event) => event.pointerType === 'mouse' && onhover?.(null)}
	class={exploreCardClass}
>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
	<ExploreResultsCardBody {business} {dealings} {extra} />
</a>

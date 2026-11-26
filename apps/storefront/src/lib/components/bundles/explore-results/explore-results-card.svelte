<!--
	One business in Explore's list (design/explore.md, "The card"), top to bottom:
	1. name
	2. kinds: "Farm · Restaurant · Store"
	3. "★ 4.8 (435 sales) · Albany, OR · 12 mi" (distance from the map's center)
	4. if it sells: "3 direct pickup · 4 direct delivery · through 5 restaurants · …"
	5. if it buys: "Buys from 3 farms · 1 distributor"
	6. "3% avg to YAYCSA"
	7. a row of photos

	The whole card is a link to the business's page (`href`): a plain click calls `onopen`
	instead, so the page can open the business's sheet on top of the list; Cmd/Ctrl-click
	and middle-click still open it in a new tab. It can't be dragged like a normal link
	(draggable="false"): with a mouse, pulling the list down must drag the sheet, and the
	browser's own link dragging would cancel that. With a mouse, pointing at the card calls
	`onhover` (its pin lights up), and `highlighted` lights the card up (its pin is pointed at).

	Looks like Apple Maps' list (Joe, 2026-11-26): no lines between cards; each sits on a
	slightly darker, still see-through rounded background, and grows a little when pointed at
	(or when its pin is). The business's name and town show as written (proper nouns keep their
	capitals); the rest is lowercase like the app.
-->
<script lang="ts">
	import type { ExploreBusiness } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsPhotos from './explore-results-photos.svelte';
	import ExploreResultsRating from './explore-results-rating.svelte';
	import { buysLine, kindsLine, percentLine, sellsLine } from './explore-results-lines.ts';

	let {
		business,
		href,
		highlighted = false,
		onopen,
		onhover
	}: {
		business: ExploreBusiness;
		/** The business's page, /@slug (resolved), with the current search and filters. */
		href: string;
		/** True while its pin is pointed at on the map. */
		highlighted?: boolean;
		/** A plain click: open the business. */
		onopen: (slug: string) => void;
		/** The mouse moved onto the card (its slug) or off it (null). */
		onhover?: (slug: string | null) => void;
	} = $props();

	/** Line 2: what it is. '' if the business hasn't said. */
	const kinds = $derived(kindsLine(business.businessKinds));
	/** Line 4: how to get its food; '' when it doesn't sell. */
	const sells = $derived(sellsLine(business.sells));
	/** Line 5: who it buys from; '' when it hasn't bought anything. */
	const buys = $derived(buysLine(business.buys));
	/** Line 6: its average payment to YAYCSA; '' when unknown. */
	const percent = $derived(percentLine(business.averagePercentToYaycsa));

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
	class="flex flex-col gap-0.5 rounded-2xl bg-foreground/6 p-3 text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-102 motion-safe:data-highlighted:scale-102 dark:bg-foreground/8"
>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
	<h3 class="font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case">
		{business.name}
	</h3>
	{#if kinds}<p>{kinds}</p>{/if}
	<ExploreResultsRating {business} distanceMeters={business.distanceMeters} />
	{#if sells}<p class="text-sidebar-foreground/85">{sells}</p>{/if}
	{#if buys}<p class="text-sidebar-foreground/85">{buys}</p>{/if}
	{#if percent}<p class="text-xs">{percent}</p>{/if}
	{#if business.photos.length > 0}
		<div class="mt-2">
			<ExploreResultsPhotos photos={business.photos} />
		</div>
	{/if}
</a>

<!--
	What's inside a business card (design/explore.md, "The card"), top to bottom:
	- its name (keeps its capitals);
	- its facts (ExploreResultsFacts);
	- anything extra the caller adds (`extra`, e.g. a market's sheet says which of its pickups
	  is there);
	- a row of photos;
	- with `activity` (Explore's list and search, Joe 2026-11-28): its Sales and Purchases, each
	  a titled row of its latest orders naming the other business. The facts then leave those
	  two lines out, since they're the rows' titles.
	The list's cards, the search suggestions and the sheets' lists wrap it in their own element
	with `exploreCardClass`. A sheet's lists leave `activity` off: they show the orders between
	the two businesses under each card instead.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ExploreCardBusiness } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsActivity from './explore-results-activity.svelte';
	import ExploreResultsFacts from './explore-results-facts.svelte';
	import ExploreResultsPhotos from './explore-results-photos.svelte';
	import { purchasesLine, salesLine } from './explore-results-lines.ts';

	let {
		business,
		activity = true,
		extra
	}: {
		business: ExploreCardBusiness;
		/** True (default): end with its Sales and Purchases rows. */
		activity?: boolean;
		/** Lines added after the facts, before the photos. */
		extra?: Snippet;
	} = $props();
</script>

<h3 class="font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case">
	{business.name}
</h3>
<ExploreResultsFacts {business} lines={activity ? ['offers'] : undefined} />
{@render extra?.()}
{#if business.photos.length > 0}
	<div class="mt-2">
		<ExploreResultsPhotos photos={business.photos} />
	</div>
{/if}
{#if activity}
	<ExploreResultsActivity
		line={salesLine(business.sells)}
		orders={business.recentSales}
		label="Recent sales: {business.name}"
	/>
	<ExploreResultsActivity
		line={purchasesLine(business.buys)}
		orders={business.recentPurchases}
		label="Recent purchases: {business.name}"
	/>
{/if}

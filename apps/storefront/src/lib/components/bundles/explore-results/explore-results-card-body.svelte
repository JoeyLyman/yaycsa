<!--
	What's inside a business card (design/explore.md, "The card"), top to bottom:
	- its name, with its kinds, town and distance on the right (the kinds as icons only when
	  the words don't fit, ExploreResultsCardHeader);
	- its rating and sales, then % to YAYCSA (ExploreResultsFacts);
	- anything extra the caller adds (`extra`, e.g. a market's sheet says which of its pickups
	  is there);
	- a row of photos;
	- its Offers: the counted line, then a mini card per pickup and delivery (Joe, 2026-11-28);
	- its Sales and Purchases, each a titled row of its latest orders naming the other business;
	  or, given `dealings` (a business page's Sales and Purchases lists), one titled row of the
	  orders between this business and the page's ("Purchases from Gathering Together Farm:")
	  in their place.
	Explore's list, the search suggestions and the sheets' lists all wrap it in their own
	element with `exploreCardClass`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ExploreCardBusiness, ExploreOrder } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsActivity from './explore-results-activity.svelte';
	import ExploreResultsCardHeader from './explore-results-card-header.svelte';
	import ExploreResultsFacts from './explore-results-facts.svelte';
	import ExploreResultsOffers from './explore-results-offers.svelte';
	import ExploreResultsOrders from './explore-results-orders.svelte';
	import ExploreResultsPhotos from './explore-results-photos.svelte';
	import {
		distanceText,
		offersLine,
		purchasesLine,
		salesLine,
		townText
	} from './explore-results-lines.ts';

	let {
		business,
		dealings,
		extra
	}: {
		business: ExploreCardBusiness;
		/**
		 * The orders between this business and another, in place of its own Sales and
		 * Purchases rows: the row's title (e.g. "Purchases from Gathering Together Farm:"), the
		 * orders, and what the row is for screen readers.
		 */
		dealings?: { title: Snippet; orders: ExploreOrder[]; label: string };
		/** Lines added after the facts, before the photos. */
		extra?: Snippet;
	} = $props();
</script>

<ExploreResultsCardHeader
	name={business.name}
	kinds={business.businessKinds}
	town={townText(business)}
	distance={business.distanceMeters === null ? '' : distanceText(business.distanceMeters)}
/>
<ExploreResultsFacts {business} />
{@render extra?.()}
{#if business.photos.length > 0}
	<div class="mt-2">
		<ExploreResultsPhotos photos={business.photos} />
	</div>
{/if}
<ExploreResultsOffers
	offers={business.offers}
	line={offersLine(business.sells)}
	label="Offers: {business.name}"
/>
{#if dealings}
	{#if dealings.orders.length > 0}
		<div data-slot="explore-results-dealings" class="mt-2 flex flex-col gap-1.5">
			<p class="text-muted-foreground">{@render dealings.title()}</p>
			<ExploreResultsOrders orders={dealings.orders} label={dealings.label} />
		</div>
	{/if}
{:else}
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

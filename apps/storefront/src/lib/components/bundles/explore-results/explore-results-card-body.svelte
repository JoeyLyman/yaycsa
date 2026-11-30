<!--
	What's inside a business card (design/explore.md, "The card"), top to bottom:
	- its name, with its kinds, town and distance on the right (the kinds as icons only when
	  the words don't fit, ExploreResultsCardHeader);
	- anything extra the caller adds (`extra`, e.g. a market's sheet says which of its pickups
	  is there);
	- a row of photos;
	- its Offers: the counted line, then a mini card per pickup and delivery (Joe, 2026-11-28);
	- its Sales and Purchases, each a titled row of its latest orders naming the other business,
	  with its seller or buyer rating at the right end of the title (Joe, 2026-11-28: ratings
	  moved here from under the name; % to YAYCSA hidden until payments exist).
	Given `dealings` (a business page's Sales and Purchases lists), the card is shorter (Joe,
	2026-11-30): no Offers, no ratings, only one titled row of the orders between this business
	and the page's ("Purchases from Gathering Together Farm:") after the photos.
	Explore's list, the search suggestions and the sheets' lists all wrap it in their own
	element with `exploreCardClass`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ExploreCardBusiness, ExploreOrder } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsActivity from './explore-results-activity.svelte';
	import ExploreResultsCardHeader from './explore-results-card-header.svelte';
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
		 * The orders between this business and another, in place of its Offers, Sales and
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
{@render extra?.()}
{#if business.photos.length > 0}
	<div class="mt-2">
		<ExploreResultsPhotos photos={business.photos} />
	</div>
{/if}
{#if dealings}
	{#if dealings.orders.length > 0}
		<div data-slot="explore-results-dealings" class="mt-2 flex flex-col gap-1.5">
			<!-- The row's title in emerald, like "Sales:" and "Purchases:" (Joe, 2026-11-30). -->
			<p class="font-medium text-row-title">{@render dealings.title()}</p>
			<ExploreResultsOrders orders={dealings.orders} label={dealings.label} />
		</div>
	{/if}
{:else}
	<ExploreResultsOffers
		offers={business.offers}
		line={offersLine(business.sells)}
		label="Offers: {business.name}"
	/>
	<ExploreResultsActivity
		line={salesLine(business.sells)}
		rating={business.sellerRating}
		orders={business.recentSales}
		label="Recent sales: {business.name}"
	/>
	<ExploreResultsActivity
		line={purchasesLine(business.buys)}
		rating={business.buyerRating}
		orders={business.recentPurchases}
		label="Recent purchases: {business.name}"
	/>
{/if}

<!--
	A business's sheet on Explore (/@slug), a rough draft (Joe, 2026-11-26/27/28), top to bottom:
	- a cover photo (its first photo);
	- its facts (kinds, rating and town, Offers, % to YAYCSA); its website;
	- the rest of its photos;
	- Pick up: its farmstand, markets and CSA spots as place cards, each saying when it's open
	  (each opens that place's sheet);
	- Delivery: its delivery options as cards, with their days, order deadline, area and money;
	- "Find Gathering Together Farm food at": its Sales line, then every business that buys
	  from it, by kind, as its full card (each opens its sheet) with a sideways row of its
	  latest orders under it;
	- "Market of Choice buys from": its Purchases line, then every business it buys from, the
	  same way.
	Every business can both sell and buy: each list shows when there's something in it. Each
	list's title has a dot in the color of its pins on the map. Ideas for later (tabs, reviews)
	are in design/explore.md, "Business page ideas".
-->
<script lang="ts">
	import type {
		ExploreBusinessDetail,
		ExploreListedBusiness,
		ExploreOrder
	} from '#lib/api/shop/explore-types.ts';
	import {
		ExploreResultsCard,
		ExploreResultsFacts,
		ExploreResultsLabeledLine,
		ExploreResultsPhotos,
		inCountOrder,
		kindHeading,
		purchasesLine,
		salesLine,
		type LabeledLine
	} from '#lib/components/bundles/explore-results/index.ts';
	import ExploreSheetsDeliveryCard from './explore-sheets-delivery-card.svelte';
	import ExploreSheetsOrders from './explore-sheets-orders.svelte';
	import ExploreSheetsPlaceCard from './explore-sheets-place-card.svelte';
	import ExploreSheetsSection from './explore-sheets-section.svelte';
	import { businessPinKey, locationPinKey } from './explore-sheets-pins.ts';

	let {
		detail,
		highlightedKey = null,
		hrefFor,
		onopenbusiness,
		onopenplace,
		onhover
	}: {
		/** The business; undefined while it loads, null if there's no such business. */
		detail: ExploreBusinessDetail | null | undefined;
		/** The pin pointed at on the map (e.g. "business:coquine"): its card lights up. */
		highlightedKey?: string | null;
		/** A business's page (resolved), for its card's link. */
		hrefFor: (slug: string) => string;
		/** A buyer or seller was clicked: open its sheet on top. */
		onopenbusiness: (slug: string) => void;
		/** A pickup spot was clicked: open its sheet on top. */
		onopenplace: (key: string) => void;
		/** The mouse moved onto a card (its pin's key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();

	/** A business in one of the sheet's lists, with its latest orders. */
	type Trader = ExploreListedBusiness & { orders: ExploreOrder[] };

	/** Businesses grouped by the kind they're listed under, in the card's order. */
	function grouped(businesses: Trader[]) {
		const kinds = [...new Set(businesses.map((business) => business.groupKind))];
		return inCountOrder(
			kinds.map((kind) => ({
				kind,
				businesses: businesses.filter((business) => business.groupKind === kind)
			}))
		);
	}

	/** Its website's address without "https://www." (e.g. "gatheringtogetherfarm.com"). */
	function websiteLabel(website: string) {
		try {
			return new URL(website).hostname.replace(/^www\./, '');
		} catch {
			return website;
		}
	}
</script>

<!-- A Sales or Purchases list: the counted line, then each business's card and its orders. -->
{#snippet traderList(line: LabeledLine, businesses: Trader[], ordersLabel: string)}
	{#if line}<ExploreResultsLabeledLine {line} />{/if}
	{#each grouped(businesses) as group (group.kind)}
		<p class="-mb-1 text-xs font-semibold text-muted-foreground">
			{kindHeading(group.kind)} ({group.businesses.length})
		</p>
		{#each group.businesses as business (business.slug)}
			<div class="flex flex-col gap-2">
				<ExploreResultsCard
					{business}
					href={hrefFor(business.slug)}
					highlighted={highlightedKey === businessPinKey(business.slug)}
					onopen={onopenbusiness}
					onhover={(slug) => onhover?.(slug ? businessPinKey(slug) : null)}
				/>
				<ExploreSheetsOrders orders={business.orders} label="{ordersLabel}: {business.name}" />
			</div>
		{/each}
	{/each}
{/snippet}

{#if detail === undefined}
	<p class="py-4 text-muted-foreground">Loading…</p>
{:else if detail === null}
	<p class="py-4 text-muted-foreground">This business isn't on yaycsa.</p>
{:else}
	{@const name = detail.name}
	<div data-slot="explore-sheets-business" class="flex flex-col gap-6 pt-1">
		{#if detail.photos[0]}
			<img
				src={detail.photos[0]}
				alt=""
				referrerpolicy="no-referrer"
				onerror={(event) => ((event.currentTarget as HTMLImageElement).hidden = true)}
				class="aspect-[5/2] w-full rounded-xl bg-muted object-cover"
			/>
		{/if}

		<div class="flex flex-col gap-0.5 text-muted-foreground">
			<ExploreResultsFacts business={{ ...detail, distanceMeters: null }} lines={['offers']} />
			{#if detail.website}
				<!-- Its own website, outside the app, so resolve() doesn't apply. -->
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href={detail.website}
					target="_blank"
					rel="noopener"
					class="mt-1 w-fit text-primary underline-offset-4 hover:underline"
				>
					{websiteLabel(detail.website)}
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/if}
		</div>

		{#if detail.photos.length > 1}
			<ExploreResultsPhotos photos={detail.photos.slice(1)} size="large" />
		{/if}

		{#if detail.pickups.length > 0}
			<ExploreSheetsSection title="Pick up" tone="pickup">
				{#each detail.pickups as pickup (pickup.optionName)}
					<ExploreSheetsPlaceCard
						place={pickup}
						title={pickup.optionName}
						schedule={pickup.schedule}
						highlighted={highlightedKey === locationPinKey(pickup.key)}
						onopen={onopenplace}
						{onhover}
					/>
				{/each}
			</ExploreSheetsSection>
		{/if}

		{#if detail.deliveries.length > 0}
			<ExploreSheetsSection title="Delivery">
				{#each detail.deliveries as delivery (delivery.name)}
					<ExploreSheetsDeliveryCard {delivery} />
				{/each}
			</ExploreSheetsSection>
		{/if}

		{#if detail.buyers.length > 0}
			<!-- "Find Gathering Together Farm food at" (Joe, 2026-11-28); the name keeps its capitals. -->
			{#snippet salesTitle()}
				Find <span class="normal-case">{name}</span> food at
			{/snippet}
			<ExploreSheetsSection title={salesTitle} tone="buyer">
				{@render traderList(salesLine(detail.sells), detail.buyers, 'Recent orders')}
			</ExploreSheetsSection>
		{/if}

		{#if detail.sellers.length > 0}
			{#snippet purchasesTitle()}
				<span class="normal-case">{name}</span> buys from
			{/snippet}
			<ExploreSheetsSection title={purchasesTitle} tone="seller">
				{@render traderList(purchasesLine(detail.buys), detail.sellers, 'Recent purchases')}
			</ExploreSheetsSection>
		{/if}
	</div>
{/if}

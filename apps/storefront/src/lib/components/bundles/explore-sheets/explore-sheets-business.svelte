<!--
	A business's sheet on Explore (/@slug), a rough draft (Joe, 2026-11-26/27/28), top to bottom
	(its name is the sheet's title):
	- its kinds and town ("Farm · Restaurant · Store · Philomath, OR");
	- its rating and sales, then % to YAYCSA; its website;
	- its photos in a row (no cover photo, Joe 2026-11-28);
	- tabs that say how many each holds (Joe, 2026-11-28; more will come), opening on the first
	  that has something. The tab names say what's in them, so there are no titles under them,
	  only small group labels with a dot in the color of their pins on the map:
	  - Offers: its pickups as place cards, each saying when it's open (each opens that place's
	    sheet), and its deliveries as cards with their days, order deadline, area and money;
	  - Sales: every business that buys from it, by kind, as its full card (each opens its
	    sheet) with "Purchases from Gathering Together Farm:" and those orders inside it;
	  - Purchases: every business it buys from, the same way ("Sales to Market of Choice:").
	Every business can both sell and buy; a tab with nothing yet says so. Ideas for later
	(reviews, calendar) are in design/explore.md, "Business page ideas".
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type {
		ExploreBusinessDetail,
		ExploreListedBusiness,
		ExploreOrder,
		ExploreRating
	} from '#lib/api/shop/explore-types.ts';
	import * as Tabs from '#lib/components/bits-shadcn/tabs/index.ts';
	import {
		ExploreResultsCard,
		ExploreResultsKinds,
		ExploreResultsPhotos,
		inCountOrder,
		kindHeading,
		ratingText,
		townText
	} from '#lib/components/bundles/explore-results/index.ts';
	import ExploreSheetsDeliveryCard from './explore-sheets-delivery-card.svelte';
	import ExploreSheetsPlaceCard from './explore-sheets-place-card.svelte';
	import {
		businessPinKey,
		locationPinKey,
		sheetPinTones,
		type SheetPinTone
	} from './explore-sheets-pins.ts';

	let {
		detail,
		highlightedKey = null,
		hrefFor,
		here = null,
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
		/** The map's center: its pickups say how far they are from it. null before the map loads. */
		here?: [number, number] | null;
		/** A buyer or seller was clicked: open its sheet on top. */
		onopenbusiness: (slug: string) => void;
		/** A pickup spot was clicked: open its sheet on top. */
		onopenplace: (key: string) => void;
		/** The mouse moved onto a card (its pin's key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();

	/** A business in one of the sheet's lists, with its latest orders. */
	type Trader = ExploreListedBusiness & { orders: ExploreOrder[] };

	/** The sheet's tabs. */
	type SheetTab = 'offers' | 'sales' | 'purchases';

	/** True when it has a pickup or a delivery to show on the Offers tab. */
	const hasOffers = $derived(
		!!detail && (detail.pickups.length > 0 || detail.deliveries.length > 0)
	);

	/**
	 * The tab it opens on: the first with something in it (Offers, then Sales, then
	 * Purchases), so a restaurant that only buys opens on Purchases.
	 */
	const firstTab: SheetTab = $derived(
		hasOffers
			? 'offers'
			: detail?.buyers.length
				? 'sales'
				: detail?.sellers.length
					? 'purchases'
					: 'offers'
	);

	/** The tab the person picked, or null until they pick one. */
	let chosenTab = $state<SheetTab | null>(null);

	/** The tab showing: the one picked, or else the first with something in it. */
	const tab = $derived(chosenTab ?? firstTab);

	/**
	 * Each tab's label with how many it holds (Joe, 2026-11-28): "17 offers" (its pickups and
	 * deliveries), "126 sales" and "12 purchases" (orders).
	 */
	const tabLabels = $derived.by(() => {
		const count = (amount: number, one: string, many: string) =>
			`${amount} ${amount === 1 ? one : many}`;
		return {
			offers: count(
				(detail?.pickups.length ?? 0) + (detail?.deliveries.length ?? 0),
				'offer',
				'offers'
			),
			sales: count(detail?.orderCounts.sales ?? 0, 'sale', 'sales'),
			purchases: count(detail?.orderCounts.purchases ?? 0, 'purchase', 'purchases')
		};
	});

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

<!-- A small group label, "Restaurants (20)", with a dot in its pins' color when they have one. -->
{#snippet groupLabel(label: string, count: number, tone?: SheetPinTone)}
	<p class="-mb-1 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
		{#if tone}
			<span
				aria-hidden="true"
				class="size-2 shrink-0 rounded-full ring-2 ring-white"
				style:background-color="var({sheetPinTones[tone]})"
			></span>
		{/if}
		{label} ({count})
	</p>
{/snippet}

<!--
	A Sales or Purchases list: each business's card, by kind, with, inside it in place of its
	own Sales and Purchases rows, the orders between the two, titled e.g. "Purchases from
	Gathering Together Farm:" (Joe, 2026-11-28; `ordersTitle` writes it), with its rating on
	that side: a buyer's in the Sales list (tone "buyer"), a seller's in the Purchases list.
-->
{#snippet traderList(
	businesses: Trader[],
	tone: 'buyer' | 'seller',
	ordersLabel: string,
	ordersTitle: Snippet
)}
	{#each grouped(businesses) as group (group.kind)}
		{@render groupLabel(kindHeading(group.kind), group.businesses.length, tone)}
		{#each group.businesses as business (business.slug)}
			<ExploreResultsCard
				{business}
				href={hrefFor(business.slug)}
				highlighted={highlightedKey === businessPinKey(business.slug)}
				dealings={{
					title: ordersTitle,
					rating: tone === 'buyer' ? business.buyerRating : business.sellerRating,
					orders: business.orders,
					label: `${ordersLabel}: ${business.name}`
				}}
				onopen={onopenbusiness}
				onhover={(slug) => onhover?.(slug ? businessPinKey(slug) : null)}
			/>
		{/each}
	{/each}
{/snippet}

<!--
	The business's own rating on a tab's side, first in the tab (Joe, 2026-11-28: seller
	ratings on Sales, buyer ratings on Purchases). Nothing when it has none.
-->
{#snippet ownRating(rating: ExploreRating | null)}
	{#if rating}
		<p data-slot="explore-results-rating" class="text-sidebar-foreground/85">
			{ratingText(rating)}
		</p>
	{/if}
{/snippet}

<!-- A tab with nothing in it yet. -->
{#snippet nothingYet(text: string)}
	<p class="py-2 text-muted-foreground">{text}</p>
{/snippet}

{#if detail === undefined}
	<p class="py-4 text-muted-foreground">Loading…</p>
{:else if detail === null}
	<p class="py-4 text-muted-foreground">This business isn't on yaycsa.</p>
{:else}
	{@const name = detail.name}
	<div data-slot="explore-sheets-business" class="flex flex-col gap-6 pt-1">
		<div class="flex flex-col gap-0.5 text-muted-foreground">
			<ExploreResultsKinds kinds={detail.businessKinds} town={townText(detail)} />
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

		{#if detail.photos.length > 0}
			<ExploreResultsPhotos photos={detail.photos} size="large" />
		{/if}

		<!-- Offers, Sales, Purchases (Joe, 2026-11-28; more tabs later). -->
		<Tabs.Root value={tab} onValueChange={(value) => (chosenTab = value as SheetTab)} class="gap-4">
			<!-- The cards' tint (Joe, 2026-11-28), in place of shadcn's muted gray. -->
			<Tabs.List class="w-full bg-sidebar-tint">
				<Tabs.Trigger value="offers">{tabLabels.offers}</Tabs.Trigger>
				<Tabs.Trigger value="sales">{tabLabels.sales}</Tabs.Trigger>
				<Tabs.Trigger value="purchases">{tabLabels.purchases}</Tabs.Trigger>
			</Tabs.List>

			<Tabs.Content value="offers" class="flex flex-col gap-3">
				{#if detail.pickups.length > 0}
					{@render groupLabel('Pickup', detail.pickups.length, 'pickup')}
					{#each detail.pickups as pickup (pickup.optionName)}
						<ExploreSheetsPlaceCard
							place={pickup}
							title={pickup.optionName}
							schedule={pickup.schedule}
							from={here}
							highlighted={highlightedKey === locationPinKey(pickup.key)}
							onopen={onopenplace}
							{onhover}
						/>
					{/each}
				{/if}
				{#if detail.deliveries.length > 0}
					{@render groupLabel('Delivery', detail.deliveries.length)}
					{#each detail.deliveries as delivery (delivery.name)}
						<ExploreSheetsDeliveryCard {delivery} />
					{/each}
				{/if}
				{#if !hasOffers}
					{@render nothingYet('No pickups or deliveries on yaycsa yet.')}
				{/if}
			</Tabs.Content>

			<Tabs.Content value="sales" class="flex flex-col gap-3">
				{@render ownRating(detail.sellerRating)}
				{#if detail.buyers.length > 0}
					<!-- Each buyer's orders from this business; the name keeps its capitals. -->
					{#snippet purchasesFromHere()}
						Purchases from <span class="normal-case">{name}</span>:
					{/snippet}
					{@render traderList(detail.buyers, 'buyer', 'Recent orders', purchasesFromHere)}
				{:else}
					{@render nothingYet('No sales on yaycsa yet.')}
				{/if}
			</Tabs.Content>

			<Tabs.Content value="purchases" class="flex flex-col gap-3">
				{@render ownRating(detail.buyerRating)}
				{#if detail.sellers.length > 0}
					{#snippet salesToHere()}
						Sales to <span class="normal-case">{name}</span>:
					{/snippet}
					{@render traderList(detail.sellers, 'seller', 'Recent purchases', salesToHere)}
				{:else}
					{@render nothingYet('No purchases on yaycsa yet.')}
				{/if}
			</Tabs.Content>
		</Tabs.Root>
	</div>
{/if}

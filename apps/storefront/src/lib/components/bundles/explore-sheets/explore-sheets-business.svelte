<!--
	A business's sheet on Explore (/@slug), a rough draft (Joe, 2026-11-26/27/28), top to bottom
	(its name is the sheet's title):
	- its kinds and town ("Farm · Restaurant · Store · Philomath, OR");
	- its rating and sales, then % to YAYCSA; its website;
	- its photos in a row (no cover photo, Joe 2026-11-28);
	- tabs that say how many each holds (Joe, 2026-11-28; more will come), opening on the first
	  that has something. The tab names say what's in them, so there are no titles under them,
	  only a row of checkboxes when the tab has something (Joe, 2026-12-01; all ticked to
	  start, each tab its own): "pickup" and "delivery" on Offers, "farms", "restaurants",
	  "stores" and "distributors" on Sales and Purchases (by the kind each is listed under):
	  - Offers: its pickups, then its deliveries, as offer cards with no group labels (Joe,
	    2026-12-01: each card's second line starts "pickup" or "delivery" after its icon), each
	    ending in its button ("order for pickup", "order for delivery" or "see menu"), which
	    opens the offer's sheet on top, as does a click on the card (ExploreSheetsOfferCard);
	  - Sales: every business that buys from it, by kind (small group labels with a dot in the
	    color of their pins on the map), as its full card (each opens its sheet) with
	    "Purchases from Gathering Together Farm:" and those orders inside it;
	  - Purchases: every business it buys from, the same way ("Sales to Market of Choice:").
	Every business can both sell and buy; a tab with nothing yet says so. Ideas for later
	(reviews, calendar) are in design/explore.md, "Business page ideas".
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type {
		BusinessKind,
		ExploreBusinessDetail,
		ExploreListedBusiness,
		ExploreOrder,
		ExploreRating
	} from '#lib/api/shop/explore-types.ts';
	import * as Tabs from '#lib/components/bits-shadcn/tabs/index.ts';
	import { CheckboxRow } from '#lib/components/blocks/checkbox-row/index.ts';
	import {
		ExploreResultsCard,
		ExploreResultsKinds,
		ExploreResultsPhotos,
		inCountOrder,
		kindHeading,
		ratingText,
		townText
	} from '#lib/components/bundles/explore-results/index.ts';
	import ExploreSheetsOfferCard from './explore-sheets-offer-card.svelte';
	import { offersOf, type SheetOffer } from './explore-sheets-offers.ts';
	import {
		businessPinKey,
		explorePinTones,
		kindPinTone,
		locationPinKey,
		type ExplorePinTone
	} from './explore-sheets-pins.ts';

	let {
		detail,
		highlightedKey = null,
		hrefFor,
		here = null,
		onopenbusiness,
		onopenplace,
		onopenoffer,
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
		/** A pickup's "N sellers offer pickup here" was clicked: open the place's sheet on top. */
		onopenplace: (key: string) => void;
		/** An offer card or its button was clicked: open the offer's sheet on top (its key). */
		onopenoffer: (key: string) => void;
		/** The mouse moved onto a card (its pin's key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();

	/** A business in one of the sheet's lists, with its latest orders. */
	type Trader = ExploreListedBusiness & { orders: ExploreOrder[] };

	/** The sheet's tabs. */
	type SheetTab = 'offers' | 'sales' | 'purchases';

	/** Its pickups, then its deliveries, as the Offers tab's cards; empty while it loads. */
	const offers = $derived(detail ? offersOf(detail) : []);

	/** True when it has a pickup or a delivery to show on the Offers tab. */
	const hasOffers = $derived(offers.length > 0);

	/** The Offers tab's checkboxes (Joe, 2026-12-01): its pickups and its deliveries. */
	const offerKindBoxes = [
		{ value: 'pickup', label: 'Pickup' },
		{ value: 'delivery', label: 'Delivery' }
	] as const;

	/**
	 * The Sales and Purchases tabs' checkboxes (Joe, 2026-12-01): the kinds of business, in
	 * the order a card lists them ("farm · restaurant · store").
	 */
	const businessKindBoxes: readonly { value: BusinessKind; label: string }[] = [
		{ value: 'farm', label: 'Farms' },
		{ value: 'restaurant', label: 'Restaurants' },
		{ value: 'store', label: 'Stores' },
		{ value: 'distributor', label: 'Distributors' }
	];

	/** The kinds of offer the Offers tab shows (its ticked boxes): both to start. */
	let shownOfferKinds = $state<SheetOffer['kind'][]>(['pickup', 'delivery']);

	/** The kinds of buyer the Sales tab shows (its ticked boxes): all to start. */
	let shownBuyerKinds = $state<BusinessKind[]>(businessKindBoxes.map((box) => box.value));

	/** The kinds of seller the Purchases tab shows (its ticked boxes): all to start. */
	let shownSellerKinds = $state<BusinessKind[]>(businessKindBoxes.map((box) => box.value));

	/** The offers whose kind is ticked, as the Offers tab lists them. */
	const shownOffers = $derived(offers.filter((offer) => shownOfferKinds.includes(offer.kind)));

	/** The buyers listed under a ticked kind, as the Sales tab lists them. */
	const shownBuyers = $derived(
		detail ? detail.buyers.filter((buyer) => shownBuyerKinds.includes(buyer.groupKind)) : []
	);

	/** The sellers listed under a ticked kind, as the Purchases tab lists them. */
	const shownSellers = $derived(
		detail ? detail.sellers.filter((seller) => shownSellerKinds.includes(seller.groupKind)) : []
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

<!--
	A small group label, "Restaurants 20" (the count without parentheses, like the cards' lines,
	Joe 2026-12-01), with a dot in its pins' color when they have one.
-->
{#snippet groupLabel(label: string, count: number, tone?: ExplorePinTone)}
	<p class="-mb-1 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
		{#if tone}
			<span
				aria-hidden="true"
				class="size-2 shrink-0 rounded-full ring-2 ring-white"
				style:background-color="var({explorePinTones[tone]})"
			></span>
		{/if}
		{`${label} ${count}`}
	</p>
{/snippet}

<!--
	A Sales or Purchases list: each business's card, by kind, with, inside it in place of its
	own Sales and Purchases rows, the orders between the two, titled e.g. "Purchases from
	Gathering Together Farm:" (Joe, 2026-11-28; `ordersTitle` writes it). No Offers or ratings
	on these cards (Joe, 2026-11-30): only the orders between the two.
-->
{#snippet traderList(businesses: Trader[], ordersLabel: string, ordersTitle: Snippet)}
	{#each grouped(businesses) as group (group.kind)}
		{@render groupLabel(kindHeading(group.kind), group.businesses.length, kindPinTone(group.kind))}
		{#each group.businesses as business (business.slug)}
			<ExploreResultsCard
				{business}
				href={hrefFor(business.slug)}
				highlighted={highlightedKey === businessPinKey(business.slug)}
				dealings={{
					title: ordersTitle,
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
					class="-mt-px w-fit text-link underline-offset-4 hover:underline"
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

			<!-- Cards 16px apart, like the list's (Joe, 2026-12-01). -->
			<!--
				Each tab with something in it starts with its checkboxes (Joe, 2026-12-01): pickup and
				delivery over the offers, the kinds of business over the sales and purchases.
			-->
			<Tabs.Content value="offers" class="flex flex-col gap-4">
				{#if hasOffers}
					<CheckboxRow
						legend="Show offers"
						options={offerKindBoxes}
						bind:checked={shownOfferKinds}
					/>
					{#each shownOffers as offer (offer.key)}
						<ExploreSheetsOfferCard
							{offer}
							from={here}
							highlighted={offer.kind === 'pickup' &&
								highlightedKey === locationPinKey(offer.pickup.key)}
							onopen={onopenoffer}
							{onopenplace}
							{onhover}
						/>
					{:else}
						{@render nothingYet('Nothing to show with these boxes unticked.')}
					{/each}
				{:else}
					{@render nothingYet('No pickups or deliveries on yaycsa yet.')}
				{/if}
			</Tabs.Content>

			<Tabs.Content value="sales" class="flex flex-col gap-4">
				{#if detail.buyers.length > 0}
					<CheckboxRow
						legend="Show sales to"
						options={businessKindBoxes}
						bind:checked={shownBuyerKinds}
					/>
				{/if}
				{@render ownRating(detail.sellerRating)}
				{#if detail.buyers.length > 0}
					<!-- Each buyer's orders from this business; the name keeps its capitals. -->
					{#snippet purchasesFromHere()}
						Purchases from <span class="normal-case">{name}</span>:
					{/snippet}
					{#if shownBuyers.length > 0}
						{@render traderList(shownBuyers, 'Recent orders', purchasesFromHere)}
					{:else}
						{@render nothingYet('Nothing to show with these boxes unticked.')}
					{/if}
				{:else}
					{@render nothingYet('No sales on yaycsa yet.')}
				{/if}
			</Tabs.Content>

			<Tabs.Content value="purchases" class="flex flex-col gap-4">
				{#if detail.sellers.length > 0}
					<CheckboxRow
						legend="Show purchases from"
						options={businessKindBoxes}
						bind:checked={shownSellerKinds}
					/>
				{/if}
				{@render ownRating(detail.buyerRating)}
				{#if detail.sellers.length > 0}
					{#snippet salesToHere()}
						Sales to <span class="normal-case">{name}</span>:
					{/snippet}
					{#if shownSellers.length > 0}
						{@render traderList(shownSellers, 'Recent purchases', salesToHere)}
					{:else}
						{@render nothingYet('Nothing to show with these boxes unticked.')}
					{/if}
				{:else}
					{@render nothingYet('No purchases on yaycsa yet.')}
				{/if}
			</Tabs.Content>
		</Tabs.Root>
	</div>
{/if}

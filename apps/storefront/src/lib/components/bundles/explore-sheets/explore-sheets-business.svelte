<!--
	A business's sheet on Explore (/@slug), a rough draft (Joe, 2026-11-26/27/28), top to bottom
	(its name is the sheet's title):
	- its kinds and town ("Farm · Restaurant · Store · Philomath, OR");
	- its rating and sales, then % to YAYCSA; its website;
	- its photos in a row (no cover photo, Joe 2026-11-28);
	- tabs that say how many each holds (Joe, 2026-11-28; more will come), opening on the first
	  that has something. They're the page's navigation (Joe, 2026-12-16): big, bold,
	  capitalized ("17 Offers"), each a card with the one showing in amber, and they stick to
	  the top while the sheet scrolls. The tab
	  names say what's in them, so there are no titles under them,
	  only a row of checkboxes when the tab has something (`filters`, Joe 2026-12-01/14; all
	  ticked to start, each tab its own, and the map's pins follow them): "order pickup",
	  "order delivery" and "on-site menu" on Offers, "farms", "restaurants", "stores" and
	  "distributors" on Sales and Purchases (by the kind each is listed under):
	  - Offers: its pickups, then its deliveries, as offer cards with no group labels (Joe,
	    2026-12-01: each card's second line starts "pickup", "delivery" or, for an on-site
	    one, "open" after its icon), each ending in its button ("order pickup", "order
	    delivery" or "on-site menu", like the boxes), which opens the offer's sheet on top, as
	    does a click on the card (ExploreSheetsOfferCard);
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
		ExploreKindGroup,
		ExploreListedBusiness,
		ExploreOrder
	} from '#lib/api/shop/explore-types.ts';
	import * as Tabs from '#lib/components/bits-shadcn/tabs/index.ts';
	import { CheckboxRow } from '#lib/components/blocks/checkbox-row/index.ts';
	import {
		PrimaryTabsList,
		PrimaryTabsTrigger
	} from '#lib/components/blocks/primary-tabs/index.ts';
	import { stuckToTop } from '#lib/components/attachments/stuck-to-top.ts';
	import {
		ExploreResultsCard,
		ExploreResultsKinds,
		ExploreResultsPhotos,
		kindHeading,
		ratingText,
		townText
	} from '#lib/components/bundles/explore-results/index.ts';
	import {
		businessKindBoxes,
		offerBoxes,
		type BusinessSheetFilters
	} from './explore-sheets-filters.svelte.ts';
	import ExploreSheetsOfferCard from './explore-sheets-offer-card.svelte';
	import { offersOf } from './explore-sheets-offers.ts';
	import {
		businessPinKey,
		explorePinTones,
		kindPinTone,
		locationPinKey
	} from './explore-sheets-pins.ts';

	let {
		detail,
		filters,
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
		/**
		 * The checkboxes under its tabs: the page ticks them, and the map's pins (drawn by the
		 * page that owns this) follow them.
		 */
		filters: BusinessSheetFilters;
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

	/**
	 * The offers whose box is ticked ("order pickup", "order delivery", "on-site options"), as
	 * the Offers tab lists them.
	 */
	const shownOffers = $derived(offers.filter((offer) => filters.showsOffer(offer)));

	/** The buyers listed under a ticked kind, as the Sales tab lists them. */
	const shownBuyers = $derived(
		detail ? detail.buyers.filter((buyer) => filters.showsBuyer(buyer)) : []
	);

	/** The sellers listed under a ticked kind, as the Purchases tab lists them. */
	const shownSellers = $derived(
		detail ? detail.sellers.filter((seller) => filters.showsSeller(seller)) : []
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
	 * Each tab's label with how many it holds (Joe, 2026-11-28): "17 Offers" (its pickups and
	 * deliveries), "126 Sales" and "12 Purchases" (orders). Capitalized (Joe, 2026-12-16: the
	 * tabs are the page's navigation), so the tabs keep their capitals (normal-case).
	 */
	const tabLabels = $derived.by(() => {
		const count = (amount: number, one: string, many: string) =>
			`${amount} ${amount === 1 ? one : many}`;
		return {
			offers: count(
				(detail?.pickups.length ?? 0) + (detail?.deliveries.length ?? 0),
				'Offer',
				'Offers'
			),
			sales: count(detail?.orderCounts.sales ?? 0, 'Sale', 'Sales'),
			purchases: count(detail?.orderCounts.purchases ?? 0, 'Purchase', 'Purchases')
		};
	});

	/**
	 * Businesses grouped by the kind they're listed under, always farms first, then
	 * restaurants, stores, distributors (Joe, 2026-12-16: the checkboxes' order), each with
	 * its line's numbers from `groups` (undefined if it has none).
	 */
	function grouped(businesses: Trader[], groups: ExploreKindGroup[]) {
		return businessKindBoxes
			.map((box) => ({
				kind: box.value,
				line: groups.find((group) => group.kind === box.value),
				businesses: businesses.filter((business) => business.groupKind === box.value)
			}))
			.filter((group) => group.businesses.length > 0);
	}

	/** "95 sales · ★ 4.7": a group's orders (`one` / `many` say what they are) and its rating. */
	function groupNumbers(line: ExploreKindGroup | undefined, one: string, many: string) {
		if (!line) return '';
		return [`${line.orders} ${line.orders === 1 ? one : many}`, ratingText(line.rating)]
			.filter(Boolean)
			.join(' · ');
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
	The line over each group on Sales and Purchases (Joe, 2026-12-16), one line: on the left
	the kind with a dot in its pins' color ("Restaurants"), on the right how many sales (or
	purchases) and the rating that kind gave this business ("95 sales · ★ 4.7"). The reviews
	are split by group, so there's no single rating at the top of the tab.
-->
{#snippet groupLine(kind: BusinessKind, numbers: string)}
	<p
		data-slot="explore-sheets-group-line"
		class="-mb-1 flex items-center justify-between gap-3 text-xs font-semibold text-muted-foreground"
	>
		<span class="flex items-center gap-2">
			<span
				aria-hidden="true"
				class="size-2 shrink-0 rounded-full ring-2 ring-white"
				style:background-color="var({explorePinTones[kindPinTone(kind)]})"
			></span>
			{kindHeading(kind)}
		</span>
		{#if numbers}<span>{numbers}</span>{/if}
	</p>
{/snippet}

<!--
	A Sales or Purchases list: each business's card, by kind (farms, restaurants, stores,
	distributors), under its group's line, with, inside it in place of its own Sales and
	Purchases rows, the orders between the two, titled e.g. "Purchases from Gathering Together
	Farm:" (Joe, 2026-11-28; `ordersTitle` writes it). No Offers or ratings on these cards
	(Joe, 2026-11-30): only the orders between the two. `one` / `many` name the orders in the
	group lines ("sale" / "sales").
-->
{#snippet traderList(
	businesses: Trader[],
	groups: ExploreKindGroup[],
	one: string,
	many: string,
	ordersLabel: string,
	ordersTitle: Snippet
)}
	{#each grouped(businesses, groups) as group (group.kind)}
		{@render groupLine(group.kind, groupNumbers(group.line, one, many))}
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
			<!--
				The tabs are the page's navigation (Joe, 2026-12-16), so they catch the eye right
				after the name: tall, big and bold, capitalized, each its own card, the one showing
				in amber (PrimaryTabsList / PrimaryTabsTrigger). They stick under the sheet's title
				row while it scrolls (top-3: the sheet's content starts 12px up inside that row),
				full width, with the sheet header's nearly solid background (--sheet-bar) and a thin
				edge only while stuck (stuckToTop sets data-stuck), so with the title row (the same
				background once scrolled) they read as one header; elsewhere the see-through sheet
				shows. The bar's 8px around the
				tabs (py-2) is taken back by its margins (-my-2), so the tabs sit where they did.
			-->
			<div
				{@attach stuckToTop}
				data-slot="explore-sheets-business-tabs"
				class="sticky top-3 z-10 -mx-4 -my-2 px-4 py-2 data-stuck:border-b data-stuck:border-card-edge data-stuck:bg-sheet-bar"
			>
				<!-- Choice-card tabs: the one showing in amber (Joe, 2026-12-16). -->
				<PrimaryTabsList>
					<PrimaryTabsTrigger value="offers">{tabLabels.offers}</PrimaryTabsTrigger>
					<PrimaryTabsTrigger value="sales">{tabLabels.sales}</PrimaryTabsTrigger>
					<PrimaryTabsTrigger value="purchases">{tabLabels.purchases}</PrimaryTabsTrigger>
				</PrimaryTabsList>
			</div>

			<!-- Cards 16px apart, like the list's (Joe, 2026-12-01). -->
			<!--
				Each tab with something in it starts with its checkboxes (Joe, 2026-12-01/14): order
				pickup, order delivery and on-site options over the offers, the kinds of business over
				the sales and purchases. They tick `filters`, which the map's pins follow too.
			-->
			<Tabs.Content value="offers" class="flex flex-col gap-4">
				{#if hasOffers}
					<CheckboxRow
						legend="Show offers"
						options={offerBoxes}
						bind:checked={() => filters.offers, (ticked) => (filters.offers = ticked)}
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
						bind:checked={() => filters.buyers, (ticked) => (filters.buyers = ticked)}
					/>
				{/if}
				{#if detail.buyers.length > 0}
					<!-- Each buyer's orders from this business; the name keeps its capitals. -->
					{#snippet purchasesFromHere()}
						Purchases from <span class="normal-case">{name}</span>:
					{/snippet}
					{#if shownBuyers.length > 0}
						{@render traderList(
							shownBuyers,
							detail.salesGroups,
							'sale',
							'sales',
							'Recent orders',
							purchasesFromHere
						)}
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
						bind:checked={() => filters.sellers, (ticked) => (filters.sellers = ticked)}
					/>
				{/if}
				{#if detail.sellers.length > 0}
					{#snippet salesToHere()}
						Sales to <span class="normal-case">{name}</span>:
					{/snippet}
					{#if shownSellers.length > 0}
						{@render traderList(
							shownSellers,
							detail.purchaseGroups,
							'purchase',
							'purchases',
							'Recent purchases',
							salesToHere
						)}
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

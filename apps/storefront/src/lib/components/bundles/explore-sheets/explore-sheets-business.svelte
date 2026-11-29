<!--
	A business's sheet on Explore (/@slug), a rough draft (Joe, 2026-11-26/27/28), top to bottom:
	- a cover photo (its first photo);
	- its facts (kinds, rating and town, % to YAYCSA); its website;
	- the rest of its photos;
	- tabs (Joe, 2026-11-28; more will come), opening on the first that has something:
	  - Offers: its Offers line; Pick up: its farmstand, markets and CSA spots as place cards,
	    each saying when it's open (each opens that place's sheet); Delivery: its delivery
	    options as cards, with their days, order deadline, area and money;
	  - Sales, "Find Gathering Together Farm food at": its Sales line, then every business that
	    buys from it, by kind, as its full card (each opens its sheet), with "Purchases from
	    Gathering Together Farm:" and a sideways row of those orders under it;
	  - Purchases, "Market of Choice buys from": its Purchases line, then every business it
	    buys from, the same way ("Sales to Market of Choice:").
	Every business can both sell and buy; a tab with nothing yet says so. Each list's title has
	a dot in the color of its pins on the map. Ideas for later (reviews, calendar) are in
	design/explore.md, "Business page ideas".
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type {
		ExploreBusinessDetail,
		ExploreListedBusiness,
		ExploreOrder
	} from '#lib/api/shop/explore-types.ts';
	import * as Tabs from '#lib/components/bits-shadcn/tabs/index.ts';
	import {
		ExploreResultsCard,
		ExploreResultsFacts,
		ExploreResultsLabeledLine,
		ExploreResultsPhotos,
		inCountOrder,
		kindHeading,
		offersLine,
		purchasesLine,
		salesLine,
		type LabeledLine
	} from '#lib/components/bundles/explore-results/index.ts';
	import ExploreSheetsDeliveryCard from './explore-sheets-delivery-card.svelte';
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

<!--
	A Sales or Purchases list: the counted line, then each business's card with, inside it in
	place of its own Sales and Purchases rows, the orders between the two, titled e.g.
	"Purchases from Gathering Together Farm:" (Joe, 2026-11-28; `ordersTitle` writes it).
-->
{#snippet traderList(
	line: LabeledLine,
	businesses: Trader[],
	ordersLabel: string,
	ordersTitle: Snippet
)}
	{#if line}<ExploreResultsLabeledLine {line} />{/if}
	{#each grouped(businesses) as group (group.kind)}
		<p class="-mb-1 text-xs font-semibold text-muted-foreground">
			{kindHeading(group.kind)} ({group.businesses.length})
		</p>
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
	{@const offers = offersLine(detail.sells)}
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
			<ExploreResultsFacts business={{ ...detail, distanceMeters: null }} />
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

		<!-- Offers, Sales, Purchases (Joe, 2026-11-28; more tabs later). -->
		<Tabs.Root value={tab} onValueChange={(value) => (chosenTab = value as SheetTab)} class="gap-4">
			<Tabs.List class="w-full">
				<Tabs.Trigger value="offers">{tabLabels.offers}</Tabs.Trigger>
				<Tabs.Trigger value="sales">{tabLabels.sales}</Tabs.Trigger>
				<Tabs.Trigger value="purchases">{tabLabels.purchases}</Tabs.Trigger>
			</Tabs.List>

			<Tabs.Content value="offers" class="flex flex-col gap-6">
				{#if offers}<ExploreResultsLabeledLine line={offers} />{/if}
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
				{#if !hasOffers}
					{@render nothingYet('No pickups or deliveries on yaycsa yet.')}
				{/if}
			</Tabs.Content>

			<Tabs.Content value="sales" class="flex flex-col gap-6">
				{#if detail.buyers.length > 0}
					<!-- "Find Gathering Together Farm food at" (Joe, 2026-11-28); names keep their capitals. -->
					{#snippet salesTitle()}
						Find <span class="normal-case">{name}</span> food at
					{/snippet}
					{#snippet purchasesFromHere()}
						Purchases from <span class="normal-case">{name}</span>:
					{/snippet}
					<ExploreSheetsSection title={salesTitle} tone="buyer">
						{@render traderList(
							salesLine(detail.sells),
							detail.buyers,
							'Recent orders',
							purchasesFromHere
						)}
					</ExploreSheetsSection>
				{:else}
					{@render nothingYet('No sales on yaycsa yet.')}
				{/if}
			</Tabs.Content>

			<Tabs.Content value="purchases" class="flex flex-col gap-6">
				{#if detail.sellers.length > 0}
					{#snippet purchasesTitle()}
						<span class="normal-case">{name}</span> buys from
					{/snippet}
					{#snippet salesToHere()}
						Sales to <span class="normal-case">{name}</span>:
					{/snippet}
					<ExploreSheetsSection title={purchasesTitle} tone="seller">
						{@render traderList(
							purchasesLine(detail.buys),
							detail.sellers,
							'Recent purchases',
							salesToHere
						)}
					</ExploreSheetsSection>
				{:else}
					{@render nothingYet('No purchases on yaycsa yet.')}
				{/if}
			</Tabs.Content>
		</Tabs.Root>
	</div>
{/if}

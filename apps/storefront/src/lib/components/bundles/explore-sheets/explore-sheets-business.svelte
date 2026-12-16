<!--
	A business's sheet on Explore (/@slug), a rough draft (Joe, 2026-11-26/27/28, 2026-12-16),
	top to bottom (its name is the sheet's title):
	- its cover (its first photo) with its logo over the bottom left and, wide, its name big
	  under it, like Apple Maps (ExploreSheetsBusinessCover; the sheet's title row then only
	  shows once the cover scrolls up under it). No photo: no cover;
	- its kinds and town ("Farm · Restaurant · Store · Philomath, OR"), then its website;
	- its tabs, the page's navigation (Joe, 2026-12-16): Offers, Sales, Purchases, Photos, and
	  a "More ▾" menu (About, Directions, Website, Share). Big, bold and capitalized, each its
	  own card, the one showing in amber (blocks/primary-tabs). They stick to the top while the
	  sheet scrolls. It opens on the first with something in it;
	- under Offers, Sales and Purchases, a row of checkboxes, each with its count ("order
	  pickup 11", Joe 2026-12-16: the counts moved here from the tabs), a box that would count
	  0 left out. All ticked to start, each tab its own (`filters`), and the map's pins follow
	  them:
	  - Offers: "order pickup", "order delivery", "on-site menu" (counting offers), over its
	    pickups, then its deliveries, as offer cards (ExploreSheetsOfferCard), each with its
	    button, in its kind's color like its box;
	  - Sales: "farms", "restaurants", "stores", "distributors", "people" (counting orders),
	    over every business that buys from it, by kind, as its full card (each opens its
	    sheet) with "Purchases from Gathering Together Farm:" and those orders inside it, then
	    the people who bought from it, as review cards (ExploreSheetsPersonCard, no pins). A
	    line over each group: "Restaurants" on the left, "95 sales · ★ 4.7" on the right;
	  - Purchases: every business it buys from, and the people it bought from, the same way
	    ("Sales to Market of Choice:");
	- Photos: all its photos, then the ones people added (ExploreSheetsBusinessPhotos);
	- About (from More): what it is, its address and website (ExploreSheetsBusinessAbout).
	Every business can both sell and buy; a tab with nothing yet says so. Ideas for later
	(calendar) are in design/explore.md, "Business page ideas".
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type {
		ExploreBusinessDetail,
		ExploreKindGroup,
		ExploreListedBusiness,
		ExploreOrder,
		ExplorePersonReview,
		GroupKind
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
		kindHeading,
		ratingText,
		townText
	} from '#lib/components/bundles/explore-results/index.ts';
	import ExploreSheetsBusinessAbout from './explore-sheets-business-about.svelte';
	import ExploreSheetsBusinessCover from './explore-sheets-business-cover.svelte';
	import ExploreSheetsBusinessMore from './explore-sheets-business-more.svelte';
	import ExploreSheetsBusinessPhotos from './explore-sheets-business-photos.svelte';
	import {
		groupBoxes,
		offerBoxes,
		offerBoxOf,
		type BusinessSheetFilters
	} from './explore-sheets-filters.svelte.ts';
	import ExploreSheetsOfferCard from './explore-sheets-offer-card.svelte';
	import { offersOf } from './explore-sheets-offers.ts';
	import ExploreSheetsPersonCard from './explore-sheets-person-card.svelte';
	import {
		businessPinKey,
		explorePinTones,
		kindPinTone,
		locationPinKey,
		type ExplorePinTone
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
		/** A business's page (resolved), for its card's link (and for sharing this one). */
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

	/** The sheet's tabs, and its About (picked from the More menu, shown like a tab). */
	type SheetTab = 'offers' | 'sales' | 'purchases' | 'photos' | 'about';

	/** Its cover photo (its first photo), or undefined when it has none (no cover then). */
	const cover = $derived(detail?.photos[0]);

	/** Its pickups, then its deliveries, as the Offers tab's cards; empty while it loads. */
	const offers = $derived(detail ? offersOf(detail) : []);

	/** True when it has a pickup or a delivery to show on the Offers tab. */
	const hasOffers = $derived(offers.length > 0);

	/** True when businesses or people bought from it: the Sales tab has something. */
	const hasSales = $derived(!!detail && detail.buyers.length + detail.peopleBuyers.length > 0);

	/** True when it bought from businesses or people: the Purchases tab has something. */
	const hasPurchases = $derived(
		!!detail && detail.sellers.length + detail.peopleSellers.length > 0
	);

	/**
	 * The offers whose box is ticked ("order pickup", "order delivery", "on-site menu"), as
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

	/** The people who bought from it, while "people" is ticked on Sales. */
	const shownPeopleBuyers = $derived(
		detail && filters.buyers.includes('person') ? detail.peopleBuyers : []
	);

	/** The people it bought from, while "people" is ticked on Purchases. */
	const shownPeopleSellers = $derived(
		detail && filters.sellers.includes('person') ? detail.peopleSellers : []
	);

	/**
	 * The Offers tab's checkboxes, each with how many offers it holds ("order pickup 11"),
	 * leaving out a box that would count 0 (Joe, 2026-12-16).
	 */
	const offerBoxesHere = $derived(
		offerBoxes
			.map((box) => ({
				...box,
				count: offers.filter((offer) => offerBoxOf(offer) === box.value).length
			}))
			.filter((box) => box.count > 0)
	);

	/**
	 * A Sales or Purchases tab's checkboxes, each with its group's orders ("restaurants 95"),
	 * leaving out a group with none.
	 */
	function groupBoxesFor(groups: ExploreKindGroup[]) {
		return groupBoxes
			.map((box) => ({
				...box,
				count: groups.find((group) => group.kind === box.value)?.orders ?? 0
			}))
			.filter((box) => box.count > 0);
	}

	/**
	 * The tab it opens on: the first with something in it (Offers, then Sales, then
	 * Purchases), so a restaurant that only buys opens on Purchases.
	 */
	const firstTab: SheetTab = $derived(
		hasOffers ? 'offers' : hasSales ? 'sales' : hasPurchases ? 'purchases' : 'offers'
	);

	/** The tab the person picked (or About, from the More menu), or null until they pick one. */
	let chosenTab = $state<SheetTab | null>(null);

	/** The tab showing: the one picked, or else the first with something in it. */
	const tab = $derived(chosenTab ?? firstTab);

	/**
	 * Every photo, for the Photos tab: its own first, then the ones people added with their
	 * reviews, each once.
	 */
	const allPhotos = $derived(
		detail
			? [
					...new Set([
						...detail.photos,
						...[...detail.peopleBuyers, ...detail.peopleSellers].flatMap((person) => person.photos)
					])
				]
			: []
	);

	/**
	 * Businesses grouped by the kind they're listed under, always farms first, then
	 * restaurants, stores, distributors (Joe, 2026-12-16: the checkboxes' order), each with
	 * its line's numbers from `groups` (undefined if it has none).
	 */
	function grouped(businesses: Trader[], groups: ExploreKindGroup[]) {
		return groupBoxes
			.filter((box) => box.value !== 'person')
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

	/** A group's dot color: its pins' (people have no pins, so the places' stone gray). */
	function groupTone(kind: GroupKind): ExplorePinTone {
		return kind === 'person' ? 'place' : kindPinTone(kind);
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
	the group with a dot in its pins' color ("Restaurants", "People"), on the right how many
	sales (or purchases) and the rating that group gave this business ("95 sales · ★ 4.7"). The
	reviews are split by group, so there's no single rating at the top of the tab.
-->
{#snippet groupLine(kind: GroupKind, numbers: string)}
	<p
		data-slot="explore-sheets-group-line"
		class="-mb-1 flex items-center justify-between gap-3 text-xs font-semibold text-muted-foreground"
	>
		<span class="flex items-center gap-2">
			<span
				aria-hidden="true"
				class="size-2 shrink-0 rounded-full ring-2 ring-white"
				style:background-color="var({explorePinTones[groupTone(kind)]})"
			></span>
			{kind === 'person' ? 'People' : kindHeading(kind)}
		</span>
		{#if numbers}<span>{numbers}</span>{/if}
	</p>
{/snippet}

<!--
	A Sales or Purchases list: each business's card, by kind (farms, restaurants, stores,
	distributors), under its group's line, with, inside it in place of its own Sales and
	Purchases rows, the orders between the two, titled e.g. "Purchases from Gathering Together
	Farm:" (Joe, 2026-11-28; `ordersTitle` writes it). No Offers or ratings on these cards
	(Joe, 2026-11-30): only the orders between the two. Then the people, as review cards under
	their own line (Joe, 2026-12-16). `one` / `many` name the orders in the group lines ("sale"
	/ "sales"); `personOne` / `personMany` name a person's on their card ("purchase").
-->
{#snippet traderList(
	businesses: Trader[],
	people: ExplorePersonReview[],
	groups: ExploreKindGroup[],
	words: { one: string; many: string; personOne: string; personMany: string },
	ordersLabel: string,
	ordersTitle: Snippet
)}
	{#each grouped(businesses, groups) as group (group.kind)}
		{@render groupLine(group.kind, groupNumbers(group.line, words.one, words.many))}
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
	{#if people.length > 0}
		{@render groupLine(
			'person',
			groupNumbers(
				groups.find((group) => group.kind === 'person'),
				words.one,
				words.many
			)
		)}
		{#each people as person, index (`${person.name}:${index}`)}
			<ExploreSheetsPersonCard review={person} one={words.personOne} many={words.personMany} />
		{/each}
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
	<div data-slot="explore-sheets-business" class={['flex flex-col gap-6', !cover && 'pt-1']}>
		<div class="flex flex-col gap-0.5 text-muted-foreground">
			{#if cover}
				<ExploreSheetsBusinessCover photo={cover} {name} kinds={detail.businessKinds} />
			{/if}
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

		<Tabs.Root value={tab} onValueChange={(value) => (chosenTab = value as SheetTab)} class="gap-4">
			<!--
				The page's header under its name: the tabs, then the checkboxes of the tab showing,
				then a divider, full width, that sets the header apart from the list scrolling under
				it (Joe, 2026-12-16).
				- The tabs are the page's navigation, so they catch the eye: tall, in the heading
				  font, capitalized, each its own card, the one showing in amber, with "…" (the More
				  menu) beside them looking like one. Words only: the counts are in the checkboxes.
				- The checkboxes sit 12px under the tabs, and the divider 12px under them (10px
				  gaps plus the row's own 2px).
				- The whole header sticks under the sheet's title row while the page scrolls, with
				  the sheet header's solid background (--sheet-bar) only while stuck (stuckToTop sets
				  data-stuck), so with the title row it reads as one header. Stuck, the tabs touch
				  the title row's bottom, so the room over them (the row's own 10px under the name)
				  matches the room under them: top-1 puts the header's 8px of top padding under
				  that row (the sheet's content starts 12px up inside it); md:top-10 under a cover,
				  where the 48px title row lies over the content. In its place in the page, that
				  top padding is taken back by its margin (-mt-2).
			-->
			<div
				{@attach stuckToTop}
				data-slot="explore-sheets-business-tabs"
				class={[
					'sticky top-1 z-10 -mx-4 -mt-2 flex flex-col gap-2.5 border-b border-card-edge px-4 pt-2 pb-2.5 data-stuck:bg-sheet-bar',
					cover && 'md:top-10'
				]}
			>
				<div class="flex gap-1.5">
					<PrimaryTabsList class="min-w-0 flex-1">
						<PrimaryTabsTrigger value="offers">Offers</PrimaryTabsTrigger>
						<PrimaryTabsTrigger value="sales">Sales</PrimaryTabsTrigger>
						<PrimaryTabsTrigger value="purchases">Purchases</PrimaryTabsTrigger>
						<PrimaryTabsTrigger value="photos">Photos</PrimaryTabsTrigger>
					</PrimaryTabsList>
					<ExploreSheetsBusinessMore
						{name}
						point={detail.point}
						website={detail.website}
						shareHref={hrefFor(detail.slug)}
						aboutShowing={tab === 'about'}
						onabout={() => (chosenTab = 'about')}
					/>
				</div>
				<!-- The checkboxes of the tab showing, when it has something to show. -->
				{#if tab === 'offers' && hasOffers}
					<CheckboxRow
						legend="Show offers"
						options={offerBoxesHere}
						class="-mx-4 px-4"
						bind:checked={() => filters.offers, (ticked) => (filters.offers = ticked)}
					/>
				{:else if tab === 'sales' && hasSales}
					<CheckboxRow
						legend="Show sales to"
						options={groupBoxesFor(detail.salesGroups)}
						class="-mx-4 px-4"
						bind:checked={() => filters.buyers, (ticked) => (filters.buyers = ticked)}
					/>
				{:else if tab === 'purchases' && hasPurchases}
					<CheckboxRow
						legend="Show purchases from"
						options={groupBoxesFor(detail.purchaseGroups)}
						class="-mx-4 px-4"
						bind:checked={() => filters.sellers, (ticked) => (filters.sellers = ticked)}
					/>
				{/if}
			</div>

			<!-- Cards 16px apart, like the list's (Joe, 2026-12-01). -->
			<Tabs.Content value="offers" class="flex flex-col gap-4">
				{#if hasOffers}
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
				{#if hasSales}
					<!-- Each buyer's orders from this business; the name keeps its capitals. -->
					{#snippet purchasesFromHere()}
						Purchases from <span class="normal-case">{name}</span>:
					{/snippet}
					{#if shownBuyers.length + shownPeopleBuyers.length > 0}
						{@render traderList(
							shownBuyers,
							shownPeopleBuyers,
							detail.salesGroups,
							{ one: 'sale', many: 'sales', personOne: 'purchase', personMany: 'purchases' },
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
				{#if hasPurchases}
					{#snippet salesToHere()}
						Sales to <span class="normal-case">{name}</span>:
					{/snippet}
					{#if shownSellers.length + shownPeopleSellers.length > 0}
						{@render traderList(
							shownSellers,
							shownPeopleSellers,
							detail.purchaseGroups,
							{ one: 'purchase', many: 'purchases', personOne: 'sale', personMany: 'sales' },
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

			<Tabs.Content value="photos">
				<ExploreSheetsBusinessPhotos photos={allPhotos} />
			</Tabs.Content>

			<Tabs.Content value="about">
				<ExploreSheetsBusinessAbout {detail} />
			</Tabs.Content>
		</Tabs.Root>
	</div>
{/if}

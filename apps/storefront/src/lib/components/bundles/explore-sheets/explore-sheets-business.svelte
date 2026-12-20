<!--
	A business's sheet on Explore (/@slug), a rough draft (Joe, 2026-11-26/27/28, 2026-12-16),
	top to bottom (its name is the sheet's title):
	- its cover (its first photo) with its logo on its bottom left corner and, wide, its name
	  big under it, like Apple Maps (ExploreSheetsBusinessCover; the sheet's title row then only
	  shows once the cover scrolls up under it). No photo: no cover;
	- its kinds and town ("Farm · Restaurant · Store · Philomath, OR"), then its website;
	- its tabs, the page's navigation (Joe, 2026-12-16): Offers, Sales, Purchases, Photos, and
	  a "…" menu (About, Directions, Website, Share). Capitalized, each its own card, the one
	  showing in amber (blocks/primary-tabs), each with its total under its word ("Sales" over
	  "135", Joe 2026-12-20). It opens on the first with something in it. The
	  map's pins follow the tab showing (Joe, 2026-12-18: Offers its pickup places, Sales its
	  buyers, Purchases its sellers, each with the business itself; Photos and About all of
	  them), and the map fits them each time the tab changes;
	- under the tabs, the showing tab's row of checkboxes after an "all" box (Joe, 2026-12-20),
	  each with its count ("order pickup 2", Joe 2026-12-16), every box always there, one
	  that counts 0 unticked and disabled (Joe, 2026-12-18), then a divider. The tabs, the
	  checkboxes and the divider stick to the top together while the sheet scrolls. All
	  ticked to start, each tab its own (`filters`, which holds the tab too), and the map's
	  pins follow the Offers, Sales and Purchases ones:
	  - Offers: "order delivery", "order pickup", "on-site menu" (counting the offers that
	    can be had that way; one that can be had several ways counts under each), over its
	    offers as cards (ExploreSheetsOfferCard), one per offer however many ways it can be
	    had, each with one button in its first kind's color. A card shows while any of its
	    kinds is ticked;
	  - Sales: "farms", "restaurants", "stores", "distributors", "people" (counting orders),
	    over every business that buys from it, by kind, as its full card (each opens its
	    sheet) with "6 sales to Del Alma:" (how many in all, Joe 2026-12-18; worded as this
	    business's sales, 2026-12-19) and its latest of those orders inside it, then the people
	    who bought from it, as review cards (ExploreSheetsPersonCard, no pins). A line over
	    each group: "Restaurants" on the left, "95 sales · ★ 4.7" on the right;
	  - Purchases: every business it buys from, and the people it bought from, the same way
	    ("3 purchases from Anchor Ranch Farm:");
	- Photos: all its photos in a grid (ExploreSheetsBusinessPhotos), under checkboxes for
	  where they come from, each with its count (Joe, 2026-12-16; short names 2026-12-18):
	  "business", "offers", "reviews" (people's), "wholesale reviews" (other businesses'
	  reviews of it). Each photo belongs to one of these (Joe, 2026-12-20), so unticking one
	  takes its photos away;
	- About (from More): what it is, its address and website (ExploreSheetsBusinessAbout).
	Every business can both sell and buy; a tab with nothing yet says so. Ideas for later
	(calendar) are in design/explore.md, "Business page ideas".
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import UserIcon from 'phosphor-svelte/lib/UserIcon';
	import type {
		ExploreBusinessDetail,
		ExploreKindGroup,
		ExplorePersonReview,
		ExploreTrader,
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
		photoBoxes,
		type BusinessSheetFilters,
		type PhotoBox,
		type SheetTab
	} from './explore-sheets-filters.svelte.ts';
	import ExploreSheetsOfferCard from './explore-sheets-offer-card.svelte';
	import { offerBoxesOf, offersOf } from './explore-sheets-offers.ts';
	import ExploreSheetsPersonCard from './explore-sheets-person-card.svelte';
	import {
		businessPinKey,
		explorePinIcons,
		explorePinTones,
		kindPinTone,
		type ExplorePinTone
	} from './explore-sheets-pins.ts';

	let {
		detail,
		filters,
		highlightedKey = null,
		hrefFor,
		onopenbusiness,
		onopenoffer,
		onhover
	}: {
		/** The business; undefined while it loads, null if there's no such business. */
		detail: ExploreBusinessDetail | null | undefined;
		/**
		 * Its tab and the checkboxes under its tabs: the page sets them, and the map's pins
		 * (drawn by the page that owns this) follow them.
		 */
		filters: BusinessSheetFilters;
		/** The pin pointed at on the map (e.g. "business:coquine"): its card lights up. */
		highlightedKey?: string | null;
		/** A business's page (resolved), for its card's link (and for sharing this one). */
		hrefFor: (slug: string) => string;
		/** A buyer or seller was clicked: open its sheet on top. */
		onopenbusiness: (slug: string) => void;
		/** An offer card or its button was clicked: open the offer's sheet on top (its key). */
		onopenoffer: (key: string) => void;
		/** The mouse moved onto a card (its pin's key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();

	/** Its cover photo (its first photo), or undefined when it has none (no cover then). */
	const cover = $derived(detail?.photos[0]);

	/** Its offers, in the seller's order, as the Offers tab's cards; empty while it loads. */
	const offers = $derived(detail ? offersOf(detail) : []);

	/** True when it has an offer to show on the Offers tab. */
	const hasOffers = $derived(offers.length > 0);

	/** True when businesses or people bought from it: the Sales tab has something. */
	const hasSales = $derived(!!detail && detail.buyers.length + detail.peopleBuyers.length > 0);

	/** True when it bought from businesses or people: the Purchases tab has something. */
	const hasPurchases = $derived(
		!!detail && detail.sellers.length + detail.peopleSellers.length > 0
	);

	/**
	 * The offers that can be had by a kind of way that's ticked ("order delivery", "order
	 * pickup", "on-site menu"), as the Offers tab lists them.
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
	 * A tab's checkboxes, each with its count from `countOf`. Every box shows, even one that
	 * counts 0, which is then disabled (Joe, 2026-12-18: "restaurants 0" for a business that
	 * never sold to one), so each tab always has the same boxes.
	 */
	function counted<Box extends { value: string }>(
		boxes: readonly Box[],
		countOf: (box: Box) => number
	) {
		return boxes.map((box) => {
			const count = countOf(box);
			return { ...box, count, disabled: count === 0 };
		});
	}

	/**
	 * The Offers tab's checkboxes, each with how many offers can be had that way ("order
	 * pickup 2"; an offer that can be had several ways counts under each, Joe 2026-12-16).
	 */
	const offerBoxesHere = $derived(
		counted(
			offerBoxes,
			(box) => offers.filter((offer) => offerBoxesOf(offer).includes(box.value)).length
		)
	);

	/** A Sales or Purchases tab's checkboxes, each with its group's orders ("restaurants 95"). */
	function groupBoxesFor(groups: ExploreKindGroup[]) {
		return counted(
			groupBoxes,
			(box) => groups.find((group) => group.kind === box.value)?.orders ?? 0
		);
	}

	/**
	 * The tab showing: the one picked (kept in `filters`, so the map's pins follow it, Joe
	 * 2026-12-18), or else the first with something in it (Offers, then Sales, then
	 * Purchases), so a restaurant that only buys opens on Purchases.
	 */
	const tab: SheetTab = $derived(detail ? filters.shownTab(detail) : 'offers');

	/**
	 * Every photo on the page by where it comes from, for the Photos tab (Joe, 2026-12-16):
	 * its own, the ones on its offers, the ones other businesses added with their reviews of
	 * it, and the ones people added with theirs. Each once within its source; the same photo
	 * can come from several. Empty while it loads.
	 */
	const photoSources: Record<PhotoBox, string[]> = $derived.by(() => {
		const once = (photos: string[]) => [...new Set(photos)];
		return {
			business: once(detail?.photos ?? []),
			offers: once(detail?.offers.flatMap((offer) => offer.photos) ?? []),
			'wholesale-reviews': once(detail?.wholesaleReviewPhotos ?? []),
			reviews: once(
				[...(detail?.peopleBuyers ?? []), ...(detail?.peopleSellers ?? [])].flatMap(
					(person) => person.photos
				)
			)
		};
	});

	/** The Photos tab's checkboxes, each with how many photos come from there ("offers 4"). */
	const photoBoxesHere = $derived(counted(photoBoxes, (box) => photoSources[box.value].length));

	/** The orders in a business's Sales or Purchases groups, together: what their boxes add up to. */
	function ordersIn(groups: ExploreKindGroup[]) {
		return groups.reduce((sum, group) => sum + group.orders, 0);
	}

	/**
	 * How many each tab holds, under its word (Joe, 2026-12-20), whatever is ticked: its boxes'
	 * counts added up, except where that would count something twice:
	 * - Offers: its offers (an offer that can be had several ways counts once here, though its
	 *   boxes count it under each way);
	 * - Sales and Purchases: their orders, the boxes' counts added up ("135 sales");
	 * - Photos: its photos, each once.
	 */
	const tabCounts = $derived({
		offers: offers.length,
		sales: detail ? ordersIn(detail.salesGroups) : 0,
		purchases: detail ? ordersIn(detail.purchaseGroups) : 0,
		photos: new Set(Object.values(photoSources).flat()).size
	});

	/** True when it has a photo from anywhere: the Photos tab has something. */
	const hasPhotos = $derived(photoBoxesHere.some((box) => box.count > 0));

	/**
	 * The photos from the ticked sources, as the Photos tab shows them: its own first, then
	 * its offers', then businesses' reviews', then people's, each photo once.
	 */
	const shownPhotos = $derived([
		...new Set(
			photoBoxes
				.filter((box) => filters.photos.includes(box.value))
				.flatMap((box) => photoSources[box.value])
		)
	]);

	/**
	 * Businesses grouped by the kind they're listed under, always farms first, then
	 * restaurants, stores, distributors (Joe, 2026-12-16: the checkboxes' order), each with
	 * its line's numbers from `groups` (undefined if it has none).
	 */
	function grouped(businesses: ExploreTrader[], groups: ExploreKindGroup[]) {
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

	/** A group's circle color: its pins' (people have no pins, so the places' stone gray). */
	function groupTone(kind: GroupKind): ExplorePinTone {
		return kind === 'person' ? 'place' : kindPinTone(kind);
	}

	/** A group's icon in its circle: its pins' (wheat for farms…), a person for people. */
	function groupIcon(kind: GroupKind) {
		return kind === 'person' ? UserIcon : explorePinIcons[kind];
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
	the group in a circle of its pins' color with its icon inside, like its pins ("Restaurants",
	"People"), on the right how many sales (or purchases) and the rating that group gave this
	business ("95 sales · ★ 4.7"). The reviews are split by group, so there's no single rating
	at the top of the tab. Big, as the heading over its cards (Joe, 2026-12-19): its name
	bigger than the cards' names, the numbers as big as them. Each but the first has 32px over
	it (the list's 16px plus mt-4, Joe 2026-12-19), twice what's between cards, so it reads as
	the start of a new group; 12px under it (-mb-1).
-->
{#snippet groupLine(kind: GroupKind, numbers: string)}
	{@const Icon = groupIcon(kind)}
	<p
		data-slot="explore-sheets-group-line"
		class="-mb-1 flex items-center justify-between gap-3 text-base font-semibold text-muted-foreground not-first:mt-4"
	>
		<span class="flex items-center gap-2.5 font-heading text-lg font-bold text-foreground">
			<span
				aria-hidden="true"
				class="grid size-7 shrink-0 place-items-center rounded-full text-white ring-2 ring-white"
				style:background-color="var({explorePinTones[groupTone(kind)]})"
			>
				<Icon class="size-4" weight="bold" />
			</span>
			{kind === 'person' ? 'People' : kindHeading(kind)}
		</span>
		{#if numbers}<span>{numbers}</span>{/if}
	</p>
{/snippet}

<!--
	A Sales or Purchases list: each business's card, by kind (farms, restaurants, stores,
	distributors), under its group's line, with, inside it in place of its own Sales and
	Purchases rows, the orders between the two, titled with how many there are in all, e.g.
	"6 sales to Del Alma:" (Joe, 2026-11-28; the count 2026-12-18; `ordersTitle` writes it,
	given the card's business). No Offers or ratings on these cards (Joe,
	2026-11-30): only the orders between the two. Then the people, as review cards under their
	own line (Joe, 2026-12-16). `one` / `many` name the orders in the group lines ("sale" /
	"sales"); `personOne` / `personMany` name a person's on their card ("purchase").
-->
{#snippet traderList(
	businesses: ExploreTrader[],
	people: ExplorePersonReview[],
	groups: ExploreKindGroup[],
	words: { one: string; many: string; personOne: string; personMany: string },
	ordersLabel: string,
	ordersTitle: Snippet<[ExploreTrader]>
)}
	{#each grouped(businesses, groups) as group (group.kind)}
		{@render groupLine(group.kind, groupNumbers(group.line, words.one, words.many))}
		{#each group.businesses as business (business.slug)}
			<!-- This card's title, with its own count and name. -->
			{#snippet title()}{@render ordersTitle(business)}{/snippet}
			<ExploreResultsCard
				{business}
				href={hrefFor(business.slug)}
				highlighted={highlightedKey === businessPinKey(business.slug)}
				dealings={{
					title,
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

		<Tabs.Root
			value={tab}
			onValueChange={(value) => (filters.chosenTab = value as SheetTab)}
			class="gap-4"
		>
			<!--
				The page's header under its name: the tabs, then the checkboxes of the tab showing,
				then a divider, full width, that sets the header apart from the list scrolling under
				it (Joe, 2026-12-16).
				- The tabs are the page's navigation, so they catch the eye: tall, in the heading
				  font, capitalized, each its own card, the one showing in amber, with "…" (the More
				  menu) beside them looking like one. Each says how many it holds under its word
				  (tabCounts, Joe 2026-12-20), and its checkboxes split that up.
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
						<PrimaryTabsTrigger value="offers" count={tabCounts.offers}>Offers</PrimaryTabsTrigger>
						<PrimaryTabsTrigger value="sales" count={tabCounts.sales}>Sales</PrimaryTabsTrigger>
						<PrimaryTabsTrigger value="purchases" count={tabCounts.purchases}>
							Purchases
						</PrimaryTabsTrigger>
						<PrimaryTabsTrigger value="photos" count={tabCounts.photos}>Photos</PrimaryTabsTrigger>
					</PrimaryTabsList>
					<ExploreSheetsBusinessMore
						{name}
						point={detail.point}
						website={detail.website}
						shareHref={hrefFor(detail.slug)}
						aboutShowing={tab === 'about'}
						onabout={() => (filters.chosenTab = 'about')}
					/>
				</div>
				<!--
					The checkboxes of the tab showing, all of them even when the tab has nothing yet
					(each then 0 and disabled), so they don't come and go (Joe, 2026-12-18).
				-->
				{#if tab === 'offers'}
					<CheckboxRow
						legend="Show offers"
						options={offerBoxesHere}
						class="-mx-4 px-4"
						bind:checked={() => filters.offers, (ticked) => (filters.offers = ticked)}
					/>
				{:else if tab === 'sales'}
					<CheckboxRow
						legend="Show sales to"
						options={groupBoxesFor(detail.salesGroups)}
						class="-mx-4 px-4"
						bind:checked={() => filters.buyers, (ticked) => (filters.buyers = ticked)}
					/>
				{:else if tab === 'purchases'}
					<CheckboxRow
						legend="Show purchases from"
						options={groupBoxesFor(detail.purchaseGroups)}
						class="-mx-4 px-4"
						bind:checked={() => filters.sellers, (ticked) => (filters.sellers = ticked)}
					/>
				{:else if tab === 'photos'}
					<CheckboxRow
						legend="Show photos"
						options={photoBoxesHere}
						class="-mx-4 px-4"
						bind:checked={() => filters.photos, (ticked) => (filters.photos = ticked)}
					/>
				{/if}
			</div>

			<!-- Cards 16px apart, like the list's (Joe, 2026-12-01). -->
			<Tabs.Content value="offers" class="flex flex-col gap-4">
				{#if hasOffers}
					{#each shownOffers as offer (offer.key)}
						<ExploreSheetsOfferCard {offer} {highlightedKey} onopen={onopenoffer} {onhover} />
					{:else}
						{@render nothingYet('Nothing to show with these boxes unticked.')}
					{/each}
				{:else}
					{@render nothingYet('No offers on yaycsa yet.')}
				{/if}
			</Tabs.Content>

			<Tabs.Content value="sales" class="flex flex-col gap-4">
				{#if hasSales}
					<!--
						Each buyer's orders from this business, said as this business's sales, with
						how many in all and the buyer's name ("6 sales to Del Alma:", Joe 2026-12-19:
						a Sales tab talks of sales); the name keeps its capitals.
					-->
					{#snippet salesTo(buyer: ExploreTrader)}
						{buyer.orderCount}
						{buyer.orderCount === 1 ? 'sale' : 'sales'} to
						<span class="normal-case">{buyer.name}</span>:
					{/snippet}
					{#if shownBuyers.length + shownPeopleBuyers.length > 0}
						{@render traderList(
							shownBuyers,
							shownPeopleBuyers,
							detail.salesGroups,
							{ one: 'sale', many: 'sales', personOne: 'purchase', personMany: 'purchases' },
							'Recent orders',
							salesTo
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
					<!--
						This business's orders from each seller, said as its purchases: "3 purchases
						from Anchor Ranch Farm:" (Joe, 2026-12-19).
					-->
					{#snippet purchasesFrom(seller: ExploreTrader)}
						{seller.orderCount}
						{seller.orderCount === 1 ? 'purchase' : 'purchases'} from
						<span class="normal-case">{seller.name}</span>:
					{/snippet}
					{#if shownSellers.length + shownPeopleSellers.length > 0}
						{@render traderList(
							shownSellers,
							shownPeopleSellers,
							detail.purchaseGroups,
							{ one: 'purchase', many: 'purchases', personOne: 'sale', personMany: 'sales' },
							'Recent purchases',
							purchasesFrom
						)}
					{:else}
						{@render nothingYet('Nothing to show with these boxes unticked.')}
					{/if}
				{:else}
					{@render nothingYet('No purchases on yaycsa yet.')}
				{/if}
			</Tabs.Content>

			<Tabs.Content value="photos">
				{#if !hasPhotos}
					{@render nothingYet('No photos on yaycsa yet.')}
				{:else if shownPhotos.length > 0}
					<ExploreSheetsBusinessPhotos photos={shownPhotos} />
				{:else}
					{@render nothingYet('Nothing to show with these boxes unticked.')}
				{/if}
			</Tabs.Content>

			<Tabs.Content value="about">
				<ExploreSheetsBusinessAbout {detail} />
			</Tabs.Content>
		</Tabs.Root>
	</div>
{/if}

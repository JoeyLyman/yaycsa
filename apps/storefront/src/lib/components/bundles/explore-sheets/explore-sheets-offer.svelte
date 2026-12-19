<!--
	One of a business's offers as its own sheet, on top of the business's (Joe, 2026-12-01: an
	offer card or its button opens it). An offer can be had in several ways, each with its own
	days and order deadline, and the buyer picks one here (Joe, 2026-12-16). Its title is the
	offer's name. A stand-in for the order sheet for now, top to bottom:
	- who offers it ("from Gathering Together Farm"), and its photos when it has some;
	- "how to get it": every way as a row to pick (a radio group), deliveries first, then
	  pickups, then on-site places, each with its days, its order deadline and where
	  (ExploreSheetsOfferOption). The one picked has an amber edge, and its radio button its
	  kind's color. An offer with one way has it picked already. Picking a pickup or an
	  on-site place centers the map on it, and a click on one of the offer's pins picks that
	  way (the Explore layout does both); with a mouse, a row grows when pointed at (a
	  delivery's too), pointing at a row lights up its pin, and pointing at a pin its row;
	- where the order sheet (design/flows.md, 3b) or, for an on-site place, the menu will go.
-->
<script lang="ts">
	import type { ExploreBusinessDetail, ExploreOfferOption } from '#lib/api/shop/explore-types.ts';
	import * as RadioGroup from '#lib/components/bits-shadcn/radio-group/index.ts';
	import { ExploreResultsPhotos } from '#lib/components/bundles/explore-results/index.ts';
	import { offerBoxLooks } from './explore-sheets-filters.svelte.ts';
	import ExploreSheetsOfferOption from './explore-sheets-offer-option.svelte';
	import {
		chosenOption,
		findOffer,
		offerBoxesOf,
		offerBoxOrder,
		optionBoxOf,
		optionKey,
		optionsIn
	} from './explore-sheets-offers.ts';
	import { locationPinKey } from './explore-sheets-pins.ts';

	let {
		detail,
		offerKey,
		pickedKey = null,
		highlightedKey = null,
		onpick,
		onopenplace,
		onhover
	}: {
		/** The business offering it; undefined while it loads, null if there's no such business. */
		detail: ExploreBusinessDetail | null | undefined;
		/** Which of its offers ("Wholesale fresh sheet", see explore-sheets-offers.ts). */
		offerKey: string;
		/** The way the person picked (its key, see optionKey), or null when none yet. */
		pickedKey?: string | null;
		/** The pin pointed at on the map (e.g. "location:psu-farmers-market"): its row lights up. */
		highlightedKey?: string | null;
		/** A way was picked (its key). */
		onpick: (key: string) => void;
		/** A pickup's place was clicked: open its sheet on top. */
		onopenplace: (key: string) => void;
		/** The mouse moved onto a pickup's row (its place's pin key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();

	/** The heading's id, so the radio group is named by it. */
	const headingId = $props.id();

	/** The offer, once the business has loaded; undefined while it loads or if it's gone. */
	const offer = $derived(detail ? findOffer(detail, offerKey) : undefined);

	/** Its ways in the order they're listed: deliveries, then pickups, then on-site places. */
	const options = $derived(offer ? offerBoxOrder.flatMap((box) => optionsIn(offer, box)) : []);

	/** The way picked: the person's pick, or its only way; null while several and none picked. */
	const chosen = $derived(offer ? chosenOption(offer, pickedKey) : null);

	/**
	 * True when what goes under the list is a menu, not an order sheet: an on-site way is
	 * picked, or none is picked and the offer can only be had on-site.
	 */
	const showsMenu = $derived(
		chosen ? !chosen.ordersOnline : !!offer && offerBoxesOf(offer).every((box) => box === 'on-site')
	);

	/** A pickup's or on-site place's pin key, which lights up with its row; null for a delivery. */
	function pinKeyOf(option: ExploreOfferOption): string | null {
		return option.kind === 'pickup' ? locationPinKey(option.place.key) : null;
	}

	/** The mouse moved onto a row (`on`) or off it: a pickup's pin lights up with it. */
	function pointed(event: PointerEvent, option: ExploreOfferOption, on: boolean) {
		const pinKey = pinKeyOf(option);
		if (event.pointerType !== 'mouse' || !pinKey) return;
		onhover?.(on ? pinKey : null);
	}
</script>

{#if detail === undefined}
	<p class="py-4 text-muted-foreground">Loading…</p>
{:else if detail === null || !offer}
	<p class="py-4 text-muted-foreground">This offer isn't on yaycsa anymore.</p>
{:else}
	<div data-slot="explore-sheets-offer" class="flex flex-col gap-6 pt-1">
		<div class="flex flex-col gap-3 text-muted-foreground">
			<!-- Business names keep their capitals. -->
			<p>From <span class="normal-case">{detail.name}</span></p>
			<ExploreResultsPhotos photos={offer.photos} />
		</div>

		<div class="flex flex-col gap-2">
			<p id={headingId} class="text-xs font-semibold text-muted-foreground">How to get it</p>
			<RadioGroup.Root
				aria-labelledby={headingId}
				class="gap-2"
				bind:value={() => (chosen ? optionKey(chosen) : ''), (key) => onpick(key)}
			>
				{#each options as option (optionKey(option))}
					{@const key = optionKey(option)}
					{@const pinKey = pinKeyOf(option)}
					<!--
						A row like Explore's cards; picked, it has the amber edge and fill of the tab
						showing. A click anywhere on it picks it (it's the radio button's label).
						Like the cards, it grows a little when pointed at, a delivery too (no pin; Joe,
						2026-12-18), or when its pin is (data-highlighted).
					-->
					<label
						data-slot="explore-sheets-offer-way"
						data-way={optionBoxOf(option)}
						data-picked={chosen === option || undefined}
						data-pin-key={pinKey ?? undefined}
						data-highlighted={(pinKey !== null && pinKey === highlightedKey) || undefined}
						onpointerenter={(event) => pointed(event, option, true)}
						onpointerleave={(event) => pointed(event, option, false)}
						class={[
							'flex cursor-pointer items-start gap-3 rounded-2xl bg-sidebar-tint p-3 text-muted-foreground ring-1 ring-card-edge ring-inset',
							'motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-102 motion-safe:data-highlighted:scale-102',
							'data-picked:bg-[color-mix(in_srgb,var(--primary)_14%,var(--background))] data-picked:ring-primary/60 dark:data-picked:bg-primary/15'
						]}
					>
						<RadioGroup.Item
							value={key}
							class={['mt-0.5', offerBoxLooks[optionBoxOf(option)].box]}
						/>
						<ExploreSheetsOfferOption {option} {onopenplace} />
					</label>
				{/each}
			</RadioGroup.Root>
		</div>

		<!-- Stand-in until the order sheet and menus are built. -->
		<div
			data-slot="explore-sheets-offer-coming"
			class="flex flex-col gap-1 rounded-2xl border border-dashed border-muted-foreground/30 p-4 text-muted-foreground"
		>
			{#if showsMenu}
				<p class="font-semibold text-sidebar-foreground">The menu goes here</p>
				<!-- Menu-only ways are on-site only (Joe, 2026-12-14). -->
				<p>
					What <span class="normal-case">{detail.name}</span> usually has. It's on-site only: come by
					and buy it in person.
				</p>
			{:else}
				<p class="font-semibold text-sidebar-foreground">The order sheet goes here</p>
				{#if chosen}
					<p>
						For <span class="normal-case">{chosen.name}</span>: pick a day, type how much of each
						you want, and see the total. Coming soon.
					</p>
				{:else}
					<p>
						Pick how to get it above, then pick a day, type how much of each you want, and see the
						total. Coming soon.
					</p>
				{/if}
			{/if}
		</div>
	</div>
{/if}

<!--
	One of a business's offers as a card on its Offers tab (Joe, 2026-12-01), top to bottom:
	- its name as the seller wrote it on the left ("PSU market pickup", "Portland delivery
	  (Wed)"); on the right a pickup's town and how far away it is ("Portland, OR · 68 mi"), or
	  the area a delivery covers ("Portland");
	- its lines (ExploreSheetsOfferLines): "pickup Saturdays 9am – 3pm …" with a pin, or
	  "delivery …" with a truck, then a delivery's deadline and money;
	- a pickup's "11 sellers offer pickup here" when it's more than one: it opens the place's
	  sheet, with the other sellers there;
	- the place's photos, when it has some;
	- its button on the right, sized to its words, in its kind's color like its checkbox and
	  with its kind's icon first (Joe, 2026-12-16): "order pickup" in the primary amber with a
	  pin, "order delivery" in gold with a truck, "on-site menu" (menu-only) in brown with a
	  basket.
	A click anywhere else on the card does what its button does: open the offer's sheet (for a
	pickup the map moves to the place). The button is how the keyboard gets there, so the card
	itself takes no focus. With a mouse, pointing at a pickup's card calls `onhover` with its
	place's pin; `highlighted` (that pin is pointed at) grows it a little.
-->
<script lang="ts">
	import { metersBetween } from '#lib/api/shop/explore-geo.ts';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import {
		distanceText,
		exploreCardClass,
		ExploreResultsPhotos
	} from '#lib/components/bundles/explore-results/index.ts';
	import { offerBoxLooks, offerBoxOf } from './explore-sheets-filters.svelte.ts';
	import ExploreSheetsOfferLines from './explore-sheets-offer-lines.svelte';
	import { offerActionText, type SheetOffer } from './explore-sheets-offers.ts';
	import { locationPinKey } from './explore-sheets-pins.ts';

	let {
		offer,
		from = null,
		highlighted = false,
		onopen,
		onopenplace,
		onhover
	}: {
		offer: SheetOffer;
		/** Where a pickup's distance is measured from (the map's center); null for none. */
		from?: [number, number] | null;
		/** True while its pickup's pin is pointed at on the map. */
		highlighted?: boolean;
		/** Open the offer's sheet (its key). */
		onopen: (key: string) => void;
		/** "N sellers offer pickup here" was clicked: open the place's sheet (its key). */
		onopenplace: (key: string) => void;
		/** The mouse moved onto a pickup's card (its place's pin key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();

	/** A pickup's place pin key, which lights up with the card; null for a delivery (no pin). */
	const pinKey = $derived(offer.kind === 'pickup' ? locationPinKey(offer.pickup.key) : null);

	/**
	 * Top right: a pickup's town and distance ("Portland, OR · 68 mi"), or the area a delivery
	 * covers ("Portland"). '' when neither is known.
	 */
	const corner = $derived.by(() => {
		if (offer.kind === 'delivery') return offer.delivery.area ?? '';
		const { pickup } = offer;
		const town = [pickup.city, pickup.region].filter(Boolean).join(', ');
		const meters = pickup.distanceMeters ?? (from ? metersBetween(from, pickup.point) : null);
		return [town, meters === null ? '' : distanceText(meters)].filter(Boolean).join(' · ');
	});

	/** Its kind's color and icon (on-site, pickup or delivery), for its button. */
	const look = $derived(offerBoxLooks[offerBoxOf(offer)]);

	/** A click on the card outside its buttons (they do their own thing) opens the offer. */
	function cardClick(event: MouseEvent) {
		if ((event.target as Element | null)?.closest('button, a')) return;
		onopen(offer.key);
	}

	/** The mouse moved onto the card (`on`) or off it: a pickup's pin lights up with it. */
	function pointed(event: PointerEvent, on: boolean) {
		if (event.pointerType !== 'mouse' || !pinKey) return;
		onhover?.(on ? pinKey : null);
	}
</script>

<!-- A click on the card is a shortcut for its button, which is how the keyboard opens it. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	data-slot="explore-sheets-offer-card"
	data-kind={offer.kind}
	data-pin-key={pinKey ?? undefined}
	data-highlighted={highlighted || undefined}
	onclick={cardClick}
	onpointerenter={(event) => pointed(event, true)}
	onpointerleave={(event) => pointed(event, false)}
	class={exploreCardClass}
>
	<div class="flex items-start justify-between gap-3">
		<h3
			class="min-w-0 font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case"
		>
			{offer.name}
		</h3>
		<!-- Towns and areas keep their capitals. -->
		{#if corner}<p class="shrink-0 pt-0.5 normal-case">{corner}</p>{/if}
	</div>
	<ExploreSheetsOfferLines {offer} />
	{#if offer.kind === 'pickup' && offer.pickup.sellerCount > 1}
		{@const placeKey = offer.pickup.key}
		<button
			type="button"
			class="w-fit text-start text-link underline-offset-4 hover:underline"
			onclick={() => onopenplace(placeKey)}
		>
			{offer.pickup.sellerCount} sellers offer pickup here
		</button>
	{/if}
	{#if offer.kind === 'pickup' && offer.pickup.photos.length > 0}
		<div class="mt-2">
			<ExploreResultsPhotos photos={offer.pickup.photos} />
		</div>
	{/if}
	<!--
		Each kind of offer in its color (Joe, 2026-12-01/16), the same as its checkbox: an
		on-site menu brown, a pickup the primary amber, a delivery gold, so they tell apart at a
		glance; sized to its words, on the right, its kind's icon first (offerBoxLooks).
	-->
	<Button class={['mt-2 self-end', look.button]} onclick={() => onopen(offer.key)}>
		<look.icon data-icon="inline-start" aria-hidden="true" />
		{offerActionText(offer)}
	</Button>
</div>

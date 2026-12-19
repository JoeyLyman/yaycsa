<!--
	One of a business's offers as a card on its Offers tab (Joe, 2026-12-01; one card per offer
	however many ways it can be had, 2026-12-16), top to bottom:
	- its name as the seller wrote it ("Wholesale fresh sheet", "CSA share");
	- a line for each kind of way to get it, delivery first, then pickup, then on-site, each
	  after its icon (a truck, a pin, a basket). One way of a kind says when, its order
	  deadline and where: "delivery Wednesdays 8am – 12pm · order by Mon 5pm · Portland".
	  Several are counted, with their days and towns: "8 pickups · Tue – Thu · Corvallis,
	  Newport, Portland" (waySummary). Each way's own days and deadline are on the offer's
	  sheet;
	- its button on the right, sized to its words, saying how it can be had: "order for
	  delivery or pickup", "order for delivery, pickup, or see on-site menu", "see on-site
	  menu". Its color and icon are its first kind's: gold with a truck when it can be
	  delivered, else the primary amber with a pin when it can be ordered for pickup, else
	  brown with a basket (on-site only).
	A click anywhere on the card does what its button does: open the offer's sheet, where the
	buyer picks the way. The button is how the keyboard gets there, so the card itself takes no
	focus. It grows a little while one of its places' pins is pointed at on the map
	(`highlightedKey`); with a mouse, pointing at a card with just one place calls `onhover`
	with that place's pin.
-->
<script lang="ts">
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import { exploreCardClass } from '#lib/components/bundles/explore-results/index.ts';
	import { offerBoxLooks } from './explore-sheets-filters.svelte.ts';
	import {
		offerActionText,
		offerBoxesOf,
		optionsIn,
		waySummary,
		type SheetOffer
	} from './explore-sheets-offers.ts';
	import { locationPinKey } from './explore-sheets-pins.ts';

	let {
		offer,
		highlightedKey = null,
		onopen,
		onhover
	}: {
		offer: SheetOffer;
		/** The pin pointed at on the map (e.g. "location:psu-farmers-market"), or null. */
		highlightedKey?: string | null;
		/** Open the offer's sheet (its key). */
		onopen: (key: string) => void;
		/** The mouse moved onto a card with one place (that place's pin key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();

	/** The kinds of way it can be had, delivery first: one line each, and the button's words. */
	const boxes = $derived(offerBoxesOf(offer));

	/** Its first kind's color and icon, for its button; undefined only if it has no way at all. */
	const look = $derived(boxes[0] ? offerBoxLooks[boxes[0]] : undefined);

	/** The pins of the places it can be picked up or bought on-site at, each once. */
	const pinKeys = $derived([
		...new Set(
			offer.options.flatMap((option) =>
				option.kind === 'pickup' ? [locationPinKey(option.place.key)] : []
			)
		)
	]);

	/** True while one of its places' pins is pointed at on the map: the card grows a little. */
	const highlighted = $derived(highlightedKey !== null && pinKeys.includes(highlightedKey));

	/** A click on the card outside its buttons (they do their own thing) opens the offer. */
	function cardClick(event: MouseEvent) {
		if ((event.target as Element | null)?.closest('button, a')) return;
		onopen(offer.key);
	}

	/**
	 * The mouse moved onto the card (`on`) or off it: with just one place, its pin lights up
	 * with it (several places can't all light up: the map points at one pin at a time).
	 */
	function pointed(event: PointerEvent, on: boolean) {
		const [onlyPin] = pinKeys;
		if (event.pointerType !== 'mouse' || pinKeys.length !== 1 || !onlyPin) return;
		onhover?.(on ? onlyPin : null);
	}
</script>

<!-- A click on the card is a shortcut for its button, which is how the keyboard opens it. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	data-slot="explore-sheets-offer-card"
	data-ways={boxes.join(' ')}
	data-highlighted={highlighted || undefined}
	onclick={cardClick}
	onpointerenter={(event) => pointed(event, true)}
	onpointerleave={(event) => pointed(event, false)}
	class={exploreCardClass}
>
	<h3 class="font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case">
		{offer.name}
	</h3>
	{#each boxes as box (box)}
		{@const Icon = offerBoxLooks[box].icon}
		{@const summary = waySummary(box, optionsIn(offer, box))}
		<!--
			Days, months, towns and areas keep their capitals; the first words don't. The icon is
			in its kind's color (Joe, 2026-12-19).
		-->
		<p data-way={box} class="flex items-start gap-1 text-sidebar-foreground/85">
			<Icon class={['mt-0.5 size-4 shrink-0', offerBoxLooks[box].iconColor]} aria-hidden="true" />
			<span>
				{summary.lead}
				{#if summary.details}<span class="normal-case">{summary.details}</span>{/if}
			</span>
		</p>
	{/each}
	<!--
		One button for the whole offer, in its first kind's color (Joe, 2026-12-16: delivery,
		then pickup, then on-site), sized to its words, on the right, that kind's icon first.
		Its words can be long ("order for delivery, pickup, or see on-site menu"), so on a
		narrow card they wrap onto a second line instead of running off the card.
	-->
	{#if look}
		<Button
			class={[
				'mt-2 h-auto min-h-8 max-w-full self-end py-1.5 text-start whitespace-normal',
				look.button
			]}
			onclick={() => onopen(offer.key)}
		>
			<look.icon data-icon="inline-start" aria-hidden="true" />
			{offerActionText(offer)}
		</Button>
	{/if}
</div>

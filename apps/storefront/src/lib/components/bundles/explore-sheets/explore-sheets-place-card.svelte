<!--
	A place as a card that opens its sheet (ExploreSheetsPlaceCardBody in the cards' look): a
	business's pickups on its sheet. Places have no address of their own yet, so it's a button
	rather than a link (Enter or Space opens it from the keyboard). With a mouse, pointing at it
	calls `onhover` with its pin's key; `highlighted` (its pin is pointed at) grows it a little.
-->
<script lang="ts">
	import type { ExplorePlaceCard, PickupSchedule } from '#lib/api/shop/explore-types.ts';
	import { exploreCardClass } from '#lib/components/bundles/explore-results/index.ts';
	import ExploreSheetsPlaceCardBody from './explore-sheets-place-card-body.svelte';
	import { locationPinKey } from './explore-sheets-pins.ts';

	let {
		place,
		title,
		schedule = null,
		from = null,
		highlighted = false,
		onopen,
		onhover
	}: {
		place: ExplorePlaceCard;
		/** A pickup's name, shown first; the place's own name when left out. */
		title?: string;
		/** When the pickup is open, if known. */
		schedule?: PickupSchedule | null;
		/** Where its distance is measured from (the map's center); null for none. */
		from?: [number, number] | null;
		/** True while its pin is pointed at on the map. */
		highlighted?: boolean;
		/** Open the place's sheet. */
		onopen: (key: string) => void;
		/** The mouse moved onto the card (its pin's key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();

	function keydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		onopen(place.key);
	}
</script>

<div
	role="button"
	tabindex="0"
	aria-label={title ?? place.name}
	data-slot="explore-sheets-place-card"
	data-pin-key={locationPinKey(place.key)}
	data-highlighted={highlighted || undefined}
	onclick={() => onopen(place.key)}
	onkeydown={keydown}
	onpointerenter={(event) => event.pointerType === 'mouse' && onhover?.(locationPinKey(place.key))}
	onpointerleave={(event) => event.pointerType === 'mouse' && onhover?.(null)}
	class={exploreCardClass}
>
	<ExploreSheetsPlaceCardBody {place} {title} {schedule} {from} />
</div>

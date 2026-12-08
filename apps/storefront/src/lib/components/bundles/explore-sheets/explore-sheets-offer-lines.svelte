<!--
	An offer's lines under its name, on its card and on its sheet (Joe, 2026-12-01):
	- what it is and when, after its icon: "pickup Saturdays 9am – 3pm · Jun 13 – Nov 21 ’26"
	  (a pin), "delivery Wednesdays 8am – 12pm" (a truck);
	- a delivery's order deadline ("order by Mon 5pm") and money ("$150 minimum · free
	  delivery").
	Day and month names keep their capitals; the rest is lowercase like the app.
-->
<script lang="ts">
	import MapPinIcon from 'phosphor-svelte/lib/MapPinIcon';
	import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
	import {
		deliveryMoneyText,
		deliveryWhenText,
		orderByText,
		scheduleText
	} from '#lib/components/bundles/explore-results/index.ts';
	import type { SheetOffer } from './explore-sheets-offers.ts';

	let { offer }: { offer: SheetOffer } = $props();

	/**
	 * When: a pickup's days, hours and season, or a delivery's days and window. '' when the
	 * seller hasn't said, so the line is just "pickup" or "delivery".
	 */
	const when = $derived(
		offer.kind === 'pickup'
			? offer.pickup.schedule
				? scheduleText(offer.pickup.schedule)
				: ''
			: deliveryWhenText(offer.delivery)
	);

	/** A delivery's order deadline ("order by Mon 5pm"); '' for a pickup or when not given. */
	const orderBy = $derived(offer.kind === 'delivery' ? orderByText(offer.delivery) : '');

	/** A delivery's minimum and fee ("$150 minimum · free delivery"); '' for a pickup or none. */
	const money = $derived(offer.kind === 'delivery' ? deliveryMoneyText(offer.delivery) : '');

	/** The icon before "pickup" (a pin) or "delivery" (a truck). */
	const Icon = $derived(offer.kind === 'pickup' ? MapPinIcon : TruckIcon);
</script>

<p class="flex items-start gap-1 text-sidebar-foreground/85">
	<Icon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
	<span>
		{offer.kind === 'pickup' ? 'Pickup' : 'Delivery'}
		{#if when}<span class="normal-case">{when}</span>{/if}
	</span>
</p>
{#if orderBy}<p class="text-sidebar-foreground/85 normal-case">{orderBy}</p>{/if}
{#if money}<p>{money}</p>{/if}

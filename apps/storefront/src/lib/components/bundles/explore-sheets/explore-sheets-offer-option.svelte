<!--
	One way to get an offer, as the lines of its row on the offer's sheet (Joe, 2026-12-16:
	each way has its own days and order deadline), top to bottom:
	- its name as the seller wrote it ("Portland delivery (Wed)"), with its kind's icon in the
	  row's top right corner (a truck for a delivery, a pin for a pickup, a basket for an
	  on-site place; Joe 2026-12-19, it was before the name);
	- when: "Wednesdays 8am – 12pm", "Saturdays 9am – 3pm · Jun 13 – Nov 21 ’26", or for an
	  on-site place "open Tue – Sat 10am – 5pm";
	- its order deadline: "order by Mon 5pm" (none on-site: nothing is ordered ahead);
	- where: a delivery's area and money ("to Portland · $150 minimum · free delivery"), or a
	  pickup's place and town ("at PSU Farmers Market · Portland, OR"; the place's name opens
	  its sheet, with the other sellers there).
	Names, days, months and towns keep their capitals; the rest is lowercase like the app.
-->
<script lang="ts">
	import type { ExploreOfferOption } from '#lib/api/shop/explore-types.ts';
	import {
		deliveryMoneyText,
		deliveryWhenText,
		orderByText,
		scheduleText
	} from '#lib/components/bundles/explore-results/index.ts';
	import { offerBoxLooks } from './explore-sheets-filters.svelte.ts';
	import { optionBoxOf, optionTown } from './explore-sheets-offers.ts';

	let {
		option,
		onopenplace
	}: {
		option: ExploreOfferOption;
		/** A pickup's place was clicked: open its sheet on top (its key). */
		onopenplace: (key: string) => void;
	} = $props();

	/**
	 * Its kind's icon (a truck, a pin or a basket) and the icon's color, its kind's: gold, the
	 * primary amber or brown (Joe, 2026-12-19).
	 */
	const look = $derived(offerBoxLooks[optionBoxOf(option)]);

	/**
	 * When: a delivery's days and window, or a pickup's days, hours and season. '' when the
	 * seller hasn't said.
	 */
	const when = $derived(
		option.kind === 'delivery'
			? deliveryWhenText(option)
			: option.schedule
				? scheduleText(option.schedule)
				: ''
	);

	/** Its order deadline ("order by Mon 5pm"); '' on-site, or when the seller hasn't said. */
	const orderBy = $derived(
		option.kind === 'delivery'
			? orderByText(option.days, option.orderBy)
			: orderByText(option.schedule?.days ?? [], option.orderBy)
	);

	/** A delivery's minimum and fee ("$150 minimum · free delivery"); '' for a pickup or none. */
	const money = $derived(option.kind === 'delivery' ? deliveryMoneyText(option) : '');
</script>

<!-- It fills its row, so the icon at the end of the name sits in the row's top right corner. -->
<div data-slot="explore-sheets-offer-option" class="flex min-w-0 flex-1 flex-col gap-0.5">
	<p
		class="flex items-start justify-between gap-2 font-semibold text-sidebar-foreground normal-case"
	>
		<span>{option.name}</span>
		<look.icon class={['mt-0.5 size-4 shrink-0', look.iconColor]} aria-hidden="true" />
	</p>
	{#if when}
		<p class="text-sidebar-foreground/85">
			<!-- An on-site place is open then; the others run then. -->
			{#if !option.ordersOnline}Open{/if}
			<span class="normal-case">{when}</span>
		</p>
	{:else if !option.ordersOnline}
		<p class="text-sidebar-foreground/85">On-site</p>
	{/if}
	{#if orderBy}<p class="text-sidebar-foreground/85 normal-case">{orderBy}</p>{/if}
	{#if option.kind === 'pickup'}
		{@const place = option.place}
		{@const town = optionTown(option)}
		<p>
			At
			<button
				type="button"
				class="text-start text-link normal-case underline-offset-4 hover:underline"
				onclick={() => onopenplace(place.key)}
			>
				{place.name}
			</button>
			{#if town}<span class="normal-case">· {town}</span>{/if}
		</p>
	{:else}
		{@const where = [option.area ? `to ${option.area}` : '', money].filter(Boolean).join(' · ')}
		<!-- The area is a place's name; "to", "minimum" and "free delivery" are already lowercase. -->
		{#if where}<p class="normal-case">{where}</p>{/if}
	{/if}
</div>

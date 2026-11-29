<!--
	A delivery option as a card (Joe, 2026-11-28: deliveries look like the other cards and say
	when to order by), top to bottom:
	- its name as the seller wrote it: "Portland delivery (Wed)";
	- "Delivery", with a truck;
	- when it comes: "Wednesdays 8am – 12pm";
	- the deadline: "order by Mon 5pm";
	- where it goes and the money: "Portland · $150 minimum · free delivery".
	It opens nothing (deliveries have no sheet or pin yet), so it doesn't grow when pointed at.
-->
<script lang="ts">
	import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
	import type { ExploreDelivery } from '#lib/api/shop/explore-types.ts';
	import { exploreCardStaticClass } from '#lib/components/bundles/explore-results/index.ts';
	import { deliveryMoneyText, deliveryWhenText, orderByText } from './explore-sheets-text.ts';

	let { delivery }: { delivery: ExploreDelivery } = $props();

	/** "Wednesdays 8am – 12pm", or ''. */
	const when = $derived(deliveryWhenText(delivery));
	/** "order by Mon 5pm", or ''. */
	const orderBy = $derived(orderByText(delivery));
	/** "$150 minimum · free delivery", or ''. */
	const money = $derived(deliveryMoneyText(delivery));
</script>

<div data-slot="explore-sheets-delivery-card" class={exploreCardStaticClass}>
	<h3 class="font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case">
		{delivery.name}
	</h3>
	<p class="flex items-center gap-1">
		<TruckIcon class="size-3.5 shrink-0" aria-hidden="true" />
		Delivery
	</p>
	<!-- Day names keep their capitals; the strings are lowercase otherwise. -->
	{#if when}<p class="text-sidebar-foreground/85 normal-case">{when}</p>{/if}
	{#if orderBy}<p class="text-sidebar-foreground/85 normal-case">{orderBy}</p>{/if}
	{#if delivery.area || money}
		<p class="flex flex-wrap gap-x-1">
			{#if delivery.area}<span class="normal-case">{delivery.area}</span>{/if}
			{#if delivery.area && money}<span aria-hidden="true">·</span>{/if}
			{#if money}<span>{money}</span>{/if}
		</p>
	{/if}
</div>

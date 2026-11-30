<!--
	A delivery option as a card (Joe, 2026-11-28: deliveries look like the other cards and say
	when to order by), top to bottom:
	- one row, like a pickup card's: its name as the seller wrote it on the left ("Portland
	  delivery (Wed)"), a truck and the area it covers on the right ("Portland");
	- when it comes: "Wednesdays 8am – 12pm";
	- the deadline: "order by Mon 5pm";
	- the money: "$150 minimum · free delivery".
	It opens nothing (deliveries have no sheet or pin yet), so it doesn't grow when pointed at.
-->
<script lang="ts">
	import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
	import type { ExploreDelivery } from '#lib/api/shop/explore-types.ts';
	import {
		deliveryMoneyText,
		deliveryWhenText,
		exploreCardStaticClass,
		orderByText
	} from '#lib/components/bundles/explore-results/index.ts';

	let { delivery }: { delivery: ExploreDelivery } = $props();

	/** "Wednesdays 8am – 12pm", or ''. */
	const when = $derived(deliveryWhenText(delivery));
	/** "order by Mon 5pm", or ''. */
	const orderBy = $derived(orderByText(delivery));
	/** "$150 minimum · free delivery", or ''. */
	const money = $derived(deliveryMoneyText(delivery));
</script>

<div data-slot="explore-sheets-delivery-card" class={exploreCardStaticClass}>
	<div class="flex items-start justify-between gap-3">
		<h3
			class="min-w-0 font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case"
		>
			{delivery.name}
		</h3>
		<p class="flex shrink-0 items-center gap-x-1 pt-0.5">
			<span class="inline-flex items-center" title="Delivery">
				<TruckIcon class="size-4 shrink-0" aria-hidden="true" />
				<span class="sr-only">Delivery</span>
			</span>
			{#if delivery.area}<span class="normal-case">{delivery.area}</span>{/if}
		</p>
	</div>
	<!-- Day names keep their capitals; the strings are lowercase otherwise. -->
	{#if when}<p class="text-sidebar-foreground/85 normal-case">{when}</p>{/if}
	{#if orderBy}<p class="text-sidebar-foreground/85 normal-case">{orderBy}</p>{/if}
	{#if money}<p>{money}</p>{/if}
</div>

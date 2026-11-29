<!--
	A row of orders, newest first, that scrolls sideways (Joe, 2026-11-27/28): a business card's
	sales and purchases, and under each business in a sheet's Sales and Purchases lists. Each
	order is a small tinted card:
	- the other business's name, when the row mixes several (`partner`, a card's own rows);
	- its day ("Nov 18");
	- what was in it ("20 lb leeks", "24 ct kale"), one line per product.
	Its year ("’26") sits alone in the top right corner, on the first line (Joe, 2026-11-28).
	Each card is as tall as its order (items-start), up to 6 products; past that the products
	run into more columns and the card grows wider instead (Joe, 2026-11-28), so a 20-item order
	stands out without towering. Names and the day keep their capitals.
-->
<script lang="ts">
	import type { ExploreOrder } from '#lib/api/shop/explore-types.ts';
	import { exploreMiniCardClass, exploreRowClass } from './explore-results-card-style.ts';
	import { orderDayText, orderLineText, orderYearText } from './explore-results-orders.ts';

	let {
		orders,
		label
	}: {
		/** The orders, newest first. Nothing shows when there are none. */
		orders: ExploreOrder[];
		/** What the row is, for screen readers, e.g. "Recent orders: Coquine". */
		label: string;
	} = $props();

	/** The most products in one column; a bigger order adds columns. */
	const ROWS_PER_COLUMN = 6;
</script>

{#if orders.length > 0}
	<ul data-slot="explore-results-orders" aria-label={label} class={exploreRowClass}>
		{#each orders as order, index (`${order.placedAt}:${order.partner?.slug ?? index}`)}
			<li class={exploreMiniCardClass}>
				<!-- The first line (the other business, or else the day), with the year at its right end. -->
				<div class="flex items-baseline gap-3">
					{#if order.partner}
						<p class="font-semibold whitespace-nowrap text-sidebar-foreground normal-case">
							{order.partner.name}
						</p>
					{:else}
						<p class="whitespace-nowrap text-muted-foreground normal-case">{orderDayText(order)}</p>
					{/if}
					<p class="ms-auto whitespace-nowrap text-muted-foreground">{orderYearText(order)}</p>
				</div>
				{#if order.partner}
					<p class="whitespace-nowrap text-muted-foreground normal-case">{orderDayText(order)}</p>
				{/if}
				<div
					class={[
						'gap-x-4',
						order.lines.length > ROWS_PER_COLUMN && 'grid grid-flow-col grid-rows-6'
					]}
				>
					{#each order.lines as line (line.product)}
						<p class="whitespace-nowrap text-sidebar-foreground/85">{orderLineText(line)}</p>
					{/each}
				</div>
			</li>
		{/each}
	</ul>
{/if}

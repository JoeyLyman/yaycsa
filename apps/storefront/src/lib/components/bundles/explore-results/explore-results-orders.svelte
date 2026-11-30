<!--
	A row of orders, newest first, that scrolls sideways (Joe, 2026-11-27/28): a business card's
	sales and purchases, and under each business in a sheet's Sales and Purchases lists. Each
	order is a small tinted card:
	- the other business's name, when the row mixes several (`partner`, a card's own rows);
	- its day, with the year right after it under the name ("Nov 18 ’26", Joe 2026-11-30); or,
	  with no name line (a sheet's lists), the day first with the year alone in the top right
	  corner (Joe, 2026-11-28);
	- what was in it ("20 lb leeks", "24 ct kale"), one line per product.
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
				{#if order.partner}
					<!-- The other business, then the day with its year right after it. -->
					<p class="font-semibold whitespace-nowrap text-sidebar-foreground normal-case">
						{order.partner.name}
					</p>
					<p class="whitespace-nowrap text-muted-foreground normal-case">
						{orderDayText(order)}
						{orderYearText(order)}
					</p>
				{:else}
					<!-- No name line: the day first, the year alone in the top right corner. -->
					<div class="flex items-baseline gap-3">
						<p class="whitespace-nowrap text-muted-foreground normal-case">{orderDayText(order)}</p>
						<p class="ms-auto whitespace-nowrap text-muted-foreground">{orderYearText(order)}</p>
					</div>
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

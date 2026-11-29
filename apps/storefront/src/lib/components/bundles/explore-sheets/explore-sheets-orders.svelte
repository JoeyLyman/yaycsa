<!--
	A business's latest orders with one other business, newest first, in a row that scrolls
	sideways (Joe, 2026-11-27): under each buyer in "Find its food at" and each seller in
	"Buys from". Each order is a small tinted card: its day ("Nov 18"), then what was in it
	("20 lb leeks", "24 ct kale"), one line per product. Each card is as tall as its order
	(items-start), so a 20-item order stands out (Joe, 2026-11-28). The day keeps its capital.
-->
<script lang="ts">
	import type { ExploreOrder } from '#lib/api/shop/explore-types.ts';
	import { orderDayText, orderLineText } from './explore-sheets-text.ts';

	let {
		orders,
		label
	}: {
		/** The orders, newest first. Nothing shows when there are none. */
		orders: ExploreOrder[];
		/** What the row is, for screen readers, e.g. "Recent orders: Coquine". */
		label: string;
	} = $props();
</script>

{#if orders.length > 0}
	<ul
		data-slot="explore-sheets-orders"
		aria-label={label}
		class="-mx-2 flex snap-x scroll-px-2 [scrollbar-width:none] items-start gap-2 overflow-x-auto px-2"
	>
		{#each orders as order (order.placedAt)}
			<li class="shrink-0 snap-start rounded-lg bg-sidebar-tint px-2.5 py-1.5 text-xs">
				<p class="text-muted-foreground normal-case">{orderDayText(order)}</p>
				{#each order.lines as line (line.product)}
					<p class="whitespace-nowrap text-sidebar-foreground/85">{orderLineText(line)}</p>
				{/each}
			</li>
		{/each}
	</ul>
{/if}

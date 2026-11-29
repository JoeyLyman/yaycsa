<!--
	A business's Sales or Purchases on its card (Joe, 2026-11-28): the counted line as the
	row's title ("Sales: 20 restaurants · 5 grocery stores · 3 distributors"), then its latest
	orders with every business, each naming the other business. Nothing when it has neither.
-->
<script lang="ts">
	import type { ExploreOrder } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsLabeledLine from './explore-results-labeled-line.svelte';
	import ExploreResultsOrders from './explore-results-orders.svelte';
	import type { LabeledLine } from './explore-results-lines.ts';

	let {
		line,
		orders,
		label
	}: {
		/** The title: the business's Sales or Purchases line (null when it has none). */
		line: LabeledLine;
		/** Its latest sales or purchases, newest first. */
		orders: ExploreOrder[];
		/** What the row is, for screen readers, e.g. "Recent sales: Gathering Together Farm". */
		label: string;
	} = $props();
</script>

{#if line || orders.length > 0}
	<div data-slot="explore-results-activity" class="mt-2 flex flex-col gap-1.5">
		{#if line}<ExploreResultsLabeledLine {line} />{/if}
		<ExploreResultsOrders {orders} {label} />
	</div>
{/if}

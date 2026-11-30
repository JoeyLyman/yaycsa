<!--
	A business's Sales or Purchases on its card (Joe, 2026-11-28): a title line with the counted
	line on the left ("Sales: restaurants (95) · grocery stores (23)") and its rating on that
	side at the right end ("★ 4.9 (268 reviews)": as a seller on Sales, as a buyer on
	Purchases), then its latest orders with every business, each naming the other business.
	Nothing when it has neither a line, a rating nor orders.
-->
<script lang="ts">
	import type { ExploreOrder, ExploreRating } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsLabeledLine from './explore-results-labeled-line.svelte';
	import ExploreResultsOrders from './explore-results-orders.svelte';
	import { ratingText, type LabeledLine } from './explore-results-lines.ts';

	let {
		line,
		rating = null,
		orders,
		label
	}: {
		/** The title: the business's Sales or Purchases line (null when it has none). */
		line: LabeledLine;
		/** Its rating on this side (seller for Sales, buyer for Purchases), or null. */
		rating?: ExploreRating | null;
		/** Its latest sales or purchases, newest first. */
		orders: ExploreOrder[];
		/** What the row is, for screen readers, e.g. "Recent sales: Gathering Together Farm". */
		label: string;
	} = $props();

	/** "★ 4.9 (268 reviews)", or ''. */
	const stars = $derived(ratingText(rating));
</script>

{#if line || stars || orders.length > 0}
	<div data-slot="explore-results-activity" class="mt-2 flex flex-col gap-1.5">
		{#if line || stars}
			<!-- The rating keeps to the right end; if the counts are long it wraps under them. -->
			<div class="flex flex-wrap items-baseline gap-x-3">
				{#if line}<ExploreResultsLabeledLine {line} />{/if}
				{#if stars}
					<p data-slot="explore-results-rating" class="ms-auto shrink-0 text-sidebar-foreground/85">
						{stars}
					</p>
				{/if}
			</div>
		{/if}
		<ExploreResultsOrders {orders} {label} />
	</div>
{/if}

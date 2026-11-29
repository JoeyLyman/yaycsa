<!--
	A business's rating row, on its card and at the top of its sheet (design/explore.md, "The
	card"): "★ 4.8 (54 reviews) · 3% avg to YAYCSA" (Joe, 2026-11-28: the review count after
	the rating, then the %; no sales count, since the Sales row and tab count its sales). Each
	part is left out when it has nothing to say. Its kinds, town and distance share the row
	above it (the card's name row, or the sheet's first line); Offers, Sales and Purchases are
	rows of their own.
-->
<script lang="ts">
	import type { ExploreCardBusiness } from '#lib/api/shop/explore-types.ts';
	import { percentLine, ratingText } from './explore-results-lines.ts';

	let {
		business
	}: {
		business: Pick<ExploreCardBusiness, 'rating' | 'reviewCount' | 'averagePercentToYaycsa'>;
	} = $props();

	/** The row's parts that have something in them: rating and reviews, then the %. */
	const parts = $derived(
		[ratingText(business), percentLine(business.averagePercentToYaycsa)].filter(Boolean)
	);
</script>

{#if parts.length > 0}
	<!-- A wrapping row with an even gap, so the spacing around each "·" doesn't depend on whitespace. -->
	<p data-slot="explore-results-facts" class="flex flex-wrap gap-x-1">
		{#each parts as part, index (part)}
			{#if index > 0}<span aria-hidden="true">·</span>{/if}
			<span>{part}</span>
		{/each}
	</p>
{/if}

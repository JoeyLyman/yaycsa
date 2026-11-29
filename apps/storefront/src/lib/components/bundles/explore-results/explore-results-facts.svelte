<!--
	A business's facts, on its card and at the top of its sheet (design/explore.md, "The card"),
	so both read the same:
	- its kinds, each with a little icon ("Farm · Restaurant · Store"), unless `showKinds` is
	  false: a card shows them beside its name instead (Joe, 2026-11-28);
	- one row: "★ 4.8 (435 sales) · Albany, OR · 12 mi" (the distance when there is one) on the
	  left, "3% avg to YAYCSA" on the right (Joe, 2026-11-28).
	Offers, Sales and Purchases are rows of their own (ExploreResultsOffers, -Activity).
-->
<script lang="ts">
	import type { ExploreCardBusiness } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsKinds from './explore-results-kinds.svelte';
	import ExploreResultsRating from './explore-results-rating.svelte';
	import { percentLine } from './explore-results-lines.ts';

	let {
		business,
		showKinds = true
	}: {
		business: Pick<
			ExploreCardBusiness,
			| 'businessKinds'
			| 'rating'
			| 'salesCount'
			| 'city'
			| 'region'
			| 'averagePercentToYaycsa'
			| 'distanceMeters'
		>;
		/** True (default): a kinds line first. False when the kinds sit beside the name. */
		showKinds?: boolean;
	} = $props();

	/** Its average payment to YAYCSA; '' when unknown. */
	const percent = $derived(percentLine(business.averagePercentToYaycsa));
</script>

{#if showKinds}<ExploreResultsKinds kinds={business.businessKinds} />{/if}
<div class="flex items-baseline gap-x-2">
	<ExploreResultsRating {business} distanceMeters={business.distanceMeters ?? undefined} />
	{#if percent}<p class="ms-auto shrink-0 text-xs">{percent}</p>{/if}
</div>

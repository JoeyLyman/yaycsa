<!--
	A business's line 3: "★ 4.8 (435 sales) · Albany, OR · 12 mi". The town shows as written
	(proper nouns keep their capitals, Joe 2026-11-26); the rest goes lowercase like the app.
	Nothing when there's nothing to say.
-->
<script lang="ts">
	import type { ExploreBusiness } from '#lib/api/shop/explore-types.ts';
	import { ratingParts } from './explore-results-lines.ts';

	let {
		business,
		distanceMeters
	}: {
		business: Pick<ExploreBusiness, 'rating' | 'salesCount' | 'city' | 'region'>;
		/** From the map's center; left out on a business's sheet. */
		distanceMeters?: number;
	} = $props();

	/** The line's parts that have something in them, in order. */
	const parts = $derived.by(() => {
		const { rating, town, distance } = ratingParts(business, distanceMeters);
		return [
			{ text: rating, isName: false },
			{ text: town, isName: true },
			{ text: distance, isName: false }
		].filter((part) => part.text);
	});
</script>

{#if parts.length > 0}
	<!-- A wrapping row with an even gap, so the spacing around each "·" doesn't depend on whitespace. -->
	<p class="flex min-w-0 flex-wrap gap-x-1">
		{#each parts as part, index (part.text)}
			{#if index > 0}<span aria-hidden="true">·</span>{/if}
			<span class={part.isName ? 'normal-case' : undefined}>{part.text}</span>
		{/each}
	</p>
{/if}

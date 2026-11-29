<!--
	What's inside a business card (design/explore.md, "The card"): its name, its facts
	(ExploreResultsFacts), anything extra the caller adds (`extra`, e.g. a market's sheet says
	which of its pickups is there), and a row of photos. The list's cards, the search
	suggestions and the sheets' lists wrap it in their own element with `exploreCardClass`.
	The name keeps its capitals (a proper noun); the rest is lowercase like the app.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ExploreCardBusiness } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsFacts from './explore-results-facts.svelte';
	import ExploreResultsPhotos from './explore-results-photos.svelte';

	let {
		business,
		extra
	}: {
		business: ExploreCardBusiness;
		/** Lines added after the facts, before the photos. */
		extra?: Snippet;
	} = $props();
</script>

<h3 class="font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case">
	{business.name}
</h3>
<ExploreResultsFacts {business} />
{@render extra?.()}
{#if business.photos.length > 0}
	<div class="mt-2">
		<ExploreResultsPhotos photos={business.photos} />
	</div>
{/if}

<!--
	What's inside a business card (design/explore.md, "The card"): its name, its facts
	(ExploreResultsFacts) and a row of photos. The list's cards (ExploreResultsCard) and the
	search suggestions' business cards wrap it in their own element with `exploreCardClass`.
	The name keeps its capitals (a proper noun); the rest is lowercase like the app.
-->
<script lang="ts">
	import type { ExploreBusiness } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsFacts from './explore-results-facts.svelte';
	import ExploreResultsPhotos from './explore-results-photos.svelte';

	let { business }: { business: ExploreBusiness } = $props();
</script>

<h3 class="font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case">
	{business.name}
</h3>
<ExploreResultsFacts {business} distanceMeters={business.distanceMeters} />
{#if business.photos.length > 0}
	<div class="mt-2">
		<ExploreResultsPhotos photos={business.photos} />
	</div>
{/if}

<!--
	A person's review in a business page's People group (Joe, 2026-12-16, like Yelp or Google
	reviews), as a card like Explore's others, top to bottom:
	- their name (first name and last initial, "Deborah V.") on the left, the day they wrote
	  it ("Nov 19 ’26") on the right;
	- their stars ("★★★★☆") and how many orders between them and the business;
	- what they wrote;
	- their photos, when they added some.
	People are never pins on the map (a person's home stays private), so the card opens
	nothing and doesn't grow when pointed at.
-->
<script lang="ts">
	import type { ExplorePersonReview } from '#lib/api/shop/explore-types.ts';
	import {
		exploreCardStaticClass,
		ExploreResultsPhotos
	} from '#lib/components/bundles/explore-results/index.ts';

	let {
		review,
		one,
		many
	}: {
		review: ExplorePersonReview;
		/** What one of their orders is called on this side: "purchase" (Sales) or "sale". */
		one: string;
		/** And more than one: "purchases" or "sales". */
		many: string;
	} = $props();

	/** "Nov 19 ’26": the day they wrote it, in UTC like it's stored. */
	const day = $derived.by(() => {
		const date = new Date(review.reviewedAt);
		const month = date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
		return `${month} ${date.getUTCDate()} ’${String(date.getUTCFullYear()).slice(2)}`;
	});

	/** "★★★★☆": their stars out of five. */
	const stars = $derived('★'.repeat(review.stars) + '☆'.repeat(Math.max(0, 5 - review.stars)));
</script>

<article data-slot="explore-sheets-person-card" class={exploreCardStaticClass}>
	<div class="flex items-baseline justify-between gap-3">
		<!-- A person's name keeps its capitals; so do the month names. -->
		<h3 class="min-w-0 font-heading text-base font-bold text-sidebar-foreground normal-case">
			{review.name}
		</h3>
		<p class="shrink-0 normal-case">{day}</p>
	</div>
	<p class="text-sidebar-foreground/85">
		<span class="text-primary" aria-label="{review.stars} of 5 stars">{stars}</span>
		<span aria-hidden="true">·</span>
		{review.orders}
		{review.orders === 1 ? one : many}
	</p>
	<p class="text-sidebar-foreground">{review.text}</p>
	{#if review.photos.length > 0}
		<div class="mt-2">
			<ExploreResultsPhotos photos={review.photos} />
		</div>
	{/if}
</article>

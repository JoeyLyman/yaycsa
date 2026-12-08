<!--
	Explore's list (design/explore.md): one business per row at every screen size, like Apple
	Maps, in the order given (closest to the map's center first). It follows the map: the
	page hands it the businesses on the map, loaded again after every move.

	Cards sit 16px apart (Joe, 2026-12-01: they had grown denser and needed more room).

	Updates aren't abrupt (Joe, 2026-11-26): when the map moves, cards that stay glide to
	their new place and new ones fade in. If a load takes a while (`slow`), the old list dims
	until the new one arrives (the page shows a spinner by its summary line).
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade } from 'svelte/transition';
	import type { ExploreBusiness } from '#lib/api/shop/explore-types.ts';
	import { Spinner } from '#lib/components/bits/spinner/index.ts';
	import ExploreResultsCard from './explore-results-card.svelte';

	let {
		businesses,
		loaded,
		slow = false,
		search,
		hrefFor,
		highlightedSlug = null,
		onopen,
		onhover
	}: {
		/** The businesses on the map (and matching the search), closest first. */
		businesses: ExploreBusiness[];
		/** False until the first load is back, so "nothing here" doesn't flash first. */
		loaded: boolean;
		/** True while a load has been taking a while: a spinner shows and the list dims. */
		slow?: boolean;
		/** The search narrowing the list (?q=), '' for none: named when nothing matches. */
		search: string;
		/** A business's page (resolved), for its card's link. */
		hrefFor: (slug: string) => string;
		/** The business whose pin is pointed at, whose card lights up. */
		highlightedSlug?: string | null;
		/** A card was clicked: open that business. */
		onopen: (slug: string) => void;
		/** The mouse moved onto a card (its slug) or off it (null). */
		onhover?: (slug: string | null) => void;
	} = $props();

	/**
	 * 1 normally, 0 for people who asked for less motion: multiplies the glide and fade
	 * durations, so their cards just jump into place.
	 */
	const motionScale = $derived(prefersReducedMotion.current ? 0 : 1);
</script>

<!-- Before the first load there's nothing to dim, so a spinner holds the list's place. -->
{#if !loaded}
	<div class="flex justify-center py-3 text-muted-foreground">
		<Spinner class="size-5" />
	</div>
{/if}

{#if businesses.length > 0}
	<ul
		data-slot="explore-results"
		class={[
			'flex flex-col gap-4 motion-safe:transition-opacity motion-safe:duration-200',
			slow && 'opacity-50'
		]}
	>
		{#each businesses as business (business.slug)}
			<li animate:flip={{ duration: 250 * motionScale }} in:fade={{ duration: 200 * motionScale }}>
				<ExploreResultsCard
					{business}
					href={hrefFor(business.slug)}
					highlighted={business.slug === highlightedSlug}
					{onopen}
					{onhover}
				/>
			</li>
		{/each}
	</ul>
{:else if loaded && !slow}
	<p data-slot="explore-results-empty" class="py-6 text-center text-muted-foreground">
		{#if search}
			Nothing matches “<span class="normal-case">{search}</span>” on this part of the map. Try
			zooming out.
		{:else}
			No businesses on this part of the map. Try zooming out.
		{/if}
	</p>
{/if}

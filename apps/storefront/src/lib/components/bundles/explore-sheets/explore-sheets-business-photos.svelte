<!--
	A business page's Photos tab (Joe, 2026-12-16): the photos from the sources ticked in its
	checkboxes (its own, its offers', other businesses' reviews', people's reviews', see
	explore-sheets-business.svelte), in a grid of squares, three across, each photo once. Its
	first photo is also its page's cover.

	The photos are linked from businesses' own websites (demo data), so they're asked for with
	no referrer: some sites refuse photos requested from another site's page. A photo that
	fails to load is hidden rather than shown broken (like ExploreResultsPhotos).
-->
<script lang="ts">
	let { photos }: { photos: string[] } = $props();
</script>

<ul data-slot="explore-sheets-business-photos" class="grid grid-cols-3 gap-1.5">
	{#each photos as photo (photo)}
		<li class="has-[img[hidden]]:hidden">
			<img
				src={photo}
				alt=""
				loading="lazy"
				decoding="async"
				referrerpolicy="no-referrer"
				draggable="false"
				onerror={(event) => ((event.currentTarget as HTMLImageElement).hidden = true)}
				class="aspect-square w-full rounded-lg bg-sidebar-tint object-cover"
			/>
		</li>
	{/each}
</ul>

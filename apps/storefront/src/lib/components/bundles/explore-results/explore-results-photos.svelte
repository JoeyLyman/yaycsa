<!--
	A business's photos in a row that scrolls sideways (swipe, trackpad, or shift + mouse
	wheel), Apple Maps style: rounded 4:3 thumbnails, about three showing (Joe, 2026-11-26). It
	scrolls smoothly, without snapping to each photo (Joe, 2026-11-28).
	Nothing at all when there are no photos.

	The photos are linked from each business's own website (demo data), so they're asked for
	with no referrer: some sites refuse photos requested from another site's page. A photo
	that fails to load is hidden rather than shown broken.
-->
<script lang="ts">
	let {
		photos,
		max = 6,
		size = 'card'
	}: {
		/** Photo links, best first. */
		photos: string[];
		/** The most to show. */
		max?: number;
		/** 'card': about three showing. 'large': about one and a half (a business's sheet). */
		size?: 'card' | 'large';
	} = $props();

	/**
	 * The photos shown: the first `max`, each once. A photo listed twice shows once (the list
	 * is keyed by the photo, and a repeated key crashed the page: Lady Lane Farm, 2026-12-19).
	 */
	const shown = $derived([...new Set(photos)].slice(0, max));
</script>

{#if shown.length > 0}
	<div
		data-slot="explore-results-photos"
		class="-mx-1 flex [scrollbar-width:none] gap-2 overflow-x-auto overscroll-x-contain px-1 [&::-webkit-scrollbar]:hidden"
	>
		{#each shown as photo (photo)}
			<img
				src={photo}
				alt=""
				loading="lazy"
				decoding="async"
				referrerpolicy="no-referrer"
				draggable="false"
				onerror={(event) => ((event.currentTarget as HTMLImageElement).hidden = true)}
				class={[
					'aspect-4/3 shrink-0 rounded-lg bg-muted object-cover',
					size === 'card' ? 'w-[35%]' : 'w-[70%]'
				]}
			/>
		{/each}
	</div>
{/if}

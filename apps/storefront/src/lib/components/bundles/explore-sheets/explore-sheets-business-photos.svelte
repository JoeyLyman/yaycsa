<!--
	A business page's Photos tab (Joe, 2026-12-16): all its photos in a grid of squares, three
	across, its own first, then the ones people added with their reviews (each once). Its
	first photo is also its page's cover.
-->
<script lang="ts">
	let { photos }: { photos: string[] } = $props();
</script>

{#if photos.length > 0}
	<ul data-slot="explore-sheets-business-photos" class="grid grid-cols-3 gap-1.5">
		{#each photos as photo (photo)}
			<li>
				<img
					src={photo}
					alt=""
					loading="lazy"
					draggable="false"
					class="aspect-square w-full rounded-lg bg-sidebar-tint object-cover"
				/>
			</li>
		{/each}
	</ul>
{:else}
	<p class="py-2 text-muted-foreground">No photos on yaycsa yet.</p>
{/if}

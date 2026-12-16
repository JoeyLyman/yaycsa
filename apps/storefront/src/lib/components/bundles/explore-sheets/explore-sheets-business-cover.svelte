<!--
	The top of a business's page when it has a photo (Joe, 2026-12-16, like Apple Maps): its
	first photo across the whole sheet as a cover, its logo on the photo's bottom left corner,
	then its name big under it. Its other photos are in the Photos tab.
	- Wide: the cover is the top of the sheet, under the ✕ (SidePanelLayer with `cover`); the
	  sheet's title row only shows the name once the photo has scrolled up under it (the photo
	  carries data-layer-cover so the sheet can tell).
	- Narrow: the sheet's handle row (with the name) stays on top, so the cover sits right
	  under it and the big name is left out.
	The name here is for the eye only: the sheet's title is its heading for screen readers.
-->
<script lang="ts">
	import type { BusinessKind } from '#lib/api/shop/explore-types.ts';
	import ExploreSheetsBusinessLogo from './explore-sheets-business-logo.svelte';

	let {
		photo,
		name,
		kinds
	}: {
		/** The cover photo's link (its first photo). */
		photo: string;
		/** Its name, keeping its capitals. */
		name: string;
		/** Its kinds, for the logo. */
		kinds: BusinessKind[];
	} = $props();
</script>

<!--
	Full width (the sheet's content has 16px sides). On a phone it starts under the handle row:
	mt-3 takes back the 12px the content reaches up into that row. 12px to the line under it
	(mb-3).
-->
<div data-slot="explore-sheets-business-cover" class="relative -mx-4 mb-3 max-md:mt-3">
	<img
		data-layer-cover
		src={photo}
		alt=""
		class="block h-44 w-full object-cover md:h-52"
		draggable="false"
	/>
	<!--
		The logo sits wholly on the photo, in its bottom left corner (Joe, 2026-12-16: smaller
		and higher up; it was half over the photo's bottom edge). Its rings are shadows that take
		no room (up to 8px around it), so 20px in keeps them 12px from the photo's edges.
	-->
	<ExploreSheetsBusinessLogo {kinds} class="absolute bottom-5 left-5" />
</div>
<p
	aria-hidden="true"
	class="font-heading text-2xl leading-tight font-bold text-sidebar-foreground normal-case max-md:hidden"
>
	{name}
</p>

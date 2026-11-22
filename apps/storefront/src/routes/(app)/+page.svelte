<!--
	Explore (the home page, "/"): sellers in a list + on a map (sitemap: Discover).
	The list goes in the secondary panel (a bottom sheet on phones), the map in the page.

	Search:
	- wide: a search box under the panel's title (the panel is Explore's search screen);
	- narrow: a search bar floats at the top of the map; tapping it fades in a full-screen
	  search screen (a gray box with ‹ back inside on the left, the magnifying glass on the
	  right to submit).
	The map's bar and the wide box show the current search, with a ✕ that drops it. The
	search itself lives in the address (?q=…), so it can be shared, reloaded and undone
	with the back button.

	The map (satellite with roads) fills the whole screen behind everything (SidePanel's
	background): on a wide screen the sidebars slide over it, see-through, without moving
	it; on a narrow one it's behind the search bar, sheet and nav. The page's heading is for
	screen readers only, so nothing covers the map.

	Filters (Farms, Stores, Restaurants, Distributors) sit under Explore in the sidebar nav
	(ExploreFilters) and live in the address (?show=…), like the search.

	Placeholder until it's sketched: the summary line, the list and the search screen's
	body only show where things will go, and the map has no pins yet. Searching only puts
	the text in the address and shows it; nothing is searched yet.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import { hybridStyles, MapView } from '#lib/components/bits/map-view/index.ts';
	import { SearchField, SearchFieldTrigger } from '#lib/components/blocks/search-field/index.ts';
	import { IsMobile } from '#lib/components/hooks/is-mobile.svelte.ts';
	import { FullScreenOverlay } from '#lib/components/layouts/full-screen-overlay/index.ts';
	import { SidePanel } from '#lib/components/layouts/side-panel/index.ts';

	/** The current search, from the address (?q=…), or '' when there's none. */
	const query = $derived(page.url.searchParams.get('q') ?? '');

	/**
	 * Where the map starts until there are pins to fit: the mid-Willamette Valley, between
	 * Corvallis and Albany. [longitude, latitude], GeoJSON order.
	 */
	const mapStartCenter: [number, number] = [-123.18, 44.6];

	/** How far in the map starts: about the valley from Eugene to Salem on a wide screen. */
	const mapStartZoom = 9;

	/**
	 * True below the md breakpoint, where search has its own full-screen screen. Wide
	 * screens search right in the panel, so the screen never shows there.
	 */
	const isMobile = new IsMobile();

	/**
	 * True while the phone's search screen is open. It's a step in the browser history
	 * (shallow routing: same URL, plus page state), so the phone's back button closes it.
	 * Not kept across a reload (SvelteKit drops page state then), so it always closes by
	 * going back one step.
	 */
	const searchOpen = $derived(page.state.searchOpen === true && isMobile.current);

	function openSearch() {
		goto(query ? resolve(`?q=${encodeURIComponent(query)}`) : resolve(''), {
			shallow: true,
			state: { searchOpen: true }
		});
	}

	function closeSearch() {
		history.back();
	}

	/** Run a search: put it in the address ('' clears it). */
	function search(text: string) {
		// From the phone's search screen, the results take its place in the history (so back
		// returns to the map from before it), and focus resets so the keyboard goes away. On
		// a wide screen it's a new history step and the search box keeps the focus.
		const fromSearchScreen = searchOpen;
		goto(text ? resolve(`?q=${encodeURIComponent(text)}`) : resolve(''), {
			replace: fromSearchScreen,
			reset: fromSearchScreen
		});
	}
</script>

<svelte:head>
	<title>Explore · yaycsa</title>
</svelte:head>

<SidePanel title="Explore">
	{#snippet panelTop()}
		<!-- ✕ here drops the search, like the phone's bar. -->
		<SearchField value={query} onsearch={search} onclear={() => search('')} />
	{/snippet}

	{#snippet topBar()}
		<SearchFieldTrigger value={query} onopen={openSearch} onclear={() => search('')} />
	{/snippet}

	{#snippet summary()}
		<!-- Placeholder numbers (Joe's example). -->
		32 farms · 13 restaurants
	{/snippet}

	{#snippet panel()}
		<div class="flex flex-col items-start gap-3">
			<p class="text-muted-foreground">
				{#if query}
					Results for “<span class="normal-case">{query}</span>” go here.
				{:else}
					The Explore list goes here.
				{/if}
			</p>
			<Button href={resolve('old')} variant="outline">See the previous design</Button>
		</div>
	{/snippet}

	{#snippet background()}
		<!-- Satellite with roads and place names (Joe, 2026-11-22). -->
		<MapView center={mapStartCenter} zoom={mapStartZoom} styles={hybridStyles} class="size-full" />
	{/snippet}

	<h1 class="sr-only">Explore</h1>
</SidePanel>

<FullScreenOverlay open={searchOpen} title="Search" onclose={closeSearch}>
	{#snippet top()}
		<!-- Reddit-style plain gray box, ‹ inside it. ✕ here only empties the box, to type anew. -->
		<SearchField look="filled" value={query} onsearch={search} onback={closeSearch} />
	{/snippet}
	<p class="text-muted-foreground">Search suggestions and recent searches go here.</p>
</FullScreenOverlay>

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

	Placeholder until it's sketched: the summary line, the list, the map and the search
	screen's body only show where things will go. Searching only puts the text in the
	address and shows it; nothing is searched yet.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';
	import { SearchField, SearchFieldTrigger } from '#lib/components/blocks/search-field/index.ts';
	import { IsMobile } from '#lib/components/hooks/is-mobile.svelte.ts';
	import { FullScreenOverlay } from '#lib/components/layouts/full-screen-overlay/index.ts';
	import { SidePanel } from '#lib/components/layouts/side-panel/index.ts';

	/** The current search, from the address (?q=…), or '' when there's none. */
	const query = $derived(page.url.searchParams.get('q') ?? '');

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
		<p class="text-muted-foreground">
			{#if query}
				Results for “<span class="normal-case">{query}</span>” go here.
			{:else}
				The Explore list goes here.
			{/if}
		</p>
	{/snippet}

	<PaneHeader>
		<h1 class="truncate">Explore</h1>
	</PaneHeader>
	<div class="flex flex-col items-start gap-3 px-4 pb-4 text-sm">
		<p class="text-muted-foreground">The Explore map goes here.</p>
		<Button href={resolve('old')} variant="outline">See the previous design</Button>
	</div>
</SidePanel>

<FullScreenOverlay open={searchOpen} title="Search" onclose={closeSearch}>
	{#snippet top()}
		<!-- Reddit-style plain gray box, ‹ inside it. ✕ here only empties the box, to type anew. -->
		<SearchField look="filled" value={query} onsearch={search} onback={closeSearch} />
	{/snippet}
	<p class="text-muted-foreground">Search suggestions and recent searches go here.</p>
</FullScreenOverlay>

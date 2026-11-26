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

	Filters (Farms, Stores, Restaurants, Distributors): wide, under Explore in the sidebar
	nav; narrow, on the search screen right under the search bar. Both are ExploreFilters,
	and the choice lives in the address (?show=…), like the search.

	Pins: each business whose main location is on the map and whose kinds are shown, loaded
	again whenever the map moves or the filters change (design/explore.md: the list follows
	the map). Close pins group into numbered circles.

	Placeholder until it's sketched: the summary line, the list and the search screen's
	body only show where things will go. Searching only puts the text in the address and
	shows it; nothing is searched yet.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { PUBLIC_MAPTILER_KEY } from '$app/env/public';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import { exploreBusinesses } from '#lib/api/shop/explore.remote.ts';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import {
		MapView,
		mapTilerHybridStyles,
		usgsHybridStyles,
		type MapViewArea,
		type MapViewPins
	} from '#lib/components/bits/map-view/index.ts';
	import { SearchField, SearchFieldTrigger } from '#lib/components/blocks/search-field/index.ts';
	import {
		ExploreFilters,
		readableQuery,
		shownBusinessKinds
	} from '#lib/components/bundles/explore-filters/index.ts';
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
	 * The map's look: satellite with roads and place names (Joe, 2026-11-22). MapTiler's
	 * (Davy Jones Logger's look, free while building) when the storefront has a key in .env
	 * (PUBLIC_MAPTILER_KEY); otherwise free USGS imagery, so the map works without one.
	 */
	const mapStyles = PUBLIC_MAPTILER_KEY
		? mapTilerHybridStyles(PUBLIC_MAPTILER_KEY)
		: usgsHybridStyles;

	/**
	 * What the map shows now (its edges and center), reported by the map once it has loaded
	 * and after every move. Undefined until then (and always on the server).
	 */
	let mapArea = $state.raw<MapViewArea>();

	/**
	 * The kinds of business shown (?show=…), as the API spells them, joined into one string
	 * ("farm,store"). A string, so a change elsewhere in the address (the search) doesn't
	 * look like a filter change and load the pins again.
	 */
	const shownKindsKey = $derived(shownBusinessKinds(page.url).join(','));

	/**
	 * The businesses on the map: main location in the map's area, kinds shown, closest to the
	 * map's center first. Raw state: replaced whole on each load, never changed in place.
	 */
	let businesses = $state.raw<Awaited<ReturnType<typeof exploreBusinesses>>>([]);

	/** One pin per business, at its main location, labeled with its name. */
	const businessPins: MapViewPins = $derived({
		type: 'FeatureCollection',
		features: businesses.map((business) => ({
			type: 'Feature',
			id: Number(business.location.id),
			geometry: {
				type: 'Point',
				coordinates: business.location.point.coordinates
			},
			properties: { label: business.seller.name }
		}))
	});

	/**
	 * Load the businesses again when the map moves or the filters change. Only the latest
	 * load counts: one that comes back after a newer one started is ignored.
	 */
	$effect(() => {
		const area = mapArea;
		void shownKindsKey; // load again when the shown kinds change
		if (!area) return;
		const kinds = untrack(() => shownBusinessKinds(page.url));
		/** True once a newer load has started (or the page has gone). */
		let outdated = false;
		exploreBusinesses({ bounds: area.bounds, center: area.center, kinds })
			.then((loaded) => {
				if (!outdated) businesses = loaded;
			})
			.catch((error) => console.error('Explore could not load businesses:', error));
		return () => {
			outdated = true;
		};
	});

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

	/** The address's query as it is now (without the "?"), e.g. "q=leeks&show=farms". */
	function currentQuery() {
		return readableQuery(new URLSearchParams(page.url.search));
	}

	/**
	 * The address's query with the search set to `text` ('' drops it), keeping everything
	 * else, e.g. the filters (?show=…).
	 */
	function queryWithSearch(text: string) {
		// A throwaway copy, only used to build the new query string: nothing reads it
		// reactively, so Svelte's reactive SvelteURLSearchParams isn't needed.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const params = new URLSearchParams(page.url.search);
		if (text) params.set('q', text);
		else params.delete('q');
		return readableQuery(params);
	}

	/**
	 * The address's query when the phone's search screen opened. A plain variable, not
	 * state: only read when the screen closes, to see whether the filters changed on it.
	 * Undefined until the screen has been opened from this page.
	 */
	let queryWhenSearchOpened: string | undefined;

	function openSearch() {
		const query = currentQuery();
		queryWhenSearchOpened = query;
		goto(query ? resolve(`?${query}`) : resolve(''), {
			shallow: true,
			state: { searchOpen: true }
		});
	}

	/**
	 * Close the phone's search screen (its ‹ back arrow, or Escape). Normally that's one step
	 * back in the history, to the map from before it. But if the filters changed while it
	 * was open, going back would undo them, so the screen's step is replaced by the address
	 * with the new filters instead. (The phone's own back button still goes one step back.)
	 */
	function closeSearch() {
		const query = currentQuery();
		if (queryWhenSearchOpened === undefined || query === queryWhenSearchOpened) {
			history.back();
			return;
		}
		goto(query ? resolve(`?${query}`) : resolve(''), { replace: true });
	}

	/** Run a search: put it in the address ('' clears it), keeping the filters. */
	function search(text: string) {
		// From the phone's search screen, the results take its place in the history (so back
		// returns to the map from before it), and focus resets so the keyboard goes away. On
		// a wide screen it's a new history step and the search box keeps the focus.
		const fromSearchScreen = searchOpen;
		const query = queryWithSearch(text);
		goto(query ? resolve(`?${query}`) : resolve(''), {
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
		<MapView
			center={mapStartCenter}
			zoom={mapStartZoom}
			styles={mapStyles}
			pins={businessPins}
			onviewchange={(area) => (mapArea = area)}
			class="size-full"
		/>
	{/snippet}

	<h1 class="sr-only">Explore</h1>
</SidePanel>

<FullScreenOverlay open={searchOpen} title="Search" onclose={closeSearch}>
	{#snippet top()}
		<!-- Reddit-style plain gray box, ‹ inside it. ✕ here only empties the box, to type anew. -->
		<SearchField look="filled" value={query} onsearch={search} onback={closeSearch} />
	{/snippet}
	<!-- The filters, right under the search bar (Joe, 2026-11-22); wide screens have them in the sidebar. -->
	<div class="flex flex-col gap-4">
		<ExploreFilters placement="search" />
		<p class="text-muted-foreground">Search suggestions and recent searches go here.</p>
	</div>
</FullScreenOverlay>

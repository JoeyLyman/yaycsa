<!--
	Explore: the home page ("/") and a business's page ("/@slug") share this layout, so the
	map stays put while sheets open and close over the list (design/explore.md).

	The list goes in the secondary panel (a bottom sheet on phones), the map in the page:
	- The list follows the map, like Airbnb: the businesses whose main location is on the map
	  (plus a margin around it) and whose kinds are shown (?show=), closest to the map's center
	  first. Like Apple Maps, small moves leave it alone; it loads again after a bigger move
	  (explore-results-area.ts). The pins come from the same load, each in its kind's color
	  with its kind's icon (a ring for each other kind). Close pins of one color group into a
	  numbered circle in that color.
	- With a mouse, pointing at a card lights up its pin and pointing at a pin lights up its
	  card.

	Opening a business (a card, a pin, a search suggestion) goes to /@slug and slides its
	sheet over the list (SidePanelLayer): over the panel on a wide screen, a new bottom sheet
	on a narrow one. On a wide screen with the panel closed, the sheet slides in alone and the
	list stays hidden under it; closing the last sheet closes the panel again (Joe,
	2026-12-18). Inside it, a buyer, a seller or a pickup spot opens its own sheet on top,
	and so does each of its offers (Joe, 2026-12-01: its card or its "order for …" button; the
	map moves to the places it can be picked up at, and picking one of its ways there centers
	the map on that place, Joe 2026-12-16), so sheets stack; ✕ or Back closes them one at a
	time. The stack lives in the history (page.state.exploreLayers), so Back works; a
	market's or an offer's sheet doesn't change the address yet.
	While a sheet is open, the map shows only its pins (the business bigger with a ring, its
	activity by kind, markets and pickup spots in stone gray), with its own pin in the middle,
	zoomed out to show the rest. A business's activity is its page's tab's (Joe, 2026-12-18:
	Offers its pickup places, Sales its buyers, Purchases its sellers), fitted again each time
	the tab changes. Its close pins group into numbered circles like the list's (Joe,
	2026-12-19), all but its own, which always shows. Closing it (its ✕, Back, or a click on
	its own pin) puts the map back, unless the person moved the map themselves while it was
	open.

	Search (?q=…, in the address so it can be shared, reloaded and undone with Back):
	- wide: a search box under the panel's title; while typing, suggestions take the list's
	  place;
	- narrow: a search bar floats at the top of the map; tapping it fades in a full-screen
	  search screen (‹ back inside on the left, the magnifying glass on the right), with the
	  filters and the suggestions.
	Suggestions: Businesses, Markets & pickup spots, Products, then Places (the address lookup).
	Picking a business or market opens its sheet; a product filters the list (?q=); a place
	moves the map there and clears the box. Enter picks the highlighted suggestion (the first,
	unless the arrow keys moved it); with none, it filters the list by the text.

	The map (satellite with roads) fills the whole screen behind everything (SidePanel's
	background). The page's heading is for screen readers only, so nothing covers the map.

	Filters (Farms, Stores, Restaurants, Distributors): wide, under Explore in the sidebar
	nav; narrow, on the search screen right under the search bar. Both are ExploreFilters,
	and the choice lives in the address (?show=…), like the search.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { PUBLIC_MAPTILER_KEY } from '$app/env/public';
	import { page } from '$app/state';
	import { tick, untrack } from 'svelte';
	import {
		exploreBusiness,
		exploreBusinesses,
		exploreLocation
	} from '#lib/api/shop/explore.remote.ts';
	import type {
		ExploreBusiness,
		ExploreBusinessDetail,
		ExploreLocationDetail,
		ExploreSuggestion
	} from '#lib/api/shop/explore-types.ts';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import {
		MapView,
		mapTilerHybridStyles,
		noPins,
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
	import {
		ExploreResults,
		listAreaFor,
		listAreaStillFits,
		summaryLine,
		type ListArea
	} from '#lib/components/bundles/explore-results/index.ts';
	import {
		ExploreSearchState,
		ExploreSearchSuggestions
	} from '#lib/components/bundles/explore-search/index.ts';
	import {
		businessPinKey,
		businessPins,
		BusinessSheetFilters,
		chosenOption,
		ExploreSheetsBusiness,
		ExploreSheetsOffer,
		ExploreSheetsPlace,
		explorePinIcons,
		explorePinTones,
		findOffer,
		listPins,
		locationPinKey,
		offerPins,
		offerSheetId,
		optionKey,
		placePins,
		readOfferSheetId
	} from '#lib/components/bundles/explore-sheets/index.ts';
	import { Spinner } from '#lib/components/bits/spinner/index.ts';
	import { IsMobile } from '#lib/components/hooks/is-mobile.svelte.ts';
	import { usePanel } from '#lib/components/layouts/app-shell/index.ts';
	import { FullScreenOverlay } from '#lib/components/layouts/full-screen-overlay/index.ts';
	import { SidePanel, SidePanelLayer } from '#lib/components/layouts/side-panel/index.ts';

	let { children } = $props();

	/** One sheet in the stack over the list (see App.PageState.exploreLayers). */
	type Layer = NonNullable<App.PageState['exploreLayers']>[number];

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

	/** The map component, to move its camera (fit a business's pins, put the view back). */
	let mapView = $state<ReturnType<typeof MapView>>();

	/**
	 * What the map shows now (its edges and center), reported by the map once it has loaded
	 * and after every move. Undefined until then (and always on the server).
	 */
	let mapArea = $state.raw<MapViewArea>();

	/** The shell's panel state: a sheet opening on a wide screen opens the panel too. */
	const panelState = usePanel();

	/**
	 * True below the md breakpoint: search has its own full-screen screen, and an open sheet
	 * covers the bottom half of the map (fits leave room for it).
	 */
	const isMobile = new IsMobile();

	// ── The list ────────────────────────────────────────────────────────────────────────

	/**
	 * The kinds of business shown (?show=…), as the API spells them, joined into one string
	 * ("farm,store"). A string, so a change elsewhere in the address doesn't look like a
	 * filter change and load the list again.
	 */
	const shownKindsKey = $derived(shownBusinessKinds(page.url).join(','));

	/**
	 * The businesses on the map: main location in the map's area, kinds shown, matching the
	 * search, closest to the map's center first. Raw state: replaced whole on each load.
	 */
	let businesses = $state.raw<ExploreBusiness[]>([]);

	/** True once the first load is back, so the list's "nothing here" doesn't flash first. */
	let businessesLoaded = $state(false);

	/**
	 * True while a load has taken longer than SLOW_LOAD_MS: the list shows a spinner and
	 * dims, so a slow update isn't mistaken for the final list. Quick loads never set it.
	 */
	let businessesSlow = $state(false);

	/** How long (ms) a load may take before it counts as slow. */
	const SLOW_LOAD_MS = 400;

	/**
	 * What the list was last loaded for: the area (the view then, plus a margin), the search
	 * and the shown kinds. A plain variable: only the effect below reads and writes it.
	 * Undefined until the first load (and after a load fails, so the next move tries again).
	 */
	let listLoadedFor: { area: ListArea; search: string; kindsKey: string } | undefined;

	/** Counts loads, so an answer can tell whether a newer load has started since. */
	let latestLoad = 0;

	/**
	 * Load the businesses again when the search or the filters change, or when the map has
	 * moved enough (listAreaStillFits): small moves leave the list and its order alone (Joe,
	 * 2026-11-27). Only the latest load counts: one that comes back after a newer one started
	 * is ignored.
	 */
	$effect(() => {
		const view = mapArea;
		const search = query;
		const kindsKey = shownKindsKey;
		if (!view) return;
		const last = listLoadedFor;
		if (
			last &&
			last.search === search &&
			last.kindsKey === kindsKey &&
			listAreaStillFits(last.area, view.bounds)
		) {
			return;
		}
		const area = listAreaFor(view.bounds);
		listLoadedFor = { area, search, kindsKey };
		const kinds = untrack(() => shownBusinessKinds(page.url));
		const load = ++latestLoad;
		const slowTimer = setTimeout(() => {
			if (load === latestLoad) businessesSlow = true;
		}, SLOW_LOAD_MS);
		exploreBusinesses({ bounds: area.bounds, center: view.center, kinds, q: search })
			.then((loaded) => {
				if (load !== latestLoad) return;
				businesses = loaded;
				businessesLoaded = true;
			})
			.catch((error) => {
				console.error('Explore could not load businesses:', error);
				if (load === latestLoad) listLoadedFor = undefined;
			})
			.finally(() => {
				clearTimeout(slowTimer);
				if (load === latestLoad) businessesSlow = false;
			});
	});

	/** The phone's summary line: "12 farms · 20 restaurants · 6 stores". */
	const summaryText = $derived(
		businessesLoaded ? summaryLine(businesses, shownBusinessKinds(page.url)) : 'Explore'
	);

	/**
	 * The pin pointed at: the card or sheet row the mouse is over, or the pin itself (e.g.
	 * "business:coquine"). That pin draws bigger and its card or row lights up. null for none.
	 */
	let highlightedKey = $state<string | null>(null);

	/** The business whose card lights up (its pin is pointed at), or null. */
	const highlightedSlug = $derived(
		highlightedKey?.startsWith('business:') ? highlightedKey.slice('business:'.length) : null
	);

	// ── Sheets over the list ────────────────────────────────────────────────────────────

	/**
	 * The sheets open over the list, bottom first. From the history entry (page.state) when
	 * there is one; otherwise, on /@slug opened straight from a link or reload, just that
	 * business's sheet.
	 */
	const layers: Layer[] = $derived.by(() => {
		const fromHistory = page.state.exploreLayers;
		if (fromHistory) return fromHistory;
		const slug = (page.params as { slug?: string }).slug;
		return slug ? [{ kind: 'business', id: slug }] : [];
	});

	/** The sheet on top, or undefined when only the list shows. */
	const topLayer = $derived(layers.at(-1));

	/** Loaded businesses' sheets by slug (null: no such business). Raw: replaced on each load. */
	let businessDetails = $state.raw<Record<string, ExploreBusinessDetail | null>>({});

	/** Loaded places' sheets by key (null: no such place). */
	let placeDetails = $state.raw<Record<string, ExploreLocationDetail | null>>({});

	/**
	 * Sheets being loaded now ("business:slug"), so each is only asked for once. Bookkeeping
	 * for the effect below, never shown, so it's a plain Set, not reactive.
	 */
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const loadingDetails = new Set<string>();

	/**
	 * What a sheet's data is loaded from: a business (for its own sheet, or one of its offers',
	 * which comes with the business) or a place.
	 */
	function sourceOf(layer: Layer): { kind: 'business' | 'location'; id: string } {
		return layer.kind === 'offer'
			? { kind: 'business', id: readOfferSheetId(layer.id).slug }
			: { kind: layer.kind, id: layer.id };
	}

	/** Load each open sheet's data that isn't loaded yet. */
	$effect(() => {
		for (const layer of layers) {
			const source = sourceOf(layer);
			const id = `${source.kind}:${source.id}`;
			const known =
				source.kind === 'business'
					? untrack(() => source.id in businessDetails)
					: untrack(() => source.id in placeDetails);
			if (known || loadingDetails.has(id)) continue;
			loadingDetails.add(id);
			if (source.kind === 'business') {
				exploreBusiness(source.id)
					.then((detail) => (businessDetails = { ...businessDetails, [source.id]: detail }))
					.catch((error) => console.error('Explore could not load a business:', error))
					.finally(() => loadingDetails.delete(id));
			} else {
				exploreLocation(source.id)
					.then((detail) => (placeDetails = { ...placeDetails, [source.id]: detail }))
					.catch((error) => console.error('Explore could not load a place:', error))
					.finally(() => loadingDetails.delete(id));
			}
		}
	});

	/**
	 * An offer sheet's business (undefined while it loads, null if there's no such business)
	 * and the offer in it (undefined until then, or if the business has no such offer).
	 */
	function offerOf(layer: Layer) {
		const { slug, key } = readOfferSheetId(layer.id);
		const detail = businessDetails[slug];
		return { detail, offer: detail ? findOffer(detail, key) : undefined };
	}

	/**
	 * The way picked on each offer's sheet (Joe, 2026-12-16: an offer can be had several ways,
	 * and the buyer picks one), by the sheet's id: the way's key (optionKey). Kept while the
	 * page is open, like the checkboxes, so reopening an offer keeps its pick. An offer that
	 * isn't here has nothing picked yet (or just one way, which counts as picked).
	 */
	let offerPicks = $state<Record<string, string>>({});

	/**
	 * The way picked on an offer's sheet: the person's pick, or the offer's only way. null
	 * while it has several and none is picked, or while the offer is loading.
	 */
	function pickedOptionOf(layer: Layer) {
		const { offer } = offerOf(layer);
		return offer ? chosenOption(offer, offerPicks[layer.id]) : null;
	}

	/**
	 * A way was picked on an offer's sheet (its row, or its pin on the map): remember it, and
	 * for a pickup or an on-site place, center the part of the map you can see on the place,
	 * keeping the zoom. Its pin grows with a ring (offerPins). A delivery leaves the map alone.
	 */
	function pickOption(layer: Layer, key: string) {
		offerPicks = { ...offerPicks, [layer.id]: key };
		const picked = pickedOptionOf(layer);
		if (picked?.kind === 'pickup') {
			mapView?.centerOn(picked.place.point, { coverBottom: sheetCover() });
		}
	}

	/**
	 * Each business page's checkboxes (Joe, 2026-12-01/14), by slug, made the first time
	 * they're asked for: its sheet ticks them, and its pins (and its offers' pins) follow them.
	 * Kept while the page is open, so reopening a business keeps what was ticked. A plain Map:
	 * the filters inside are reactive, and the map itself only ever gains entries.
	 */
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const businessFilters = new Map<string, BusinessSheetFilters>();

	/** A business page's checkboxes, made (all ticked) the first time they're asked for. */
	function filtersFor(slug: string): BusinessSheetFilters {
		let filters = businessFilters.get(slug);
		if (!filters) {
			filters = new BusinessSheetFilters();
			businessFilters.set(slug, filters);
		}
		return filters;
	}

	/** What a sheet is called: the business's, place's or offer's name, once it has loaded. */
	function titleOf(layer: Layer) {
		if (layer.kind === 'business') return businessDetails[layer.id]?.name ?? '';
		if (layer.kind === 'location') return placeDetails[layer.id]?.name ?? '';
		return offerOf(layer).offer?.name ?? '';
	}

	/**
	 * The top sheet's pins (the business or place, and its activity) and the points to fit,
	 * or null while it loads or when only the list shows. A business's pins follow its page's
	 * tab (Joe, 2026-12-18) and checkboxes (Joe, 2026-12-14). Switching tabs fits the map to
	 * the new tab's pins; ticking boxes changes the pins but doesn't move the map.
	 */
	const sheetPins = $derived.by(() => {
		if (!topLayer) return null;
		if (topLayer.kind === 'business') {
			const detail = businessDetails[topLayer.id];
			return detail ? businessPins(detail, filtersFor(topLayer.id)) : null;
		}
		if (topLayer.kind === 'offer') {
			const { detail, offer } = offerOf(topLayer);
			if (!detail || !offer) return null;
			const picked = pickedOptionOf(topLayer);
			return offerPins(detail, offer, filtersFor(detail.slug), picked ? optionKey(picked) : null);
		}
		const detail = placeDetails[topLayer.id];
		return detail ? placePins(detail) : null;
	});

	/**
	 * The map's pins: the top sheet's, or every business on the map when only the list shows.
	 * Each in its kind's color with its kind's icon (explore-sheets-pins.ts).
	 */
	const pins: MapViewPins = $derived(topLayer ? (sheetPins?.pins ?? noPins) : listPins(businesses));

	/**
	 * The stack as it was the last time it changed, to tell a sheet closing from one
	 * opening. A plain variable: only the effect below reads and writes it.
	 */
	let previousLayers: Layer[] = [];

	/**
	 * Which sheet the map was last fitted to (its fitKey, e.g. "2:business:coquine:sales"), so
	 * each opening (and each tab of a business) fits once, and Back to a sheet puts the map
	 * back instead of fitting again.
	 */
	let fittedFor = '';

	/**
	 * What the map is fitted to for a sheet at this depth in the stack: its depth and id, and
	 * for a business, once loaded, the tab showing on its page ("2:business:coquine:sales"),
	 * so switching tabs fits the map to that tab's pins (Joe, 2026-12-18).
	 */
	function fitKey(layer: Layer, depth: number) {
		const detail = layer.kind === 'business' ? businessDetails[layer.id] : null;
		const tab = detail ? `:${filtersFor(layer.id).shownTab(detail)}` : '';
		return `${depth}:${layer.kind}:${layer.id}${tab}`;
	}

	/**
	 * A place picked from the search, waiting to be flown to once the list is back (picking
	 * it closes any open sheets first, which would otherwise put the map back instead).
	 */
	let pendingPlace: Extract<ExploreSuggestion, { kind: 'place' }> | null = null;

	/** How much of a narrow screen an open sheet covers (its middle height), in px. */
	function sheetCover() {
		return isMobile.current ? window.innerHeight * 0.5 : 0;
	}

	/**
	 * A sheet's title was clicked: center the part of the map you can see on its business or
	 * place (for an offer, the place of the way picked on its sheet, or else its business),
	 * keeping the zoom (Joe, 2026-11-28). Nothing while it's loading or has no place.
	 */
	function centerOnLayer(layer: Layer) {
		let point: [number, number] | null | undefined;
		if (layer.kind === 'business') point = businessDetails[layer.id]?.point;
		else if (layer.kind === 'location') point = placeDetails[layer.id]?.point;
		else {
			const picked = pickedOptionOf(layer);
			point = picked?.kind === 'pickup' ? picked.place.point : offerOf(layer).detail?.point;
		}
		if (point) mapView?.centerOn(point, { coverBottom: sheetCover() });
	}

	/** Move the map to a place picked from the search: a town's area, or an address close up. */
	function flyToPlace(place: Extract<ExploreSuggestion, { kind: 'place' }>) {
		if (place.bounds) mapView?.fitBounds(place.bounds, { maxZoom: 13 });
		else mapView?.fitPoints([place.point], { maxZoom: 15 });
	}

	/**
	 * How many of the open sheets (the lowest that many) the person has moved the map under
	 * themselves: closing one of those leaves the map where they put it, instead of putting it
	 * back (Joe, 2026-11-27). A sheet opened after the move fits the map again, so closing it
	 * still goes back to their view. A plain variable: only read when sheets close.
	 */
	let userMovedUnder = 0;

	/** The map reports a move: the list follows it, and a move the person made is noted. */
	function mapMoved(area: MapViewArea) {
		mapArea = area;
		if (area.byUser) userMovedUnder = layers.length;
	}

	/**
	 * When a sheet opens (a card, a pin, a suggestion, or Forward), open the wide panel for
	 * it: if the panel was shut, for the sheets only, the list staying hidden (Joe,
	 * 2026-12-18). Only once the sheet is in the stack, so the sheets under it, hidden while
	 * the panel was shut, never show before it slides over them.
	 * When sheets close, put the map back where it was before the lowest one opened, unless
	 * the person moved the map while it was open. When the last one closes, a panel that only
	 * opened for the sheets closes again.
	 */
	$effect(() => {
		const current = layers;
		const before = previousLayers;
		previousLayers = current;
		if (current.length > before.length) untrack(() => panelState.showLayer());
		if (current.length >= before.length) return;
		const closed = before[current.length];
		const nowOnTop = current.at(-1);
		// The lowest sheet closed is one deeper than what's left open.
		const movedByUser = userMovedUnder > current.length;
		userMovedUnder = Math.min(userMovedUnder, current.length);
		// Back to a sheet that was already fitted: keep the view it had, don't fit again.
		fittedFor = nowOnTop ? untrack(() => fitKey(nowOnTop, current.length)) : '';
		untrack(() => {
			if (current.length === 0) panelState.layersClosed();
			if (pendingPlace) {
				flyToPlace(pendingPlace);
				pendingPlace = null;
			} else if (closed?.viewBefore && !movedByUser) {
				mapView?.moveTo(closed.viewBefore);
			}
		});
	});

	/**
	 * When a sheet opens (and its pins are known), or a business's page switches tabs (Joe,
	 * 2026-12-18), fit its pins into the part of the map you see, with the sheet's own pin
	 * (the business or place, the bigger one) in the middle, zoomed out as far as its
	 * farthest pin needs (Joe, 2026-12-01). After a tick: the map measures what covers it, and
	 * a panel opening for this sheet (the effect above) only covers it once that's drawn.
	 */
	$effect(() => {
		if (!topLayer || !sheetPins || !mapArea) return;
		const id = fitKey(topLayer, layers.length);
		if (id === fittedFor) return;
		fittedFor = id;
		const points = sheetPins.points;
		const own = sheetPins.pins.features.find((pin) => pin.properties.emphasis);
		const middle = own?.geometry.coordinates as [number, number] | undefined;
		const options = { coverBottom: sheetCover(), maxZoom: 13 };
		// Run outside the effect (a promise callback), so what the fit reads isn't tracked.
		void tick().then(() =>
			middle ? mapView?.fitAround(middle, points, options) : mapView?.fitPoints(points, options)
		);
	});

	// ── Addresses ───────────────────────────────────────────────────────────────────────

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

	/** The list's address ("/"), with a query ('' for none). */
	function listHref(query: string) {
		return query ? resolve(`?${query}`) : resolve('');
	}

	/** A business's page (/@slug), keeping the search and filters. */
	function businessHref(slug: string) {
		const query = currentQuery();
		return `${resolve('/(app)/(explore)/@[slug]', { slug })}${query ? `?${query}` : ''}`;
	}

	/** The page showing now (list or business), with its query: where shallow steps stay. */
	function hereHref() {
		return `${page.url.pathname}${page.url.search}`;
	}

	// ── Opening and closing sheets ──────────────────────────────────────────────────────

	/** Open a business's sheet on top of what's open (/@slug, a new history step). */
	function openBusiness(slug: string) {
		const next: Layer[] = [
			...layers,
			{ kind: 'business', id: slug, viewBefore: mapView?.currentCamera() }
		];
		// The panel opens for it once it's in the stack (the effect watching `layers`).
		// businessHref() is resolve()d (plus the query); the lint rule only sees resolve() inline.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(businessHref(slug), {
			state: { exploreLayers: next },
			// Keep the stack across a reload, so ✕ still closes one sheet at a time.
			persistState: true
		});
	}

	/**
	 * Open a market's or pickup spot's sheet on top of what's open. Places don't have an
	 * address of their own yet, so it's a step in the history on the same address.
	 */
	function openPlace(key: string) {
		const next: Layer[] = [
			...layers,
			{ kind: 'location', id: key, viewBefore: mapView?.currentCamera() }
		];
		// The page showing now, with its own query: not a new page, so resolve() doesn't apply.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(hereHref(), { shallow: true, state: { exploreLayers: next } });
	}

	/**
	 * Open one of a business's offers on top (Joe, 2026-12-01: its card, or its "order for …"
	 * button). Like a place, a step in the history on the same address. The map moves to fit
	 * the places it can be picked up or bought on-site at (offerPins); for an offer that's only
	 * delivered it stays put.
	 */
	function openOffer(slug: string, key: string) {
		const next: Layer[] = [
			...layers,
			{ kind: 'offer', id: offerSheetId(slug, key), viewBefore: mapView?.currentCamera() }
		];
		// The page showing now, with its own query: not a new page, so resolve() doesn't apply.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(hereHref(), { shallow: true, state: { exploreLayers: next } });
	}

	/**
	 * Close the top sheet (its ✕): one step back in the history. A business page opened
	 * straight from a link has no step to go back to, so it goes to the list instead.
	 */
	function closeLayer() {
		if (page.state.exploreLayers) history.back();
		// listHref() is resolve()d; the lint rule only sees resolve() inline.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		else goto(listHref(currentQuery()));
	}

	/**
	 * A pin was clicked:
	 * - on an offer's sheet, one of the places it can be picked up or bought on-site at picks
	 *   that way, like its row (Joe, 2026-12-16);
	 * - the open sheet's own pin (the bigger one with a ring) closes that sheet, like its ✕
	 *   (Joe, 2026-12-01);
	 * - any other opens its business or place on top.
	 */
	function pinClicked(key: string) {
		if (topLayer?.kind === 'offer') {
			const way = offerOf(topLayer).offer?.options.find(
				(option) => option.kind === 'pickup' && locationPinKey(option.place.key) === key
			);
			if (way) {
				pickOption(topLayer, optionKey(way));
				return;
			}
		}
		const clicked = pins.features.find((pin) => pin.properties.key === key);
		if (topLayer && clicked?.properties.emphasis) {
			closeLayer();
			return;
		}
		if (key.startsWith('business:')) openBusiness(key.slice('business:'.length));
		else if (key.startsWith('location:')) openPlace(key.slice('location:'.length));
	}

	// ── Search ──────────────────────────────────────────────────────────────────────────

	/**
	 * What's typed in the search box (both the wide box and the phone's search screen).
	 * Starts as the current search and resets to it whenever the search changes (e.g. Back).
	 */
	let typed = $derived(query);

	/** The suggestions for what's typed, ranked from the map's center. */
	const suggestions = new ExploreSearchState(() => mapArea?.center ?? mapStartCenter);

	/** The wide search box, to take the focus away once a suggestion is picked. */
	let wideInput = $state<HTMLInputElement | null>(null);

	/** True while the wide search box has the focus (its suggestions only show then). */
	let wideFocused = $state(false);

	/**
	 * True when what's typed is new (2+ letters, not the search already in effect), so
	 * suggestions replace the list (wide) or the hint (search screen).
	 */
	const typingSomethingNew = $derived(typed.trim().length >= 2 && typed.trim() !== query);

	/** Wide: suggestions show in place of the list while the box has the focus. */
	const showWideSuggestions = $derived(typingSomethingNew && wideFocused && !isMobile.current);

	/**
	 * True while the phone's search screen is open. It's a step in the browser history
	 * (shallow routing: same URL, plus page state), so the phone's back button closes it.
	 */
	const searchOpen = $derived(page.state.searchOpen === true && isMobile.current);

	function typedChanged(text: string) {
		typed = text;
		suggestions.update(text);
	}

	/** Arrow keys move the highlight through the suggestions; Escape puts the search back. */
	function searchKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			if (!typingSomethingNew) return;
			event.preventDefault();
			suggestions.move(event.key === 'ArrowDown' ? 1 : -1);
		} else if (event.key === 'Escape' && typingSomethingNew) {
			event.preventDefault();
			typed = query;
			suggestions.clear();
		}
	}

	/** The search box's combobox attributes, for the list with this id. */
	function comboboxProps(listId: string, expanded: boolean) {
		return {
			role: 'combobox',
			'aria-autocomplete': 'list',
			'aria-expanded': expanded,
			'aria-controls': listId,
			'aria-activedescendant': expanded ? `${listId}-${suggestions.active}` : undefined,
			onkeydown: searchKeydown
		} as const;
	}

	/**
	 * The address's query when the phone's search screen opened. A plain variable, not
	 * state: only read when the screen closes, to see whether the filters changed on it.
	 * Undefined until the screen has been opened from this page.
	 */
	let queryWhenSearchOpened: string | undefined;

	function openSearch() {
		queryWhenSearchOpened = currentQuery();
		// The page showing now: the search screen is a step on the same address.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(hereHref(), {
			shallow: true,
			state: { searchOpen: true, exploreLayers: page.state.exploreLayers }
		});
	}

	/**
	 * Close the phone's search screen (its ‹ back arrow, or Escape). Normally that's one step
	 * back in the history, to the map from before it. But if the filters changed while it
	 * was open, going back would undo them, so the screen's step is replaced by the address
	 * with the new filters instead. (The phone's own back button still goes one step back.)
	 */
	function closeSearch() {
		if (queryWhenSearchOpened === undefined || currentQuery() === queryWhenSearchOpened) {
			history.back();
			return;
		}
		// The page showing now, with its new filters.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(hereHref(), { replace: true, state: { exploreLayers: page.state.exploreLayers } });
	}

	/**
	 * Leave the phone's search screen (one step back: it's a step in the history), then run
	 * `next`, e.g. open what was picked as a new step. So Back from the result returns to the
	 * map from before the search, not to the search screen.
	 *
	 * Why not replace the screen's step with the result: the screen's step shares the page's
	 * navigation number (it's a shallow step), and replacing it keeps that number. Back from a
	 * business page put there would land on the list with the same number, which SvelteKit
	 * takes for a same-page step: the address would change but the page wouldn't.
	 */
	function leaveSearchScreen(next: () => void) {
		if (!searchOpen) {
			next();
			return;
		}
		if (queryWhenSearchOpened !== undefined && currentQuery() !== queryWhenSearchOpened) {
			// The filters changed on the screen: going back would undo them. Instead the
			// screen's step becomes this same page with the new filters (as closeSearch does;
			// safe, since it's the same page), then `next` runs.
			// The page showing now, with its new filters.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			goto(hereHref(), { replace: true, state: { exploreLayers: page.state.exploreLayers } })
				.then(() => tick())
				.then(next);
			return;
		}
		// SvelteKit handles the step back first (its listener runs on the same event).
		addEventListener('popstate', () => setTimeout(() => void tick().then(next)), { once: true });
		history.back();
	}

	/** Filter the list by text: put it in the address ('' clears it), keeping the filters. */
	function search(text: string) {
		// On a wide screen the search box keeps the focus (reset: false). From the phone's
		// search screen, focus resets, so the keyboard goes away.
		const fromSearchScreen = searchOpen;
		suggestions.clear();
		leaveSearchScreen(() =>
			// listHref() is resolve()d; the lint rule only sees resolve() inline.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			goto(listHref(queryWithSearch(text)), { reset: fromSearchScreen })
		);
	}

	/** Enter in a search box: pick the highlighted suggestion, or filter the list by the text. */
	async function submitSearch(text: string) {
		if (text.trim().length >= 2 && text.trim() !== query) {
			const suggestion = await suggestions.pick(text);
			if (suggestion) {
				pickSuggestion(suggestion);
				return;
			}
		}
		if (text !== query) search(text);
	}

	/** A suggestion was picked (clicked, tapped, or Enter). */
	function pickSuggestion(suggestion: ExploreSuggestion) {
		suggestions.clear();
		typed = query;
		// A sheet opening covers the wide search box, so it gives up the focus. A product or a
		// place leaves it in the box, like a typed search.
		if (suggestion.kind === 'business' || suggestion.kind === 'location') wideInput?.blur();
		leaveSearchScreen(() => {
			if (suggestion.kind === 'business') openBusiness(suggestion.slug);
			else if (suggestion.kind === 'location') openPlace(suggestion.key);
			else if (suggestion.kind === 'product') search(suggestion.label);
			else void goToPlace(suggestion);
		});
	}

	/**
	 * A place from the address lookup: back to the list (closing any sheets, and dropping the
	 * text search: the box clears), then move the map there.
	 */
	async function goToPlace(place: Extract<ExploreSuggestion, { kind: 'place' }>) {
		typed = '';
		if (layers.length === 0 && !query) {
			flyToPlace(place);
			return;
		}
		// Closing sheets would put the map back where it was; this makes it fly here instead.
		pendingPlace = place;
		// listHref() is resolve()d; the lint rule only sees resolve() inline.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(listHref(queryWithSearch('')), { state: {} });
		await tick();
		if (pendingPlace) {
			flyToPlace(pendingPlace);
			pendingPlace = null;
		}
	}
</script>

<!-- The summary line ("12 farms · 4 restaurants"), with a spinner while a load is slow. -->
{#snippet summaryLineWithSpinner()}
	{#if businessesSlow}<Spinner class="size-3.5" />{/if}
	{summaryText}
{/snippet}

<!-- The sheets stacked over the list, bottom first (SidePanel's `layers`). -->
{#snippet sheets()}
	{#each layers as layer, index (`${index}:${layer.kind}:${layer.id}`)}
		<!-- The title is a business's or place's name: it keeps its capitals. -->
		<!-- A business with a photo opens on its cover, like Apple Maps (Joe, 2026-12-16). -->
		<SidePanelLayer
			title={titleOf(layer)}
			titleClass="normal-case"
			cover={layer.kind === 'business' && (businessDetails[layer.id]?.photos.length ?? 0) > 0}
			covered={index < layers.length - 1}
			onclose={closeLayer}
			ontitleclick={() => centerOnLayer(layer)}
		>
			{#if layer.kind === 'business'}
				<ExploreSheetsBusiness
					detail={businessDetails[layer.id]}
					filters={filtersFor(layer.id)}
					{highlightedKey}
					hrefFor={businessHref}
					onopenbusiness={(slug) => openBusiness(slug)}
					onopenoffer={(key) => openOffer(layer.id, key)}
					onhover={(key) => (highlightedKey = key)}
				/>
			{:else if layer.kind === 'offer'}
				<ExploreSheetsOffer
					detail={offerOf(layer).detail}
					offerKey={readOfferSheetId(layer.id).key}
					pickedKey={offerPicks[layer.id] ?? null}
					{highlightedKey}
					onpick={(key) => pickOption(layer, key)}
					onopenplace={(key) => openPlace(key)}
					onhover={(key) => (highlightedKey = key)}
				/>
			{:else}
				<ExploreSheetsPlace
					detail={placeDetails[layer.id]}
					{highlightedKey}
					hrefFor={businessHref}
					onopenbusiness={(slug) => openBusiness(slug)}
					onhover={(key) => (highlightedKey = key)}
				/>
			{/if}
		</SidePanelLayer>
	{/each}
{/snippet}

<SidePanel title="Explore" covered={layers.length > 0} layers={sheets}>
	{#snippet panelTop()}
		<!-- ✕ here drops the search, like the phone's bar. Tinted like the cards (Joe, 2026-11-26). -->
		<SearchField
			look="tinted"
			value={typed}
			bind:input={wideInput}
			oninput={typedChanged}
			onsearch={submitSearch}
			onclear={() => search('')}
			inputProps={{
				...comboboxProps('explore-suggestions-wide', showWideSuggestions),
				onfocus: () => (wideFocused = true),
				onblur: () => (wideFocused = false)
			}}
		/>
		<!-- How many of each kind are in the list, like the phone's sheet says (Joe, 2026-11-26). -->
		{#if !showWideSuggestions && businessesLoaded}
			<p
				data-slot="explore-summary"
				class="flex items-center gap-2 px-1 pt-2 text-sm text-muted-foreground"
			>
				{@render summaryLineWithSpinner()}
			</p>
		{/if}
	{/snippet}

	{#snippet topBar()}
		<!-- See-through over the map, as dark as the wide search box (Joe, 2026-11-27). -->
		<SearchFieldTrigger
			look="tinted"
			value={query}
			onopen={openSearch}
			onclear={() => search('')}
		/>
	{/snippet}

	{#snippet summary()}
		<span class="inline-flex items-center gap-2">{@render summaryLineWithSpinner()}</span>
	{/snippet}

	{#snippet panel()}
		{#if showWideSuggestions}
			<ExploreSearchSuggestions
				search={suggestions}
				listId="explore-suggestions-wide"
				onpick={pickSuggestion}
			/>
		{:else}
			<ExploreResults
				{businesses}
				loaded={businessesLoaded}
				slow={businessesSlow}
				search={query}
				hrefFor={businessHref}
				{highlightedSlug}
				onopen={(slug) => openBusiness(slug)}
				onhover={(slug) => (highlightedKey = slug ? businessPinKey(slug) : null)}
			/>
			<div class="pt-4">
				<Button href={resolve('old')} variant="link" class="px-0 text-muted-foreground">
					See the previous design
				</Button>
			</div>
		{/if}
	{/snippet}

	{#snippet background()}
		<MapView
			bind:this={mapView}
			center={mapStartCenter}
			zoom={mapStartZoom}
			styles={mapStyles}
			{pins}
			pinTones={explorePinTones}
			pinIcons={explorePinIcons}
			highlightedPin={highlightedKey}
			onviewchange={mapMoved}
			onpinclick={pinClicked}
			onpinhover={(key) => (highlightedKey = key)}
			class="size-full"
		/>
	{/snippet}

	<h1 class="sr-only">Explore</h1>
	{@render children()}
</SidePanel>

<FullScreenOverlay open={searchOpen} title="Search" onclose={closeSearch}>
	{#snippet top()}
		<!-- Reddit-style plain gray box, ‹ inside it. ✕ here only empties the box, to type anew. -->
		<SearchField
			look="filled"
			value={typed}
			oninput={typedChanged}
			onsearch={submitSearch}
			onback={closeSearch}
			inputProps={comboboxProps('explore-suggestions-screen', searchOpen && typingSomethingNew)}
		/>
	{/snippet}
	<!-- The filters, right under the search bar (Joe, 2026-11-22); wide screens have them in the sidebar. -->
	<!-- page-tint: the screen is solid, so in dark mode the cards are lighter than it, not darker. -->
	<div class="flex flex-col gap-4 page-tint">
		<ExploreFilters placement="search" />
		{#if typingSomethingNew}
			<ExploreSearchSuggestions
				search={suggestions}
				listId="explore-suggestions-screen"
				onpick={pickSuggestion}
			/>
		{:else}
			<p class="text-muted-foreground">Search businesses, farmers markets, products, or a town.</p>
		{/if}
	</div>
</FullScreenOverlay>

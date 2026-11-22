<!--
	MapView: a MapLibre map that fills its box. Give the box a size (e.g. class="size-full"
	inside a sized parent).

	Browser only: the map library loads after the page shows, so the server renders an
	empty box first. Its look follows the app's light/dark mode.

	Floating UI that covers part of the map (a search bar, a bottom sheet) is declared by
	the layout around it with two CSS variables, and the map keeps its own controls (like
	the © OpenStreetMap credit, which must stay visible) clear of them:
	- --background-inset-top: how much of the map's top is covered
	- --background-inset-bottom: how much of its bottom is covered

	Coordinates use GeoJSON order everywhere: [longitude, latitude].
-->
<script lang="ts">
	import 'maplibre-gl/dist/maplibre-gl.css';
	import type { Map as MapLibreMap } from 'maplibre-gl';
	import { mode } from 'mode-watcher';
	import { untrack } from 'svelte';
	import { openFreeMapStyles, type MapViewStyles } from './map-view-styles.ts';

	let {
		center,
		zoom,
		styles = openFreeMapStyles,
		class: className
	}: {
		/** Where the map starts: [longitude, latitude] (GeoJSON order). */
		center: [number, number];
		/** How far in the map starts: 0 shows the whole world, about 9 a few counties. */
		zoom: number;
		/** Style URLs for light and dark mode. Defaults to OpenFreeMap's. */
		styles?: MapViewStyles;
		class?: string;
	} = $props();

	/**
	 * The live map, once the library has loaded in the browser. Undefined on the server,
	 * while the library loads, and if the map couldn't start. Raw state: MapLibre's object
	 * must not be wrapped in a proxy.
	 */
	let map = $state.raw<MapLibreMap>();

	/**
	 * True when the map couldn't start, e.g. because the browser has no WebGL. A short note
	 * shows instead of a blank box.
	 */
	let failed = $state(false);

	/**
	 * The style URL for the current color mode. `mode.current` is undefined on the server and
	 * until ModeWatcher has run; that counts as light.
	 */
	const styleUrl = $derived(mode.current === 'dark' ? styles.dark : styles.light);

	/**
	 * The style URL the map is showing now. A plain variable, not state: it only stops the
	 * effect below from reloading the style the map was just created with.
	 */
	let shownStyleUrl: string | undefined;

	/**
	 * Attachment: start the map once its box is in the page, and remove it when the box
	 * goes away. The starting view and style are read untracked, so changing them later
	 * doesn't rebuild the map (the effect below switches styles in place).
	 */
	function startMap(container: HTMLDivElement) {
		const start = untrack(() => ({ center, zoom, style: styleUrl }));
		/** True once the box is gone, so a map that finishes loading late isn't started. */
		let removed = false;
		let instance: MapLibreMap | undefined;

		(async () => {
			try {
				// Load the library only in the browser. Vite bundles MapLibre's worker into its
				// own file, so tell MapLibre where it is (it can't find it inside Vite's bundles).
				const [{ Map, setWorkerUrl }, { default: workerUrl }] = await Promise.all([
					import('maplibre-gl'),
					import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url')
				]);
				if (removed) return;
				setWorkerUrl(workerUrl);
				instance = new Map({
					container,
					style: start.style,
					center: start.center,
					zoom: start.zoom
				});
				shownStyleUrl = start.style;
				map = instance;
			} catch (error) {
				console.error('The map could not start:', error);
				failed = true;
			}
		})();

		return () => {
			removed = true;
			instance?.remove();
			map = undefined;
		};
	}

	/** Switch the map's style when the color mode changes. */
	$effect(() => {
		if (!map || styleUrl === shownStyleUrl) return;
		shownStyleUrl = styleUrl;
		map.setStyle(styleUrl);
	});
</script>

<div data-slot="map-view" class={['map-view relative bg-muted', className]}>
	<!-- size-full, not absolute: MapLibre's CSS makes this element position: relative. -->
	<div class="size-full" {@attach startMap}></div>
	{#if failed}
		<p class="absolute inset-x-4 top-1/2 text-center text-sm text-muted-foreground">
			The map couldn't load in this browser.
		</p>
	{/if}
</div>

<style>
	/* Keep MapLibre's corner controls (the © OpenStreetMap credit) clear of floating UI. */
	.map-view :global(.maplibregl-ctrl-top-left),
	.map-view :global(.maplibregl-ctrl-top-right) {
		top: var(--background-inset-top, 0px);
	}
	.map-view :global(.maplibregl-ctrl-bottom-left),
	.map-view :global(.maplibregl-ctrl-bottom-right) {
		bottom: var(--background-inset-bottom, 0px);
	}
	/* The data credit is required wording: keep it as written, not in the app's lowercase. */
	.map-view :global(.maplibregl-ctrl-attrib) {
		text-transform: none;
	}
</style>

<!--
	MapView: a MapLibre map that fills its box. Give the box a size (e.g. class="size-full"
	inside a sized parent).

	Browser only: the map library loads after the page shows, so the server renders an
	empty box first. Its look can follow the app's light/dark mode (`styles`).

	Floating UI that covers part of the map (sidebars, a search bar, a bottom sheet) is
	declared by the layout around it with CSS variables:
	- --background-inset-top / -right / -bottom / -left: how much of each side is covered.
	The map then
	- starts with `center` in the middle of the part you can see (read once, so a panel
	  opening or closing later doesn't move the map), and
	- keeps its own controls clear of the top and bottom (like the © credit, which must stay
	  visible), and the provider's logo, when the look requires one, clear of all four.

	Pins (`pins`, GeoJSON points with a label) show in the theme's primary color; close ones
	group into a numbered circle, which zooms in when clicked. `onviewchange` reports what
	the map shows once it loads and after every move, so the page can load what's in view.

	Coordinates use GeoJSON order everywhere: [longitude, latitude].
-->
<script lang="ts">
	import 'maplibre-gl/dist/maplibre-gl.css';
	import type {
		Map as MapLibreMap,
		PaddingOptions,
		StyleSpecification,
		TransformStyleFunction
	} from 'maplibre-gl';
	import { mode } from 'mode-watcher';
	import { untrack } from 'svelte';
	import {
		addPinLayers,
		clusterLayer,
		noPins,
		setPinColor,
		setPins,
		themeColor,
		viewArea,
		zoomIntoCluster,
		type MapViewArea,
		type MapViewPins
	} from './map-view-pins.ts';
	import { openFreeMapStyles, type MapViewStyle, type MapViewStyles } from './map-view-styles.ts';

	let {
		center,
		zoom,
		styles = openFreeMapStyles,
		pins,
		onviewchange,
		class: className
	}: {
		/** Where the map starts: [longitude, latitude] (GeoJSON order). */
		center: [number, number];
		/** How far in the map starts: 0 shows the whole world, about 9 a few counties. */
		zoom: number;
		/** The map's look in light and dark mode. Defaults to OpenFreeMap's street maps. */
		styles?: MapViewStyles;
		/** Points to mark, e.g. businesses. None when left out. */
		pins?: MapViewPins;
		/** Called once the map has loaded and after every move, with what it shows. */
		onviewchange?: (area: MapViewArea) => void;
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
	 * An invisible box covering the part of the map you can see: the whole map minus what the
	 * --background-inset-* variables say is covered. Measured once, to center the start view.
	 */
	let visibleArea = $state<HTMLDivElement>();

	/**
	 * The look for the current color mode. `mode.current` is undefined on the server and
	 * until ModeWatcher has run; that counts as light.
	 */
	const style = $derived(mode.current === 'dark' ? styles.dark : styles.light);

	/**
	 * The look the map is showing now. A plain variable, not state: it only stops the effect
	 * below from reloading the look the map was just created with.
	 */
	let shownStyle: MapViewStyle | undefined;

	/**
	 * MapLibre's style hook for a look: applies the look's change, or leaves the style as it
	 * is. Always a function, because MapLibre reuses the previous hook when given none.
	 */
	function transformFor(look: MapViewStyle): TransformStyleFunction {
		return (_previous, next: StyleSpecification) => (look.transform ? look.transform(next) : next);
	}

	/** How far in from each edge of `container` the visible area starts, in px. */
	function coveredEdges(container: HTMLElement, area: HTMLElement | undefined): PaddingOptions {
		if (!area) return { top: 0, right: 0, bottom: 0, left: 0 };
		const outer = container.getBoundingClientRect();
		const inner = area.getBoundingClientRect();
		return {
			top: Math.max(0, inner.top - outer.top),
			right: Math.max(0, outer.right - inner.right),
			bottom: Math.max(0, outer.bottom - inner.bottom),
			left: Math.max(0, inner.left - outer.left)
		};
	}

	/**
	 * Attachment: start the map once its box is in the page, and remove it when the box
	 * goes away. The starting view, look and visible area are read untracked, so changing
	 * them later doesn't rebuild the map (the effect below switches looks in place).
	 */
	function startMap(container: HTMLDivElement) {
		const start = untrack(() => ({ center, zoom, style, area: visibleArea }));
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
				const created = new Map({
					container,
					style: start.style.url,
					transformStyle: transformFor(start.style),
					center: start.center,
					zoom: start.zoom
				});
				instance = created;
				// Center the start view in the part you can see. Set once and kept, so later
				// panel changes slide over the map instead of moving it.
				created.setPadding(coveredEdges(container, start.area));
				// Pins sit on top of every look; a new look drops them, so add them each time.
				created.on('style.load', () => {
					const current = $state.snapshot(untrack(() => pins)) ?? noPins;
					addPinLayers(created, current, themeColor(container, '--primary'));
				});
				created.on('load', () => onviewchange?.(viewArea(created)));
				created.on('moveend', () => onviewchange?.(viewArea(created)));
				created.on('click', clusterLayer, (event) => zoomIntoCluster(created, event));
				created.on(
					'mouseenter',
					clusterLayer,
					() => (created.getCanvas().style.cursor = 'pointer')
				);
				created.on('mouseleave', clusterLayer, () => (created.getCanvas().style.cursor = ''));
				shownStyle = start.style;
				map = created;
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

	/** Switch the map's look when the color mode changes (if the two modes look different). */
	$effect(() => {
		if (!map || style === shownStyle) return;
		shownStyle = style;
		map.setStyle(style.url, { transformStyle: transformFor(style) });
	});

	/**
	 * Show the pins whenever they change. A plain copy goes to MapLibre: it hands the data to
	 * a worker, which can't take Svelte's reactive objects.
	 */
	$effect(() => {
		const next = $state.snapshot(pins) ?? noPins;
		if (map) setPins(map, next);
	});

	/** Recolor the pins when the color mode changes (the theme's primary differs by mode). */
	$effect(() => {
		void mode.current;
		if (map && visibleArea) setPinColor(map, themeColor(visibleArea, '--primary'));
	});
</script>

<div
	data-slot="map-view"
	data-pin-count={pins?.features.length ?? 0}
	class={['map-view relative bg-muted', map && style.logo && 'has-logo', className]}
>
	<div
		bind:this={visibleArea}
		aria-hidden="true"
		class="pointer-events-none invisible absolute top-(--background-inset-top,0px) right-(--background-inset-right,0px) bottom-(--background-inset-bottom,0px) left-(--background-inset-left,0px)"
	></div>
	<!-- size-full, not absolute: MapLibre's CSS makes this element position: relative. -->
	<div class="size-full" {@attach startMap}></div>
	{#if map && style.logo}
		<!-- Required by the map's provider (MapTiler's free plan): keep it visible. -->
		<!-- An outside website, not a page of this app, so resolve() doesn't apply. -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<a
			data-slot="map-view-logo"
			href={style.logo.href}
			target="_blank"
			rel="noopener"
			class="map-view-logo absolute z-2"
		>
			<img src={style.logo.imageUrl} alt={style.logo.label} class="h-6 w-auto" />
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{/if}
	{#if failed}
		<p class="absolute inset-x-4 top-1/2 text-center text-sm text-muted-foreground">
			The map couldn't load in this browser.
		</p>
	{/if}
</div>

<style>
	/* Keep MapLibre's corner controls (the © credit) clear of floating UI. */
	.map-view :global(.maplibregl-ctrl-top-left),
	.map-view :global(.maplibregl-ctrl-top-right) {
		top: var(--background-inset-top, 0px);
	}
	.map-view :global(.maplibregl-ctrl-bottom-left),
	.map-view :global(.maplibregl-ctrl-bottom-right) {
		bottom: var(--background-inset-bottom, 0px);
	}
	/* The provider's logo: bottom-left of the part you can see, clear of sidebars and sheets. */
	.map-view-logo {
		left: calc(var(--background-inset-left, 0px) + 0.625rem);
		bottom: calc(var(--background-inset-bottom, 0px) + 0.625rem);
	}
	/*
		With a logo, the © credit (bottom-right) wraps before reaching it instead of covering it.
		MapLibre shows the credit open on narrow screens at first, as wide as the screen.
		7rem: the logo's width plus the space around it and the credit.
	*/
	.map-view.has-logo :global(.maplibregl-ctrl-bottom-right) {
		max-width: calc(100% - var(--background-inset-left, 0px) - 7rem);
	}
	/* The data credit is required wording: keep it as written, not in the app's lowercase. */
	.map-view :global(.maplibregl-ctrl-attrib) {
		text-transform: none;
	}
</style>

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

	Pins (`pins`, GeoJSON points with a label):
	- show in the theme's primary color, or in a named color (`tone`, looked up in `pinTones`);
	- may carry a white icon inside (`icon`, looked up in `pinIcons`), and up to two colored
	  rings around it (`rings`, tone names), e.g. for a business that's several kinds;
	- close ones of the same tone group into a numbered circle in their color, slightly bigger
	  than a pin, which zooms in when clicked, unless `clusterPins` is false (then every pin
	  shows);
	- an `emphasis` pin is bigger, with a ring (the business a page is about), and never
	  groups: it always shows, over the groups;
	- `highlightedPin` (a pin's `key`) draws that pin bigger with a dark outline, above
	  everything, its label always showing (e.g. the card the mouse is over);
	- `onpinclick` / `onpinhover` report a pin's `key` when it's clicked / pointed at.
	`onviewchange` reports what the map shows once it loads and after every move, so the
	page can load what's in view, and whether the person made the move (`byUser`).

	Buttons (`controls`, on by default), in the bottom right corner of the part you can see,
	just above the © credit: zoom in (+), zoom out (−), and center on where you are (asks the
	browser for your location; the button says so when it can't have it).

	Moving the camera from outside (bind:this): `currentCamera()` and `moveTo()` to come back
	to a view, `fitPoints()` / `fitBounds()` to show some places in the part you can see,
	`fitAround()` to show them with one place in the middle, `centerOn()` to bring one place
	to the middle of it.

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
	import type { IconComponentProps } from 'phosphor-svelte';
	import MinusIcon from 'phosphor-svelte/lib/MinusIcon';
	import NavigationArrowIcon from 'phosphor-svelte/lib/NavigationArrowIcon';
	import PlusIcon from 'phosphor-svelte/lib/PlusIcon';
	import { untrack, type Component } from 'svelte';
	import { Spinner } from '#lib/components/bits/spinner/index.ts';
	import {
		addPinLayers,
		highlightedPins,
		mirroredPoint,
		noPins,
		pinIconPixels,
		pinLayerIds,
		pinsByTone,
		rasterizePinIcons,
		setPinColors,
		setPins,
		themeColor,
		viewArea,
		zoomIntoCluster,
		type MapViewArea,
		type MapViewCamera,
		type MapViewPinSets,
		type MapViewPins
	} from './map-view-pins.ts';
	import { openFreeMapStyles, type MapViewStyle, type MapViewStyles } from './map-view-styles.ts';

	let {
		center,
		zoom,
		styles = openFreeMapStyles,
		pins,
		clusterPins = true,
		pinTones = {},
		pinIcons = {},
		highlightedPin = null,
		controls = true,
		onviewchange,
		onpinclick,
		onpinhover,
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
		/**
		 * True (default): close pins group into numbered circles (an `emphasis` pin never does).
		 * False: every pin shows.
		 */
		clusterPins?: boolean;
		/**
		 * Named pin colors, as theme CSS variables, e.g. { farm: '--kind-farm' }. A pin's `tone`
		 * and `rings` pick from them; pins without a tone use --primary. The names are read once,
		 * when the map starts (the colors follow the theme).
		 */
		pinTones?: Record<string, string>;
		/**
		 * Named pin icons, as Phosphor icon components, e.g. { farm: GrainsIcon }. A pin's `icon`
		 * picks one, drawn white inside it. Read once, when the map starts.
		 */
		pinIcons?: Record<string, Component<IconComponentProps>>;
		/** The `key` of the pin to draw bigger and on top (e.g. the hovered card's), or null. */
		highlightedPin?: string | null;
		/** True (default): zoom in, zoom out and center-on-me buttons. False: none. */
		controls?: boolean;
		/** Called once the map has loaded and after every move, with what it shows. */
		onviewchange?: (area: MapViewArea) => void;
		/** Called with a pin's `key` when it's clicked (pins without a key aren't clickable). */
		onpinclick?: (key: string) => void;
		/** Called with a pin's `key` when the mouse moves onto it, and with null when it leaves. */
		onpinhover?: (key: string | null) => void;
		class?: string;
	} = $props();

	/** How much room (px) to leave around places the map fits into view. */
	const FIT_MARGIN = 56;

	/** True when the person asked for less motion: the camera jumps instead of gliding. */
	function reducedMotion() {
		return matchMedia('(prefers-reduced-motion: reduce)').matches;
	}

	/** Where the camera is now, to come back to later; undefined until the map has started. */
	export function currentCamera(): MapViewCamera | undefined {
		if (!map) return undefined;
		const middle = map.getCenter();
		return { center: [middle.lng, middle.lat], zoom: map.getZoom() };
	}

	/** Glide back to a camera from `currentCamera()`. */
	export function moveTo(camera: MapViewCamera) {
		map?.easeTo({ ...camera, duration: reducedMotion() ? 0 : 700 });
	}

	/**
	 * Show a rectangle in the part of the map you can see (clear of the sidebars, sheets and
	 * bars covering it), with a margin. `coverBottom`: px of the map's bottom also covered,
	 * e.g. by a half-height sheet that isn't part of the layout's insets.
	 */
	export function fitBounds(
		bounds: { west: number; south: number; east: number; north: number },
		options: { coverBottom?: number; maxZoom?: number } = {}
	) {
		if (!map) return;
		const covered = coveredEdges(map.getContainer(), visibleArea);
		covered.bottom = Math.max(covered.bottom, options.coverBottom ?? 0);
		// The map already keeps its start padding (the part covered when it started); a fit
		// adds its own padding on top of that, so only ask for what's covered beyond it.
		const mapPadding = map.getPadding();
		const extra = (side: keyof Edges) =>
			Math.max(0, covered[side] - (mapPadding[side] ?? 0)) + FIT_MARGIN;
		map.fitBounds(
			[
				[bounds.west, bounds.south],
				[bounds.east, bounds.north]
			],
			{
				padding: {
					top: extra('top'),
					right: extra('right'),
					bottom: extra('bottom'),
					left: extra('left')
				},
				maxZoom: options.maxZoom ?? 13,
				duration: reducedMotion() ? 0 : 800
			}
		);
	}

	/**
	 * Glide the map so `point` sits in the middle of the part you can see (clear of the
	 * sidebars, sheets and bars covering it), keeping the zoom unless given one. `coverBottom`:
	 * px of the map's bottom also covered, as in `fitBounds`.
	 */
	export function centerOn(
		point: [number, number],
		options: { coverBottom?: number; zoom?: number } = {}
	) {
		if (!map) return;
		const covered = coveredEdges(map.getContainer(), visibleArea);
		covered.bottom = Math.max(covered.bottom, options.coverBottom ?? 0);
		// The map's own padding already keeps its center clear of what covered it at the start;
		// shift by half of whatever is covered beyond that (an offset doesn't change the padding).
		const mapPadding = map.getPadding();
		const extra = (side: keyof Edges) => Math.max(0, covered[side] - (mapPadding[side] ?? 0));
		map.easeTo({
			center: point,
			...(options.zoom === undefined ? {} : { zoom: options.zoom }),
			offset: [(extra('left') - extra('right')) / 2, (extra('top') - extra('bottom')) / 2],
			duration: reducedMotion() ? 0 : 600
		});
	}

	/**
	 * Show these places in the part of the map you can see (see `fitBounds`). One place is
	 * shown close up (zoom 13); none does nothing.
	 */
	export function fitPoints(
		points: [number, number][],
		options: { coverBottom?: number; maxZoom?: number } = {}
	) {
		if (points.length === 0) return;
		const longitudes = points.map(([longitude]) => longitude);
		const latitudes = points.map(([, latitude]) => latitude);
		// A little room around a single spot, so it has an area to fit.
		const [first] = points;
		const oneSpot = points.every(
			([longitude, latitude]) => longitude === first[0] && latitude === first[1]
		);
		const pad = oneSpot ? 0.005 : 0;
		fitBounds(
			{
				west: Math.min(...longitudes) - pad,
				south: Math.min(...latitudes) - pad,
				east: Math.max(...longitudes) + pad,
				north: Math.max(...latitudes) + pad
			},
			options
		);
	}

	/**
	 * Show these places with `middle` in the middle of the part of the map you can see (e.g. a
	 * business among its pickup spots and trading partners, Joe 2026-12-01): zoomed out as far
	 * as the farthest place needs, whichever side it's on. No places does nothing.
	 */
	export function fitAround(
		middle: [number, number],
		points: [number, number][],
		options: { coverBottom?: number; maxZoom?: number } = {}
	) {
		if (points.length === 0) return;
		// Each place's mirror through the middle makes the area to fit even around it.
		const mirrored = points.map((point) => mirroredPoint(point, middle));
		fitPoints([middle, ...points, ...mirrored], options);
	}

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
	 * A hidden box holding the pin icons' SVGs (`pinIcons`, white), which become map images
	 * when the map starts. Unset on the server.
	 */
	let pinIconHolder = $state<HTMLDivElement>();

	/**
	 * How tall MapLibre's bottom-right corner is, in px: the © credit with its margin, open or
	 * folded into its ⓘ button. The map's buttons sit just above it, so they never cover it.
	 * Kept up to date as the credit opens, folds and wraps; 0 until the map starts.
	 */
	let creditHeight = $state(0);

	/**
	 * The pins, split the way they're drawn: the ones that group into numbered circles (split
	 * by tone, so each tone groups on its own), the ones that never group, and a copy of the
	 * highlighted one, drawn on top. With `clusterPins`, every pin groups except an `emphasis`
	 * one (the place a page is about), which always shows on its own, over the groups;
	 * without, none groups.
	 */
	const pinSets: MapViewPinSets = $derived.by(() => {
		const all = pins ?? noPins;
		const tones = Object.keys(pinTones);
		const grouping: MapViewPins = clusterPins
			? { ...all, features: all.features.filter((pin) => !pin.properties.emphasis) }
			: noPins;
		const alone: MapViewPins = clusterPins
			? { ...all, features: all.features.filter((pin) => pin.properties.emphasis) }
			: all;
		return {
			clustered: pinsByTone(grouping, tones),
			plain: alone,
			highlight: highlightedPins(all, highlightedPin)
		};
	});

	/**
	 * The center-on-me button's state: 'idle'; 'locating' while the browser looks for where
	 * you are (a spinner shows); 'unavailable' after it couldn't say (no permission, no
	 * signal, or no location support), so the button dims and its label says why. Pressing it
	 * again tries again.
	 */
	let locateState = $state<'idle' | 'locating' | 'unavailable'>('idle');

	/** The center-on-me button's label: what it does, or that your location isn't available. */
	const locateLabel = $derived(
		locateState === 'unavailable'
			? 'Your location isn’t available; try again'
			: 'Center the map on your location'
	);

	/** The pin colors as MapLibre needs them: each tone's theme color as plain rgb(). */
	function toneColors(element: Element): Record<string, string> {
		return Object.fromEntries(
			Object.entries(pinTones).map(([tone, variable]) => [tone, themeColor(element, variable)])
		);
	}

	/**
	 * MapLibre's style hook for a look: applies the look's change, or leaves the style as it
	 * is. Always a function, because MapLibre reuses the previous hook when given none.
	 */
	function transformFor(look: MapViewStyle): TransformStyleFunction {
		return (_previous, next: StyleSpecification) => (look.transform ? look.transform(next) : next);
	}

	/** A distance in px from each edge of the map. */
	type Edges = Required<PaddingOptions>;

	/** How far in from each edge of `container` the visible area starts, in px. */
	function coveredEdges(container: HTMLElement, area: HTMLElement | undefined): Edges {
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
		const start = untrack(() => ({
			center,
			zoom,
			style,
			area: visibleArea,
			iconHolder: pinIconHolder,
			toneNames: Object.keys(pinTones)
		}));
		/** The layers a pin can be pointed at in, and the numbered circles. */
		const layerIds = pinLayerIds(start.toneNames);
		/** True once the box is gone, so a map that finishes loading late isn't started. */
		let removed = false;
		let instance: MapLibreMap | undefined;
		/** Watches the © credit's corner for `creditHeight`. */
		let creditWatcher: ResizeObserver | undefined;

		(async () => {
			try {
				// Load the library only in the browser. Vite bundles MapLibre's worker into its
				// own file, so tell MapLibre where it is (it can't find it inside Vite's bundles).
				// The pin icons become images meanwhile, so the pins have them when they first draw.
				const [{ Map, setWorkerUrl }, { default: workerUrl }, iconImages] = await Promise.all([
					import('maplibre-gl'),
					import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
					start.iconHolder ? rasterizePinIcons(start.iconHolder) : {}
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
				// The buttons sit above the © credit (MapLibre adds it with the map).
				const creditCorner = container.querySelector<HTMLElement>('.maplibregl-ctrl-bottom-right');
				if (creditCorner) {
					creditWatcher = new ResizeObserver(() => (creditHeight = creditCorner.offsetHeight));
					creditWatcher.observe(creditCorner);
				}
				// Pins sit on top of every look; a new look drops them, so add them each time.
				created.on('style.load', () => {
					const current = $state.snapshot(untrack(() => pinSets));
					addPinLayers(
						created,
						current,
						themeColor(container, '--primary'),
						untrack(() => toneColors(container)),
						iconImages
					);
				});
				created.on('load', () => onviewchange?.(viewArea(created)));
				// A move the person makes carries the gesture's event (originalEvent); the app's
				// own moves (fits, easeTo) don't. Any gesture during a move makes it theirs, e.g.
				// a drag that interrupts a fit.
				/** True once the move under way has had a gesture in it. */
				let movedByUser = false;
				created.on('movestart', (event) => (movedByUser = !!event.originalEvent));
				created.on('move', (event) => {
					if (event.originalEvent) movedByUser = true;
				});
				created.on('moveend', (event) => {
					const byUser = movedByUser || !!event.originalEvent;
					movedByUser = false;
					onviewchange?.(viewArea(created, byUser));
				});
				/** The key of the pin under the mouse, so a hover is only reported when it changes. */
				let hoveredKey: string | null = null;
				/** These layers' features at a spot on the screen (only the layers that exist now). */
				const featuresAt = (point: { x: number; y: number }, ids: string[]) => {
					const layers = ids.filter((id) => created.getLayer(id));
					return layers.length > 0
						? created.queryRenderedFeatures([point.x, point.y], { layers })
						: [];
				};
				/** The key of the pin at a spot on the screen, or null. */
				const keyAt = (point: { x: number; y: number }) => {
					const key = featuresAt(point, layerIds.pointable)[0]?.properties?.key;
					return typeof key === 'string' && key ? key : null;
				};
				created.on('mousemove', (event) => {
					const key = keyAt(event.point);
					const overCluster = featuresAt(event.point, layerIds.clusters).length > 0;
					created.getCanvas().style.cursor = key || overCluster ? 'pointer' : '';
					if (key === hoveredKey) return;
					hoveredKey = key;
					onpinhover?.(key);
				});
				created.getCanvas().addEventListener('mouseleave', () => {
					if (hoveredKey === null) return;
					hoveredKey = null;
					onpinhover?.(null);
				});
				// A pin reports its key; a numbered circle zooms in until its pins come apart.
				created.on('click', (event) => {
					const key = keyAt(event.point);
					if (key) {
						onpinclick?.(key);
						return;
					}
					const cluster = featuresAt(event.point, layerIds.clusters)[0];
					if (cluster) void zoomIntoCluster(created, cluster);
				});
				shownStyle = start.style;
				map = created;
			} catch (error) {
				console.error('The map could not start:', error);
				failed = true;
			}
		})();

		return () => {
			removed = true;
			creditWatcher?.disconnect();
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
		const next = $state.snapshot(pinSets);
		if (map) setPins(map, next);
	});

	/** Recolor the pins when the color mode changes (the theme's colors differ by mode). */
	$effect(() => {
		void mode.current;
		if (map && visibleArea) {
			setPinColors(map, themeColor(visibleArea, '--primary'), toneColors(visibleArea));
		}
	});

	/** The + and − buttons: one zoom step in or out, around the middle of the part you can see. */
	function zoomBy(step: 1 | -1) {
		if (!map) return;
		const options = { duration: reducedMotion() ? 0 : 300 };
		if (step > 0) map.zoomIn(options);
		else map.zoomOut(options);
	}

	/** How far in centering on you goes at least: about a town. */
	const LOCATE_ZOOM = 12;

	/**
	 * The center-on-me button: ask the browser where you are, then glide there (closer in, if
	 * the map is zoomed out further than a town). Nothing moves if it can't say.
	 */
	function centerOnMe() {
		if (!('geolocation' in navigator)) {
			locateState = 'unavailable';
			return;
		}
		locateState = 'locating';
		navigator.geolocation.getCurrentPosition(
			(position) => {
				locateState = 'idle';
				if (!map) return;
				centerOn([position.coords.longitude, position.coords.latitude], {
					zoom: Math.max(map.getZoom(), LOCATE_ZOOM)
				});
			},
			() => (locateState = 'unavailable'),
			{ timeout: 10_000, maximumAge: 60_000 }
		);
	}
</script>

<!-- One round map button (the look all three share). -->
{#snippet mapButton(
	label: string,
	onclick: () => void,
	Icon: Component<IconComponentProps>,
	extra = ''
)}
	<button
		type="button"
		aria-label={label}
		title={label}
		{onclick}
		class={[
			'grid size-10 place-items-center text-sidebar-foreground transition-colors outline-none hover:bg-sidebar-foreground/10 focus-visible:bg-sidebar-foreground/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
			extra
		]}
	>
		<Icon class="size-5" weight="bold" aria-hidden="true" />
	</button>
{/snippet}

<div
	data-slot="map-view"
	data-pin-count={pins?.features.length ?? 0}
	class={['map-view relative bg-muted', map && style.logo && 'has-logo', className]}
	style:--map-view-credit-height="{creditHeight}px"
>
	<div
		bind:this={visibleArea}
		data-slot="map-view-visible-area"
		aria-hidden="true"
		class="pointer-events-none invisible absolute top-(--background-inset-top,0px) right-(--background-inset-right,0px) bottom-(--background-inset-bottom,0px) left-(--background-inset-left,0px)"
	></div>
	<!-- The pin icons, white, turned into map images when the map starts; never shown. -->
	<div bind:this={pinIconHolder} hidden aria-hidden="true">
		{#each Object.entries(pinIcons) as [name, Icon] (name)}
			<span data-pin-icon={name}><Icon size={pinIconPixels} color="#ffffff" weight="bold" /></span>
		{/each}
	</div>
	<!-- size-full, not absolute: MapLibre's CSS makes this element position: relative. -->
	<div class="size-full" {@attach startMap}></div>
	{#if map && controls}
		<!--
			Zoom in, zoom out, center on me (Joe, 2026-12-01), in the bottom right corner of the
			part you can see, just above the © credit. See-through like the phone's search bar
			floating over the map.
		-->
		<div data-slot="map-view-controls" class="map-view-controls absolute z-2 flex flex-col gap-2">
			<div
				class="flex flex-col overflow-hidden rounded-xl border border-sidebar-border bg-sidebar-tinted shadow-md backdrop-blur-xl"
			>
				{@render mapButton('Zoom in', () => zoomBy(1), PlusIcon)}
				<div aria-hidden="true" class="mx-2 h-px bg-sidebar-border"></div>
				{@render mapButton('Zoom out', () => zoomBy(-1), MinusIcon)}
			</div>
			<div
				class="overflow-hidden rounded-xl border border-sidebar-border bg-sidebar-tinted shadow-md backdrop-blur-xl"
			>
				{#if locateState === 'locating'}
					<div
						role="status"
						aria-label="Finding your location"
						class="grid size-10 place-items-center text-sidebar-foreground"
					>
						<Spinner class="size-5" />
					</div>
				{:else}
					{@render mapButton(
						locateLabel,
						centerOnMe,
						NavigationArrowIcon,
						locateState === 'unavailable' ? 'opacity-50' : ''
					)}
				{/if}
			</div>
		</div>
	{/if}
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
	/*
		The map's buttons (Joe, 2026-12-01): bottom right of the part you can see, clear of the
		panels and the phone's peeking sheet, just above the © credit.
	*/
	.map-view-controls {
		right: calc(var(--background-inset-right, 0px) + 0.625rem);
		bottom: calc(var(--background-inset-bottom, 0px) + var(--map-view-credit-height) + 0.5rem);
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

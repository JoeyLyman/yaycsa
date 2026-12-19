import type { Feature, FeatureCollection, Point } from 'geojson';
import type {
	ExpressionSpecification,
	GeoJSONSource,
	MapGeoJSONFeature,
	Map as MapLibreMap
} from 'maplibre-gl';

/** What each pin carries, besides its point. */
export type MapViewPinProperties = {
	/** Shown beside the pin (it drops out when crowded; the pin stays). */
	label: string;
	/**
	 * The pin's own key, e.g. "business:gathering-together-farm": what `onpinclick` and
	 * `onpinhover` report, and what `highlightedPin` names. Pins without one can't be clicked.
	 */
	key?: string;
	/**
	 * Its color, by name: one of MapView's `pinTones` (e.g. "farm"). Pins without one, or
	 * with a name `pinTones` doesn't have, use the theme's primary color. Close pins only
	 * group with pins of the same tone, so a group keeps their color.
	 */
	tone?: string;
	/**
	 * An icon drawn white inside the pin, by name: one of MapView's `pinIcons` (e.g. "farm").
	 * A pin with an icon is bigger, to fit it.
	 */
	icon?: string;
	/**
	 * Colored rings around the pin, inside out, by tone name (like `tone`), e.g. a farm that's
	 * also a restaurant and a store: ['restaurant', 'store']. Up to two show.
	 */
	rings?: string[];
	/** True for the pin a page is about (e.g. the open business): bigger, with a ring. */
	emphasis?: boolean;
};

/** Points to mark on the map, in GeoJSON (the shape the API gives points in). */
export type MapViewPins = FeatureCollection<Point, MapViewPinProperties>;

/** No pins. */
export const noPins: MapViewPins = { type: 'FeatureCollection', features: [] };

/**
 * What the map shows: its edges, in degrees, and its center as [longitude, latitude] (the
 * middle of the part you can see, which the start view is centered in).
 */
export type MapViewArea = {
	bounds: { west: number; south: number; east: number; north: number };
	center: [number, number];
	/**
	 * True when the person moved the map (dragged, scrolled, pinched, used the keys), false
	 * when the app did (fitting places into view, putting the view back) or on the first load.
	 */
	byUser: boolean;
};

/** Where the camera is, to put the map back later (e.g. when a business's sheet closes). */
export type MapViewCamera = {
	center: [number, number];
	zoom: number;
};

/**
 * `point` mirrored through `middle` ([longitude, latitude] both): as far from it on the other
 * side. Mirrored on the flat Web Mercator map (where MapLibre measures a fit), so a fit around
 * a place and its mirror has the place exactly in the middle.
 */
export function mirroredPoint(point: [number, number], middle: [number, number]): [number, number] {
	const [x, y] = toMercator(point);
	const [middleX, middleY] = toMercator(middle);
	return fromMercator([2 * middleX - x, Math.min(1, Math.max(0, 2 * middleY - y))]);
}

/** [longitude, latitude] on the Web Mercator square: x and y from 0 to 1, y down from the top. */
function toMercator([longitude, latitude]: [number, number]): [number, number] {
	const sine = Math.sin((latitude * Math.PI) / 180);
	return [(longitude + 180) / 360, 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)];
}

/** Back from the Web Mercator square to [longitude, latitude]. */
function fromMercator([x, y]: [number, number]): [number, number] {
	return [x * 360 - 180, (360 / Math.PI) * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - 90];
}

/** The map's area now, kept within the globe's edges. */
export function viewArea(map: MapLibreMap, byUser = false): MapViewArea {
	const bounds = map.getBounds();
	const center = map.getCenter().wrap();
	return {
		bounds: {
			west: Math.max(-180, bounds.getWest()),
			south: Math.max(-90, bounds.getSouth()),
			east: Math.min(180, bounds.getEast()),
			north: Math.min(90, bounds.getNorth())
		},
		center: [center.lng, center.lat],
		byUser
	};
}

/**
 * The pins as MapView hands them to the map: the ones that group into numbered circles, split
 * by tone ('' for pins in the primary color) so each tone groups on its own; the ones that
 * never group (the emphasized one, or all of them when grouping is off); and a copy of the
 * pointed-at one, drawn on top.
 */
export type MapViewPinSets = {
	clustered: Record<string, MapViewPins>;
	plain: MapViewPins;
	highlight: MapViewPins;
};

/**
 * Split pins by tone, one group per name in `tones` plus '' (no tone, or a tone `tones`
 * doesn't have), so each tone clusters on its own.
 */
export function pinsByTone(pins: MapViewPins, tones: string[]): Record<string, MapViewPins> {
	const groups: Record<string, Feature<Point, MapViewPinProperties>[]> = Object.fromEntries(
		clusterTones(tones).map((tone) => [tone, []])
	);
	for (const pin of pins.features) {
		const tone = pin.properties.tone ?? '';
		(Object.hasOwn(groups, tone) ? groups[tone] : groups['']).push(pin);
	}
	return Object.fromEntries(
		Object.entries(groups).map(([tone, features]) => [
			tone,
			{ type: 'FeatureCollection', features }
		])
	);
}

/** The tones that cluster on their own: '' (the primary color), then each named tone. */
function clusterTones(tones: string[]): string[] {
	return ['', ...tones];
}

// ── Sizes ──────────────────────────────────────────────────────────────────────────────

/** A pin's sizes, in px (scaled up for the emphasized and pointed-at pins). */
const pinSize = {
	/** The dot's radius without an icon, and with one. */
	dot: 7,
	iconDot: 11,
	/**
	 * The white edge around the outside of the pin: around the dot, or around its outer ring
	 * when it has rings (no white between the dot and its rings, Joe 2026-12-01).
	 */
	edge: 2,
	/** Each colored ring's width. */
	band: 3,
	/** The emphasized pin's own ring: the gap before it, and its width. */
	haloGap: 3,
	halo: 3,
	/** The dark outline around the pointed-at pin. */
	outline: 2.5
};

/** How much bigger the emphasized pin is, and the pointed-at one. */
const emphasisScale = 1.25;
const highlightScale = 1.25;

/** A numbered circle's radius, by how many pins it holds: slightly bigger than a pin. */
const clusterRadius: ExpressionSpecification = ['step', ['get', 'point_count'], 15, 10, 17, 30, 20];

/**
 * The pin icons' size inside the dot, in px, and how many image pixels per px (sharp on
 * high-density screens, and when the pin grows).
 */
const iconSize = 14;
const iconPixelRatio = 3;

/** The size (px) to render each pin icon's SVG at before it becomes a map image. */
export const pinIconPixels = iconSize * iconPixelRatio;

/**
 * What MapLibre gets for each pin: its properties flattened (MapLibre's expressions read
 * plain values, not lists), plus its sizes, worked out here so the layers only read them.
 */
type DrawnPinProperties = {
	label: string;
	key?: string;
	tone?: string;
	icon?: string;
	/** The inner ring's tone and the outer ring's, when it has them. */
	ring0?: string;
	ring1?: string;
	emphasis: boolean;
	dotRadius: number;
	/** The white edge around the dot: the pin's edge without rings, 0 with them. */
	dotEdge: number;
	/** The white edge around the outer ring (the pin's edge, scaled with it). */
	ringEdge: number;
	/** Each ring's outer radius, not counting the white edge (0 when there's no such ring). */
	ring0Radius: number;
	ring1Radius: number;
	/** The whole pin's radius: the dot and its rings, with the white edge. */
	outerRadius: number;
	/** The emphasized pin's own ring (0 for the others). */
	haloRadius: number;
	haloWidth: number;
	/** The icon's size, 1 being `iconSize`. */
	iconScale: number;
	textSize: number;
	/** How far right of the pin's center its label starts, in ems of its text. */
	labelOffset: number;
};

/** One pin's drawn properties; `highlighted` for the pointed-at copy (bigger). */
function drawnPin(pin: MapViewPinProperties, highlighted: boolean): DrawnPinProperties {
	const scale = (pin.emphasis ? emphasisScale : 1) * (highlighted ? highlightScale : 1);
	const [ring0, ring1] = pin.rings ?? [];
	const dotRadius = (pin.icon ? pinSize.iconDot : pinSize.dot) * scale;
	const edge = pinSize.edge * scale;
	const band = pinSize.band * scale;
	// The rings sit right against the dot; the white edge goes around the outside only.
	const ring0Radius = ring0 ? dotRadius + band : 0;
	const ring1Radius = ring0 && ring1 ? ring0Radius + band : 0;
	const outerRadius = (ring1Radius || ring0Radius || dotRadius) + edge;
	const haloRadius = pin.emphasis ? outerRadius + pinSize.haloGap * scale : 0;
	const haloWidth = pin.emphasis ? pinSize.halo * scale : 0;
	const reach =
		(pin.emphasis ? haloRadius + haloWidth : outerRadius) + (highlighted ? pinSize.outline : 0);
	const textSize = pin.emphasis || highlighted ? 14 : 12;
	return {
		label: pin.label,
		...(pin.key ? { key: pin.key } : {}),
		...(pin.tone ? { tone: pin.tone } : {}),
		...(pin.icon ? { icon: pin.icon } : {}),
		...(ring0 ? { ring0 } : {}),
		...(ring0 && ring1 ? { ring1 } : {}),
		emphasis: pin.emphasis === true,
		dotRadius,
		dotEdge: ring0 ? 0 : edge,
		ringEdge: edge,
		ring0Radius,
		ring1Radius,
		outerRadius,
		haloRadius,
		haloWidth,
		iconScale: scale,
		textSize,
		labelOffset: (reach + 4) / textSize
	};
}

/** Pins as MapLibre draws them. */
function drawn(
	pins: MapViewPins,
	highlighted = false
): FeatureCollection<Point, DrawnPinProperties> {
	return {
		type: 'FeatureCollection',
		features: pins.features.map((pin) => ({
			type: 'Feature',
			geometry: pin.geometry,
			properties: drawnPin(pin.properties, highlighted)
		}))
	};
}

// ── Sources and layers ─────────────────────────────────────────────────────────────────

/** The source of one tone's pins that group into numbered circles ('' for the primary color). */
function clusteredSource(tone: string): string {
	return `map-view-pins-${tone || 'primary'}`;
}
/** Pins that never group (a business's activity, where every place should show). */
const plainSource = 'map-view-pins-plain';
/** The one pin being pointed at (a hovered card or row), drawn above everything. */
const highlightSource = 'map-view-pin-highlight';

/** Every source that draws single pins: each tone's clustered pins, then the plain ones. */
function singlePinSources(tones: string[]): string[] {
	return [...clusterTones(tones).map(clusteredSource), plainSource];
}

/** In both MapTiler's and OpenFreeMap's font sets. */
const labelFont = ['Noto Sans Regular'];

/** The map image names for the pin icons, so they can't clash with the look's own. */
const iconImagePrefix = 'map-view-pin-icon-';

/**
 * The layers a pin can be pointed at or clicked in (rings, dot, icon, label), and the
 * numbered circles, for these tones (MapView's `pinTones` names). Only some exist at a time
 * (e.g. before the look has loaded), so check with map.getLayer.
 */
export function pinLayerIds(tones: string[]): { pointable: string[]; clusters: string[] } {
	const sources = [...singlePinSources(tones), highlightSource];
	return {
		pointable: sources.flatMap((source) =>
			['ring1', 'ring0', 'dot', 'icon', 'label'].map((part) => `${source}-${part}`)
		),
		clusters: clusterTones(tones).map((tone) => `${clusteredSource(tone)}-clusters`)
	};
}

/**
 * A pin color read from one of the pin's properties ('tone' for the dot, 'ring0' / 'ring1'
 * for its rings): that tone's color, or the primary color.
 */
function colorExpression(
	property: 'tone' | 'ring0' | 'ring1',
	primary: string,
	tones: Record<string, string>
): ExpressionSpecification {
	const pairs = Object.entries(tones).flat();
	if (pairs.length === 0) return ['to-color', primary];
	// ['match', tone, 'farm', color, 'store', color, …, fallback]; TypeScript can't type a
	// match with a variable number of cases, hence the cast.
	return [
		'match',
		['coalesce', ['get', property], ''],
		...pairs,
		primary
	] as unknown as ExpressionSpecification;
}

/** True for pins that aren't clusters. */
const notCluster: ExpressionSpecification = ['!', ['has', 'point_count']];

/** True for the emphasized pin (the open business). */
const isEmphasis: ExpressionSpecification = ['==', ['get', 'emphasis'], true];

/**
 * One source's single pins, bottom to top: the emphasized pin's own ring, the outer and inner
 * rings, the dot and its icon. `highlighted` adds a dark outline under it all (the pointed-at
 * pin). Labels come separately, above every source's pins.
 */
function addPinStack(
	map: MapLibreMap,
	source: string,
	primary: string,
	tones: Record<string, string>,
	highlighted: boolean
) {
	if (highlighted) {
		map.addLayer({
			id: `${source}-outline`,
			type: 'circle',
			source,
			paint: {
				'circle-color': '#111111',
				'circle-radius': ['+', ['get', 'outerRadius'], pinSize.outline]
			}
		});
	}
	// A ring around the emphasized pin, in its own color, with a gap.
	map.addLayer({
		id: `${source}-halo`,
		type: 'circle',
		source,
		filter: ['all', notCluster, isEmphasis],
		paint: {
			'circle-color': 'rgba(0, 0, 0, 0)',
			'circle-radius': ['get', 'haloRadius'],
			'circle-stroke-color': colorExpression('tone', primary, tones),
			'circle-stroke-width': ['get', 'haloWidth']
		}
	});
	// Each ring is a filled circle under the dot; only its band past the one inside shows.
	// The white edge goes around the outermost ring only.
	map.addLayer({
		id: `${source}-ring1`,
		type: 'circle',
		source,
		filter: ['all', notCluster, ['has', 'ring1']],
		paint: {
			'circle-color': colorExpression('ring1', primary, tones),
			'circle-radius': ['get', 'ring1Radius'],
			'circle-stroke-color': '#ffffff',
			'circle-stroke-width': ['get', 'ringEdge']
		}
	});
	map.addLayer({
		id: `${source}-ring0`,
		type: 'circle',
		source,
		filter: ['all', notCluster, ['has', 'ring0']],
		paint: {
			'circle-color': colorExpression('ring0', primary, tones),
			'circle-radius': ['get', 'ring0Radius'],
			'circle-stroke-color': '#ffffff',
			'circle-stroke-width': ['case', ['has', 'ring1'], 0, ['get', 'ringEdge']]
		}
	});
	map.addLayer({
		id: `${source}-dot`,
		type: 'circle',
		source,
		filter: notCluster,
		paint: {
			'circle-color': colorExpression('tone', primary, tones),
			'circle-radius': ['get', 'dotRadius'],
			'circle-stroke-color': '#ffffff',
			'circle-stroke-width': ['get', 'dotEdge']
		}
	});
	map.addLayer({
		id: `${source}-icon`,
		type: 'symbol',
		source,
		filter: ['all', notCluster, ['has', 'icon']],
		layout: {
			'icon-image': ['concat', iconImagePrefix, ['get', 'icon']],
			'icon-size': ['get', 'iconScale'],
			'icon-allow-overlap': true,
			'icon-ignore-placement': true
		}
	});
}

/**
 * One source's labels, right of each pin. A crowded label drops out (its pin stays); the
 * emphasized pin's is placed first, so it wins over its neighbors. `always`: the label
 * shows even when crowded (the pointed-at pin's).
 */
function addLabelLayer(map: MapLibreMap, source: string, always = false) {
	map.addLayer({
		id: `${source}-label`,
		type: 'symbol',
		source,
		filter: notCluster,
		layout: {
			'text-field': ['get', 'label'],
			'text-font': labelFont,
			'text-size': ['get', 'textSize'],
			'text-variable-anchor': ['left'],
			'text-radial-offset': ['get', 'labelOffset'],
			'text-max-width': always ? 12 : 10,
			'text-allow-overlap': always,
			'symbol-sort-key': ['case', isEmphasis, 0, 1]
		},
		paint: {
			'text-color': '#ffffff',
			'text-halo-color': always ? 'rgba(0, 0, 0, 0.9)' : 'rgba(0, 0, 0, 0.75)',
			'text-halo-width': always ? 2 : 1.5
		}
	});
}

/** One tone's numbered circles: in its color, slightly bigger than a pin, the count inside. */
function addClusterLayers(map: MapLibreMap, source: string, color: string) {
	map.addLayer({
		id: `${source}-clusters`,
		type: 'circle',
		source,
		filter: ['has', 'point_count'],
		paint: {
			'circle-color': color,
			'circle-radius': clusterRadius,
			'circle-stroke-color': '#ffffff',
			'circle-stroke-width': pinSize.edge
		}
	});
	map.addLayer({
		id: `${source}-cluster-counts`,
		type: 'symbol',
		source,
		filter: ['has', 'point_count'],
		layout: {
			'text-field': ['get', 'point_count_abbreviated'],
			'text-font': labelFont,
			'text-size': 13,
			'text-allow-overlap': true
		},
		paint: { 'text-color': '#ffffff' }
	});
}

/**
 * Add the pin icons, sources and layers on top of the map's look. Called each time a look
 * loads (switching looks drops them). `tones` are the pin colors by name, `primary` the color
 * of pins without one, `icons` the icon images by name (from rasterizePinIcons).
 *
 * Each tone's pins group into numbered circles (closer than about 40px, until zoom 13) only
 * with pins of that tone; plain pins never group. Bottom to top: every source's pins, the
 * numbered circles, every label, then the pointed-at pin with its label.
 */
export function addPinLayers(
	map: MapLibreMap,
	pins: MapViewPinSets,
	primary: string,
	tones: Record<string, string>,
	icons: Record<string, ImageData>
) {
	if (map.getSource(plainSource)) return;
	for (const [name, image] of Object.entries(icons)) {
		const id = `${iconImagePrefix}${name}`;
		if (!map.hasImage(id)) map.addImage(id, image, { pixelRatio: iconPixelRatio });
	}
	const toneNames = Object.keys(tones);
	for (const tone of clusterTones(toneNames)) {
		map.addSource(clusteredSource(tone), {
			type: 'geojson',
			data: drawn(pins.clustered[tone] ?? noPins),
			cluster: true,
			clusterRadius: 40,
			clusterMaxZoom: 12
		});
	}
	map.addSource(plainSource, { type: 'geojson', data: drawn(pins.plain) });
	map.addSource(highlightSource, { type: 'geojson', data: drawn(pins.highlight, true) });

	const sources = singlePinSources(toneNames);
	for (const source of sources) addPinStack(map, source, primary, tones, false);
	for (const tone of clusterTones(toneNames)) {
		addClusterLayers(map, clusteredSource(tone), tones[tone] ?? primary);
	}
	for (const source of sources) addLabelLayer(map, source);
	addPinStack(map, highlightSource, primary, tones, true);
	addLabelLayer(map, highlightSource, true);
}

/** Show these pins (once the sources exist): each tone's clustered ones, plain ones, the highlighted one. */
export function setPins(map: MapLibreMap, pins: MapViewPinSets) {
	for (const [tone, tonePins] of Object.entries(pins.clustered)) {
		map.getSource<GeoJSONSource>(clusteredSource(tone))?.setData(drawn(tonePins));
	}
	map.getSource<GeoJSONSource>(plainSource)?.setData(drawn(pins.plain));
	map.getSource<GeoJSONSource>(highlightSource)?.setData(drawn(pins.highlight, true));
}

/** Recolor the pins, rings and numbered circles, e.g. after the color mode changes. */
export function setPinColors(map: MapLibreMap, primary: string, tones: Record<string, string>) {
	if (!map.getLayer(`${plainSource}-dot`)) return;
	const toneNames = Object.keys(tones);
	const main = colorExpression('tone', primary, tones);
	const innerRing = colorExpression('ring0', primary, tones);
	const outerRing = colorExpression('ring1', primary, tones);
	for (const source of [...singlePinSources(toneNames), highlightSource]) {
		map.setPaintProperty(`${source}-halo`, 'circle-stroke-color', main);
		map.setPaintProperty(`${source}-ring1`, 'circle-color', outerRing);
		map.setPaintProperty(`${source}-ring0`, 'circle-color', innerRing);
		map.setPaintProperty(`${source}-dot`, 'circle-color', main);
	}
	for (const tone of clusterTones(toneNames)) {
		const id = `${clusteredSource(tone)}-clusters`;
		if (map.getLayer(id)) map.setPaintProperty(id, 'circle-color', tones[tone] ?? primary);
	}
}

/** The one pin with this key, as its own collection (for the highlight), or none. */
export function highlightedPins(pins: MapViewPins, key: string | null | undefined): MapViewPins {
	const feature = key ? pins.features.find((pin) => pin.properties.key === key) : undefined;
	return {
		type: 'FeatureCollection',
		features: feature ? [feature as Feature<Point, MapViewPinProperties>] : []
	};
}

/** Zoom in far enough that a clicked numbered circle's pins come apart. */
export async function zoomIntoCluster(map: MapLibreMap, cluster: MapGeoJSONFeature) {
	const source = map.getSource<GeoJSONSource>(cluster.source);
	if (!source || cluster.geometry.type !== 'Point') return;
	const zoom = await source.getClusterExpansionZoom(cluster.properties.cluster_id);
	map.easeTo({ center: cluster.geometry.coordinates as [number, number], zoom });
}

/**
 * Turn the pin icons' SVGs (rendered hidden by MapView, white, `pinIconPixels` big, each in
 * an element with data-pin-icon="name") into images the map can draw, by name. An icon that
 * fails to load is left out: its pins show without it.
 */
export async function rasterizePinIcons(holder: HTMLElement): Promise<Record<string, ImageData>> {
	const holders = [...holder.querySelectorAll<HTMLElement>('[data-pin-icon]')];
	const loaded = await Promise.all(
		holders.map(async (element): Promise<[string, ImageData] | null> => {
			const svg = element.querySelector('svg');
			const name = element.dataset.pinIcon;
			const context = document.createElement('canvas').getContext('2d', {
				willReadFrequently: true
			});
			if (!svg || !name || !context) return null;
			try {
				const markup = new XMLSerializer().serializeToString(svg);
				const image = new Image();
				image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
				await image.decode();
				context.canvas.width = pinIconPixels;
				context.canvas.height = pinIconPixels;
				context.drawImage(image, 0, 0, pinIconPixels, pinIconPixels);
				return [name, context.getImageData(0, 0, pinIconPixels, pinIconPixels)];
			} catch (error) {
				console.error(`The map's "${name}" pin icon could not load:`, error);
				return null;
			}
		})
	);
	return Object.fromEntries(loaded.filter((entry) => entry !== null));
}

/**
 * A theme color (a CSS variable such as --primary, which may be oklch()) as plain rgb() for
 * MapLibre: the browser converts it by painting one pixel.
 */
export function themeColor(element: Element, variable: string): string {
	const value = getComputedStyle(element).getPropertyValue(variable).trim();
	const context = document.createElement('canvas').getContext('2d');
	if (!value || !context) return '#b45309';
	context.fillStyle = value;
	context.fillRect(0, 0, 1, 1);
	const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
	return `rgb(${red}, ${green}, ${blue})`;
}

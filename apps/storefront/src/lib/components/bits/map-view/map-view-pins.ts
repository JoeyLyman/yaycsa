import type { Feature, FeatureCollection, Point } from 'geojson';
import type {
	ExpressionSpecification,
	GeoJSONSource,
	Map as MapLibreMap,
	MapLayerMouseEvent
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
	 * Its color, by name: one of MapView's `pinTones` (e.g. "pickup"). Pins without one, or
	 * with a name `pinTones` doesn't have, use the theme's primary color.
	 */
	tone?: string;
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

/** Pins that group into numbered circles when close (Explore's list). */
const clusteredSource = 'map-view-pins';
/** Pins that never group (a business's activity, where every place should show). */
const plainSource = 'map-view-pins-plain';
/** The one pin being pointed at (a hovered card or row), drawn above everything. */
const highlightSource = 'map-view-pin-highlight';

/** A numbered circle standing for pins too close together to show apart. */
export const clusterLayer = 'map-view-pin-clusters';
const clusterCountLayer = 'map-view-pin-cluster-counts';

/** The layers that draw single pins (dots and labels), for both sources: clickable, hoverable. */
export const pinLayers = [
	'map-view-pin-dots',
	'map-view-pin-labels',
	'map-view-plain-pin-dots',
	'map-view-plain-pin-labels'
];
/** In both MapTiler's and OpenFreeMap's font sets. */
const labelFont = ['Noto Sans Regular'];

/** A pin's color: its tone's color, or the primary color. */
function colorExpression(primary: string, tones: Record<string, string>): ExpressionSpecification {
	const pairs = Object.entries(tones).flat();
	if (pairs.length === 0) return ['to-color', primary];
	// ['match', tone, 'pickup', color, 'buyer', color, …, fallback]; TypeScript can't type a
	// match with a variable number of cases, hence the cast.
	return [
		'match',
		['coalesce', ['get', 'tone'], ''],
		...pairs,
		primary
	] as unknown as ExpressionSpecification;
}

/** True for pins that aren't clusters. */
const notCluster: ExpressionSpecification = ['!', ['has', 'point_count']];

/** True for the emphasized pin (the open business). */
const isEmphasis: ExpressionSpecification = ['==', ['get', 'emphasis'], true];

/** The dot and label layers for one source's single pins. */
function addSinglePinLayers(
	map: MapLibreMap,
	source: string,
	ids: { ring: string; dot: string; label: string },
	color: ExpressionSpecification
) {
	// A ring around the emphasized pin, in its own color, with a gap.
	map.addLayer({
		id: ids.ring,
		type: 'circle',
		source,
		filter: ['all', notCluster, isEmphasis],
		paint: {
			'circle-color': 'rgba(0, 0, 0, 0)',
			'circle-radius': 16,
			'circle-stroke-color': color,
			'circle-stroke-width': 3
		}
	});
	map.addLayer({
		id: ids.dot,
		type: 'circle',
		source,
		filter: notCluster,
		paint: {
			'circle-color': color,
			'circle-radius': ['case', isEmphasis, 10, 7],
			'circle-stroke-color': '#ffffff',
			'circle-stroke-width': ['case', isEmphasis, 3, 2]
		}
	});
	map.addLayer({
		id: ids.label,
		type: 'symbol',
		source,
		filter: notCluster,
		layout: {
			'text-field': ['get', 'label'],
			'text-font': labelFont,
			'text-size': ['case', isEmphasis, 14, 12],
			'text-anchor': 'left',
			'text-offset': ['case', isEmphasis, ['literal', [1.4, 0]], ['literal', [0.9, 0]]],
			'text-max-width': 10,
			// A crowded label drops out; its pin stays. The emphasized pin's label is placed
			// first, so it wins over its neighbors.
			'text-optional': true,
			'symbol-sort-key': ['case', isEmphasis, 0, 1]
		},
		paint: {
			'text-color': '#ffffff',
			'text-halo-color': 'rgba(0, 0, 0, 0.75)',
			'text-halo-width': 1.5
		}
	});
}

/**
 * Add the pins' sources and layers on top of the map's style. Called each time a style
 * loads (switching styles drops them). Clustered pins closer than about 40px group into
 * numbered circles until zoom 13; plain pins never group.
 */
export function addPinLayers(
	map: MapLibreMap,
	pins: { clustered: MapViewPins; plain: MapViewPins; highlight: MapViewPins },
	primary: string,
	tones: Record<string, string>
) {
	if (map.getSource(clusteredSource)) return;
	const color = colorExpression(primary, tones);
	map.addSource(clusteredSource, {
		type: 'geojson',
		data: pins.clustered,
		cluster: true,
		clusterRadius: 40,
		clusterMaxZoom: 12
	});
	map.addSource(plainSource, { type: 'geojson', data: pins.plain });
	map.addSource(highlightSource, { type: 'geojson', data: pins.highlight });

	map.addLayer({
		id: clusterLayer,
		type: 'circle',
		source: clusteredSource,
		filter: ['has', 'point_count'],
		paint: {
			'circle-color': primary,
			'circle-radius': ['step', ['get', 'point_count'], 13, 10, 16, 30, 19],
			'circle-stroke-color': '#ffffff',
			'circle-stroke-width': 2
		}
	});
	map.addLayer({
		id: clusterCountLayer,
		type: 'symbol',
		source: clusteredSource,
		filter: ['has', 'point_count'],
		layout: {
			'text-field': ['get', 'point_count_abbreviated'],
			'text-font': labelFont,
			'text-size': 12,
			'text-allow-overlap': true
		},
		paint: { 'text-color': '#ffffff' }
	});
	addSinglePinLayers(
		map,
		clusteredSource,
		{ ring: 'map-view-pin-rings', dot: pinLayers[0], label: pinLayers[1] },
		color
	);
	addSinglePinLayers(
		map,
		plainSource,
		{ ring: 'map-view-plain-pin-rings', dot: pinLayers[2], label: pinLayers[3] },
		color
	);

	// The pointed-at pin: bigger, with a dark ring, its label always showing.
	map.addLayer({
		id: 'map-view-pin-highlight-dot',
		type: 'circle',
		source: highlightSource,
		paint: {
			'circle-color': color,
			'circle-radius': 11,
			'circle-stroke-color': '#111111',
			'circle-stroke-width': 3
		}
	});
	map.addLayer({
		id: 'map-view-pin-highlight-label',
		type: 'symbol',
		source: highlightSource,
		layout: {
			'text-field': ['get', 'label'],
			'text-font': labelFont,
			'text-size': 14,
			'text-anchor': 'left',
			'text-offset': [1.3, 0],
			'text-max-width': 12,
			'text-allow-overlap': true
		},
		paint: {
			'text-color': '#ffffff',
			'text-halo-color': 'rgba(0, 0, 0, 0.9)',
			'text-halo-width': 2
		}
	});
}

/** Show these pins (once the sources exist): clustered ones, plain ones, and the highlighted one. */
export function setPins(
	map: MapLibreMap,
	pins: { clustered: MapViewPins; plain: MapViewPins; highlight: MapViewPins }
) {
	map.getSource<GeoJSONSource>(clusteredSource)?.setData(pins.clustered);
	map.getSource<GeoJSONSource>(plainSource)?.setData(pins.plain);
	map.getSource<GeoJSONSource>(highlightSource)?.setData(pins.highlight);
}

/** Recolor the pins and clusters, e.g. after the color mode changes. */
export function setPinColors(map: MapLibreMap, primary: string, tones: Record<string, string>) {
	if (!map.getLayer(clusterLayer)) return;
	const color = colorExpression(primary, tones);
	map.setPaintProperty(clusterLayer, 'circle-color', primary);
	for (const id of ['map-view-pin-rings', 'map-view-plain-pin-rings']) {
		map.setPaintProperty(id, 'circle-stroke-color', color);
	}
	for (const id of [pinLayers[0], pinLayers[2], 'map-view-pin-highlight-dot']) {
		map.setPaintProperty(id, 'circle-color', color);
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

/** Zoom in far enough that a clicked cluster's pins come apart. */
export async function zoomIntoCluster(map: MapLibreMap, event: MapLayerMouseEvent) {
	const cluster = event.features?.[0];
	const source = map.getSource<GeoJSONSource>(clusteredSource);
	if (!cluster || !source || cluster.geometry.type !== 'Point') return;
	const zoom = await source.getClusterExpansionZoom(cluster.properties.cluster_id);
	map.easeTo({ center: cluster.geometry.coordinates as [number, number], zoom });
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

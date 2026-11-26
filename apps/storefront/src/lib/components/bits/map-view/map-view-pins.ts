import type { FeatureCollection, Point } from 'geojson';
import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent } from 'maplibre-gl';

/**
 * Points to mark on the map, in GeoJSON (the shape the API gives points in). Each has a
 * `label`, shown beside its pin.
 */
export type MapViewPins = FeatureCollection<Point, { label: string }>;

/** No pins. */
export const noPins: MapViewPins = { type: 'FeatureCollection', features: [] };

/**
 * What the map shows: its edges, in degrees, and its center as [longitude, latitude] (the
 * middle of the part you can see, which the start view is centered in).
 */
export type MapViewArea = {
	bounds: { west: number; south: number; east: number; north: number };
	center: [number, number];
};

/** The map's area now, kept within the globe's edges. */
export function viewArea(map: MapLibreMap): MapViewArea {
	const bounds = map.getBounds();
	const center = map.getCenter().wrap();
	return {
		bounds: {
			west: Math.max(-180, bounds.getWest()),
			south: Math.max(-90, bounds.getSouth()),
			east: Math.min(180, bounds.getEast()),
			north: Math.min(90, bounds.getNorth())
		},
		center: [center.lng, center.lat]
	};
}

const pinSource = 'map-view-pins';
/** A numbered circle standing for pins too close together to show apart. */
export const clusterLayer = 'map-view-pin-clusters';
const clusterCountLayer = 'map-view-pin-cluster-counts';
const pinLayer = 'map-view-pin-dots';
const pinLabelLayer = 'map-view-pin-labels';
/** In both MapTiler's and OpenFreeMap's font sets. */
const labelFont = ['Noto Sans Regular'];

/**
 * Add the pins' source and layers on top of the map's style. Called each time a style loads
 * (switching styles drops them). Pins closer than about 40px group into numbered circles
 * until zoom 13.
 */
export function addPinLayers(map: MapLibreMap, pins: MapViewPins, color: string) {
	if (map.getSource(pinSource)) return;
	map.addSource(pinSource, {
		type: 'geojson',
		data: pins,
		cluster: true,
		clusterRadius: 40,
		clusterMaxZoom: 12
	});
	map.addLayer({
		id: clusterLayer,
		type: 'circle',
		source: pinSource,
		filter: ['has', 'point_count'],
		paint: {
			'circle-color': color,
			'circle-radius': ['step', ['get', 'point_count'], 13, 10, 16, 30, 19],
			'circle-stroke-color': '#ffffff',
			'circle-stroke-width': 2
		}
	});
	map.addLayer({
		id: clusterCountLayer,
		type: 'symbol',
		source: pinSource,
		filter: ['has', 'point_count'],
		layout: {
			'text-field': ['get', 'point_count_abbreviated'],
			'text-font': labelFont,
			'text-size': 12,
			'text-allow-overlap': true
		},
		paint: { 'text-color': '#ffffff' }
	});
	map.addLayer({
		id: pinLayer,
		type: 'circle',
		source: pinSource,
		filter: ['!', ['has', 'point_count']],
		paint: {
			'circle-color': color,
			'circle-radius': 7,
			'circle-stroke-color': '#ffffff',
			'circle-stroke-width': 2
		}
	});
	map.addLayer({
		id: pinLabelLayer,
		type: 'symbol',
		source: pinSource,
		filter: ['!', ['has', 'point_count']],
		layout: {
			'text-field': ['get', 'label'],
			'text-font': labelFont,
			'text-size': 12,
			'text-anchor': 'left',
			'text-offset': [0.9, 0],
			'text-max-width': 10,
			// A crowded label drops out; its pin stays.
			'text-optional': true
		},
		paint: {
			'text-color': '#ffffff',
			'text-halo-color': 'rgba(0, 0, 0, 0.75)',
			'text-halo-width': 1.5
		}
	});
}

/** Show these pins (once the pins' source exists). */
export function setPins(map: MapLibreMap, pins: MapViewPins) {
	map.getSource<GeoJSONSource>(pinSource)?.setData(pins);
}

/** Recolor the pins and clusters, e.g. after the color mode changes. */
export function setPinColor(map: MapLibreMap, color: string) {
	if (!map.getLayer(pinLayer)) return;
	map.setPaintProperty(pinLayer, 'circle-color', color);
	map.setPaintProperty(clusterLayer, 'circle-color', color);
}

/** Zoom in far enough that a clicked cluster's pins come apart. */
export async function zoomIntoCluster(map: MapLibreMap, event: MapLayerMouseEvent) {
	const cluster = event.features?.[0];
	const source = map.getSource<GeoJSONSource>(pinSource);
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

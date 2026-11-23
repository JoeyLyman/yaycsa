import type { SourceSpecification, StyleSpecification } from 'maplibre-gl';

/**
 * One map look: the URL of a MapLibre style document, plus an optional change made to the
 * style after it loads and before the map draws it (e.g. to put satellite imagery under it).
 */
export type MapViewStyle = {
	url: string;
	transform?: (style: StyleSpecification) => StyleSpecification;
	/**
	 * A logo the map's provider requires on the map (MapTiler's free plan), shown in the
	 * bottom-left corner and linking to the provider. Separate from the © credit, which
	 * MapLibre shows for every look.
	 */
	logo?: { href: string; imageUrl: string; label: string };
};

/** A map look for each color mode. Use the same look for both when it has no dark version. */
export type MapViewStyles = {
	light: MapViewStyle;
	dark: MapViewStyle;
};

/**
 * OpenFreeMap's hosted styles: free, no account, no key, OpenStreetMap data. For building
 * only: self-hosted Protomaps replaces it before launch
 * (apps/docs/library/yaycsa/features/maps.md, "Tiles").
 */
const openFreeMapLiberty = 'https://tiles.openfreemap.org/styles/liberty';
const openFreeMapDark = 'https://tiles.openfreemap.org/styles/dark';

/** Street maps: OpenFreeMap's "liberty" (light) and "dark". */
export const openFreeMapStyles: MapViewStyles = {
	light: { url: openFreeMapLiberty },
	dark: { url: openFreeMapDark }
};

/**
 * Aerial imagery from the USGS (The National Map): public domain, free, no account or key,
 * US only. Its fast cached tiles stop at zoom 16 (about 2.4 m per pixel); closer in, MapLibre
 * enlarges the zoom-16 tiles, so it gets soft. (USGS's sharper NAIP imagery is only rendered
 * on request, which took 17–30 s per tile in testing: too slow for a map.)
 */
const usgsImagery: SourceSpecification = {
	type: 'raster',
	tiles: [
		'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'
	],
	tileSize: 256,
	maxzoom: 16,
	attribution:
		'Imagery <a href="https://www.usgs.gov/programs/national-geospatial-program/national-map" target="_blank" rel="noopener">USGS The National Map</a>'
};

/**
 * Which parts of the street map stay on top of the imagery, by OpenMapTiles layer: roads and
 * rail, boundaries, and the names of roads, places and water. The rest (land cover, water
 * fills, buildings, points of interest) is dropped: the imagery shows it, or our own pins
 * replace it.
 */
const overlaySourceLayers = new Set([
	'transportation',
	'transportation_name',
	'boundary',
	'place',
	'water_name'
]);

/** Turn OpenFreeMap's street style into a hybrid: imagery underneath, roads and names on top. */
function toHybrid(style: StyleSpecification): StyleSpecification {
	const overlay = style.layers.filter(
		(layer) =>
			'source-layer' in layer &&
			overlaySourceLayers.has(layer['source-layer'] ?? '') &&
			layer.type !== 'fill' &&
			!layer.id.includes('one_way')
	);
	return {
		...style,
		sources: { ...style.sources, imagery: usgsImagery },
		layers: [
			// Dark green-gray under the imagery, so missing tiles don't flash white.
			{ id: 'imagery-background', type: 'background', paint: { 'background-color': '#262b22' } },
			{ id: 'imagery', type: 'raster', source: 'imagery' },
			...overlay
		]
	};
}

/**
 * Satellite with roads and place names ("hybrid"), free: USGS imagery under OpenFreeMap's
 * roads and names. The same in light and dark mode: aerial imagery has no dark version. The
 * fallback when there's no MapTiler key (mapTilerHybridStyles looks better).
 */
const usgsHybrid: MapViewStyle = { url: openFreeMapLiberty, transform: toHybrid };
export const usgsHybridStyles: MapViewStyles = { light: usgsHybrid, dark: usgsHybrid };

/**
 * MapTiler's "hybrid": sharp satellite imagery (to about zoom 20) with roads and names drawn
 * for imagery. Same in light and dark mode. Needs a MapTiler key; the free plan is for
 * building only (non-commercial) and must show MapTiler's logo, so it comes with it. A paid
 * plan, or another source, before YAYCSA makes money
 * (apps/docs/library/yaycsa/features/maps.md, "Tiles").
 */
export function mapTilerHybridStyles(key: string): MapViewStyles {
	const hybrid: MapViewStyle = {
		url: `https://api.maptiler.com/maps/hybrid/style.json?key=${encodeURIComponent(key)}`,
		logo: {
			href: 'https://www.maptiler.com',
			imageUrl: 'https://api.maptiler.com/resources/logo.svg',
			label: 'MapTiler'
		}
	};
	return { light: hybrid, dark: hybrid };
}

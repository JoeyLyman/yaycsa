/** A map's look for each color mode: URLs of MapLibre style documents. */
export type MapViewStyles = {
	light: string;
	dark: string;
};

/**
 * OpenFreeMap's hosted styles: free, no account, no key, OpenStreetMap data.
 * For building only: self-hosted Protomaps replaces it before launch
 * (apps/docs/library/yaycsa/features/maps.md, "Tiles").
 */
export const openFreeMapStyles: MapViewStyles = {
	light: 'https://tiles.openfreemap.org/styles/liberty',
	dark: 'https://tiles.openfreemap.org/styles/dark'
};

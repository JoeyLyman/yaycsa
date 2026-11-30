/**
 * Distances on the globe, for Explore, on the server (sorting, card distances) and in the
 * browser (a pickup's distance from where you're looking on the map). Coordinates are
 * GeoJSON's [longitude, latitude].
 */

/** Distance between two points on the globe, in meters (haversine; close enough for sorting). */
export function metersBetween(a: [number, number], b: [number, number]): number {
	const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
	const [lon1, lat1] = a.map(toRadians);
	const [lon2, lat2] = b.map(toRadians);
	const h =
		Math.sin((lat2 - lat1) / 2) ** 2 +
		Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2;
	return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

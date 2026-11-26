/**
 * The pins an open sheet puts on Explore's map (design/explore.md, "Opening a business"):
 * the business (or place) itself, bigger with a ring, and its activity, every other pin gone.
 */
import type { Feature, Point } from 'geojson';
import type { ExploreBusinessDetail, ExploreLocationDetail } from '#lib/api/shop/explore-types.ts';
import type { MapViewPinProperties, MapViewPins } from '#lib/components/bits/map-view/index.ts';

/**
 * The sheets' pin colors, as theme CSS variables (layout.css), for MapView's `pinTones`:
 * - pickup: the business's pickup spots (farmstand, markets, CSA spots);
 * - buyer: the businesses that buy from it (where to find its food);
 * - seller: the businesses it buys from, or that sell at a place.
 */
export const sheetPinTones = {
	pickup: '--pin-pickup',
	buyer: '--pin-buyer',
	seller: '--pin-seller'
} as const;

export type SheetPinTone = keyof typeof sheetPinTones;

/** A pin's key for a business, as the map reports it: "business:coquine". */
export function businessPinKey(slug: string): string {
	return `business:${slug}`;
}

/** A pin's key for a place: "location:psu-farmers-market". */
export function locationPinKey(key: string): string {
	return `location:${key}`;
}

/** What a sheet puts on the map: its pins, and the points to fit into view. */
export type SheetPins = { pins: MapViewPins; points: [number, number][] };

/** Collects pins, skipping a second pin with the same key or at the same spot as the first. */
function collector() {
	const features: Feature<Point, MapViewPinProperties>[] = [];
	const keys = new Set<string>();
	const spots = new Set<string>();
	return {
		add(point: [number, number] | null, properties: MapViewPinProperties & { key: string }) {
			const spot = point?.join(',');
			if (!point || !spot || keys.has(properties.key) || spots.has(spot)) return;
			keys.add(properties.key);
			spots.add(spot);
			features.push({
				type: 'Feature',
				geometry: { type: 'Point', coordinates: point },
				properties
			});
		},
		done(): SheetPins {
			return {
				pins: { type: 'FeatureCollection', features },
				points: features.map((feature) => feature.geometry.coordinates as [number, number])
			};
		}
	};
}

/**
 * A business's pins: itself, its pickup spots, the businesses that buy from it and the ones
 * it buys from. Fitting all of them shows its whole activity (Joe, 2026-11-26).
 */
export function businessPins(detail: ExploreBusinessDetail): SheetPins {
	const pins = collector();
	pins.add(detail.point, { key: businessPinKey(detail.slug), label: detail.name, emphasis: true });
	for (const pickup of detail.pickups) {
		pins.add(pickup.point, { key: locationPinKey(pickup.key), label: pickup.name, tone: 'pickup' });
	}
	for (const buyer of detail.buyers) {
		pins.add(buyer.point, { key: businessPinKey(buyer.slug), label: buyer.name, tone: 'buyer' });
	}
	for (const seller of detail.sellers) {
		pins.add(seller.point, {
			key: businessPinKey(seller.slug),
			label: seller.name,
			tone: 'seller'
		});
	}
	return pins.done();
}

/** A place's pins: itself, and the businesses with a pickup there. */
export function placePins(detail: ExploreLocationDetail): SheetPins {
	const pins = collector();
	pins.add(detail.point, {
		key: locationPinKey(detail.key),
		label: detail.name,
		tone: 'pickup',
		emphasis: true
	});
	for (const seller of detail.sellersHere) {
		pins.add(seller.point, {
			key: businessPinKey(seller.slug),
			label: seller.name,
			tone: 'seller'
		});
	}
	return pins.done();
}

/**
 * Explore's pins (Joe, 2026-12-01): every business is a round pin in its kind's color with
 * its kind's icon inside (the same icons as the cards' kinds), and a ring for each other kind
 * it is. Markets and pickup spots are stone gray with their own icon.
 *
 * The list's pins are every business on the map. An open sheet's pins (design/explore.md,
 * "Opening a business") are the business (or place) itself, bigger with a ring, and its
 * activity, every other pin gone.
 */
import BowlFoodIcon from 'phosphor-svelte/lib/BowlFoodIcon';
import GrainsIcon from 'phosphor-svelte/lib/GrainsIcon';
import MapPinIcon from 'phosphor-svelte/lib/MapPinIcon';
import StorefrontIcon from 'phosphor-svelte/lib/StorefrontIcon';
import TentIcon from 'phosphor-svelte/lib/TentIcon';
import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
import type { Feature, Point } from 'geojson';
import type {
	BusinessKind,
	ExploreBusiness,
	ExploreBusinessDetail,
	ExploreLocationDetail,
	LocationKind
} from '#lib/api/shop/explore-types.ts';
import type { MapViewPinProperties, MapViewPins } from '#lib/components/bits/map-view/index.ts';
import type { BusinessSheetFilters } from './explore-sheets-filters.svelte.ts';
import { offersOf, type SheetOffer } from './explore-sheets-offers.ts';

/**
 * Explore's pin colors, as theme CSS variables (layout.css), for MapView's `pinTones`
 * (Joe, 2026-12-01): emerald for farms, amber for restaurants, indigo for stores and
 * distributors, stone gray for markets and pickup spots. They're the kinds' colors
 * (--kind-…), the same ones the icon before each kind's word uses (Joe, 2026-12-16).
 */
export const explorePinTones = {
	farm: '--kind-farm',
	restaurant: '--kind-restaurant',
	store: '--kind-store',
	place: '--kind-place'
} as const;

export type ExplorePinTone = keyof typeof explorePinTones;

/**
 * Explore's pin icons, for MapView's `pinIcons`: each kind of business's icon from its card
 * (wheat, a bowl of food, a storefront, a truck), and a tent for a farmers market and a pin
 * for a pickup spot, like their cards.
 */
export const explorePinIcons = {
	farm: GrainsIcon,
	restaurant: BowlFoodIcon,
	store: StorefrontIcon,
	distributor: TruckIcon,
	market: TentIcon,
	pickup: MapPinIcon
} as const;

type ExplorePinIcon = keyof typeof explorePinIcons;

/** Each kind of business's pin color and icon. Distributors share the stores' indigo. */
const kindLooks: Record<BusinessKind, { tone: ExplorePinTone; icon: ExplorePinIcon }> = {
	farm: { tone: 'farm', icon: 'farm' },
	restaurant: { tone: 'restaurant', icon: 'restaurant' },
	store: { tone: 'store', icon: 'store' },
	distributor: { tone: 'store', icon: 'distributor' }
};

/** Which kind picks a business's pin color and icon when it's several: farm, then restaurant, then store. */
const kindPriority: BusinessKind[] = ['farm', 'restaurant', 'store', 'distributor'];

/** The color of a group of businesses of this kind (the dot by a sheet's group label). */
export function kindPinTone(kind: BusinessKind): ExplorePinTone {
	return kindLooks[kind].tone;
}

/**
 * A business's pin look: the first of its kinds (farm, restaurant, store, distributor) picks
 * the color and the icon; each other kind with another color adds a ring, in the same order.
 * So a farm that's also a restaurant and a store is emerald with wheat inside, an amber ring
 * and an indigo ring; a restaurant that's also a store is amber with an indigo ring. A
 * business that hasn't said what it is gets the plain primary-colored pin.
 */
export function businessPinLook(
	kinds: BusinessKind[]
): Pick<MapViewPinProperties, 'tone' | 'icon' | 'rings'> {
	const [first, ...others] = kindPriority.filter((kind) => kinds.includes(kind));
	if (!first) return {};
	const { tone, icon } = kindLooks[first];
	const rings = [...new Set(others.map((kind) => kindLooks[kind].tone))].filter(
		(ringTone) => ringTone !== tone
	);
	return { tone, icon, ...(rings.length > 0 ? { rings } : {}) };
}

/**
 * A market's or pickup spot's pin look: stone gray, with its sort's icon (a tent for a
 * farmers market, a pin for a pickup spot; a business's own place shows its kind's icon).
 */
function placePinLook(kind: LocationKind): Pick<MapViewPinProperties, 'tone' | 'icon'> {
	const icons: Record<LocationKind, ExplorePinIcon> = {
		farmers_market: 'market',
		pickup_spot: 'pickup',
		farmstand: 'store',
		farm: 'farm',
		restaurant: 'restaurant',
		store: 'store',
		distributor: 'distributor'
	};
	return { tone: 'place', icon: icons[kind] };
}

/** A pin's key for a business, as the map reports it: "business:coquine". */
export function businessPinKey(slug: string): string {
	return `business:${slug}`;
}

/** A pin's key for a place: "location:psu-farmers-market". */
export function locationPinKey(key: string): string {
	return `location:${key}`;
}

/** The list's pins: every business on the map, by kind. */
export function listPins(businesses: ExploreBusiness[]): MapViewPins {
	return {
		type: 'FeatureCollection',
		features: businesses.map((business) => ({
			type: 'Feature',
			geometry: { type: 'Point', coordinates: business.point },
			properties: {
				label: business.name,
				key: businessPinKey(business.slug),
				...businessPinLook(business.businessKinds)
			}
		}))
	};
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
 * it buys from. Fitting all of them shows its whole activity (Joe, 2026-11-26). With its
 * page's checkboxes (`filters`), only what's ticked (Joe, 2026-12-14): an unticked kind of
 * offer drops its pickup spots, an unticked kind of buyer or seller drops those businesses.
 */
export function businessPins(
	detail: ExploreBusinessDetail,
	filters?: BusinessSheetFilters
): SheetPins {
	const pins = collector();
	pins.add(detail.point, {
		key: businessPinKey(detail.slug),
		label: detail.name,
		emphasis: true,
		...businessPinLook(detail.businessKinds)
	});
	const pickups = filters
		? offersOf(detail).flatMap((offer) =>
				offer.kind === 'pickup' && filters.showsOffer(offer) ? [offer.pickup] : []
			)
		: detail.pickups;
	for (const pickup of pickups) {
		pins.add(pickup.point, {
			key: locationPinKey(pickup.key),
			label: pickup.name,
			...placePinLook(pickup.locationKind)
		});
	}
	const traders = [
		...detail.buyers.filter((buyer) => !filters || filters.showsBuyer(buyer)),
		...detail.sellers.filter((seller) => !filters || filters.showsSeller(seller))
	];
	for (const trader of traders) {
		pins.add(trader.point, {
			key: businessPinKey(trader.slug),
			label: trader.name,
			...businessPinLook(trader.businessKinds)
		});
	}
	return pins.done();
}

/**
 * An offer's pins (Joe, 2026-12-01): a pickup's place, bigger with a ring, and the business,
 * with the map moving to the place. A delivery has no place of its own, so the business's
 * pins stay (as its page's checkboxes leave them) and the map stays where it is (no points
 * to fit).
 */
export function offerPins(
	detail: ExploreBusinessDetail,
	offer: SheetOffer,
	filters?: BusinessSheetFilters
): SheetPins {
	if (offer.kind === 'delivery') {
		return { pins: businessPins(detail, filters).pins, points: [] };
	}
	const { pickup } = offer;
	const pins = collector();
	pins.add(pickup.point, {
		key: locationPinKey(pickup.key),
		label: pickup.name,
		emphasis: true,
		...placePinLook(pickup.locationKind)
	});
	pins.add(detail.point, {
		key: businessPinKey(detail.slug),
		label: detail.name,
		...businessPinLook(detail.businessKinds)
	});
	return { pins: pins.done().pins, points: [pickup.point] };
}

/** A place's pins: itself, and the businesses with a pickup there. */
export function placePins(detail: ExploreLocationDetail): SheetPins {
	const pins = collector();
	pins.add(detail.point, {
		key: locationPinKey(detail.key),
		label: detail.name,
		emphasis: true,
		...placePinLook(detail.locationKind)
	});
	for (const seller of detail.sellersHere) {
		pins.add(seller.point, {
			key: businessPinKey(seller.slug),
			label: seller.name,
			...businessPinLook(seller.businessKinds)
		});
	}
	return pins.done();
}

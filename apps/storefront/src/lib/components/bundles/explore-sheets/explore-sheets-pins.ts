/**
 * Explore's pins (Joe, 2026-12-01): every business is a round pin in its kind's color with
 * its kind's icon inside (the same icons as the cards' kinds), and a ring for each other kind
 * it is. Markets and pickup spots are stone gray with their own icon.
 *
 * The list's pins are every business on the map. An open sheet's pins (design/explore.md,
 * "Opening a business") are the business (or place) itself, bigger with a ring, and its
 * activity (a business's for the tab showing on its page), every other pin gone.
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
import { optionKey, type SheetOffer } from './explore-sheets-offers.ts';

/**
 * Explore's pin colors, as theme CSS variables (layout.css), for MapView's `pinTones`
 * (Joe, 2026-12-01): emerald for farms, amber for restaurants, indigo for stores, pink for
 * distributors (Joe, 2026-12-19), stone gray for markets and pickup spots. They're the kinds'
 * colors (--kind-…), the same ones the icon before each kind's word uses (Joe, 2026-12-16).
 */
export const explorePinTones = {
	farm: '--kind-farm',
	restaurant: '--kind-restaurant',
	store: '--kind-store',
	distributor: '--kind-distributor',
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

/** Each kind of business's pin color and icon, each kind its own color. */
const kindLooks: Record<BusinessKind, { tone: ExplorePinTone; icon: ExplorePinIcon }> = {
	farm: { tone: 'farm', icon: 'farm' },
	restaurant: { tone: 'restaurant', icon: 'restaurant' },
	store: { tone: 'store', icon: 'store' },
	distributor: { tone: 'distributor', icon: 'distributor' }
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
 * A business's pins: itself, and the pins of the tab showing on its page (Joe, 2026-12-18):
 * - Offers: its offers' pickup spots and on-site places;
 * - Sales: the businesses that buy from it;
 * - Purchases: the businesses it buys from;
 * - Photos and About: all of those (photos have no place of their own yet), its whole
 *   activity (Joe, 2026-11-26).
 * Only what's ticked in each tab's checkboxes (Joe, 2026-12-14): unticking "order pickup" or
 * "on-site menu" drops those places (each by its own kind, even when its offer's card stays
 * for another kind), an unticked kind of buyer or seller drops those businesses. Without
 * `filters`, all of its pins.
 */
export function businessPins(
	detail: ExploreBusinessDetail,
	filters?: BusinessSheetFilters
): SheetPins {
	/** The tab showing; Photos (all of its pins) without filters. */
	const tab = filters ? filters.shownTab(detail) : 'photos';
	/** True when the tab showing has nothing of its own to pin: all of its pins show. */
	const everything = tab === 'photos' || tab === 'about';
	const pins = collector();
	pins.add(detail.point, {
		key: businessPinKey(detail.slug),
		label: detail.name,
		emphasis: true,
		...businessPinLook(detail.businessKinds)
	});
	const options =
		tab === 'offers' || everything ? detail.offers.flatMap((offer) => offer.options) : [];
	for (const option of options) {
		if (option.kind !== 'pickup' || (filters && !filters.showsOption(option))) continue;
		pins.add(option.place.point, {
			key: locationPinKey(option.place.key),
			label: option.place.name,
			...placePinLook(option.place.locationKind)
		});
	}
	const traders = [
		...(tab === 'sales' || everything ? detail.buyers : []).filter(
			(buyer) => !filters || filters.showsBuyer(buyer)
		),
		...(tab === 'purchases' || everything ? detail.sellers : []).filter(
			(seller) => !filters || filters.showsSeller(seller)
		)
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
 * An offer's pins (Joe, 2026-12-01; several ways per offer, 2026-12-16): every place it can
 * be picked up or bought on-site at, and the business. The map moves to fit those places.
 * The way picked on its sheet (`chosenKey`, see optionKey), when it's at a place, is bigger
 * with a ring. An offer that's only delivered has no place of its own, so the business's
 * pins stay (as its page's tab and checkboxes leave them) and the map stays where it is (no
 * points to fit).
 */
export function offerPins(
	detail: ExploreBusinessDetail,
	offer: SheetOffer,
	filters?: BusinessSheetFilters,
	chosenKey?: string | null
): SheetPins {
	const pickups = offer.options.filter((option) => option.kind === 'pickup');
	if (pickups.length === 0) {
		return { pins: businessPins(detail, filters).pins, points: [] };
	}
	const pins = collector();
	for (const pickup of pickups) {
		pins.add(pickup.place.point, {
			key: locationPinKey(pickup.place.key),
			label: pickup.place.name,
			...(optionKey(pickup) === chosenKey ? { emphasis: true } : {}),
			...placePinLook(pickup.place.locationKind)
		});
	}
	const places = pins.done().points;
	pins.add(detail.point, {
		key: businessPinKey(detail.slug),
		label: detail.name,
		...businessPinLook(detail.businessKinds)
	});
	return { pins: pins.done().pins, points: places };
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

/**
 * A business's offers on its sheet (Joe, 2026-12-01): its pickups and deliveries as one
 * list of cards on the Offers tab, each with a button that opens the offer's own sheet on
 * top: "order for pickup" / "order for delivery" when it can be ordered on yaycsa, "on-site
 * only – see menu" when it's menu-only (bought in person). The offer's sheet is a stand-in
 * for now; it becomes the order sheet (design/flows.md, 3b) or the menu.
 */
import type { ExploreBusinessDetail, ExploreDelivery } from '#lib/api/shop/explore-types.ts';

/** A pickup on a business's sheet: the place it's at, its name and when it's open. */
export type ExploreSheetsPickup = ExploreBusinessDetail['pickups'][number];

/** One of a business's offers: a pickup at a place, or a delivery. */
export type SheetOffer =
	| {
			kind: 'pickup';
			key: string;
			name: string;
			ordersOnline: boolean;
			pickup: ExploreSheetsPickup;
	  }
	| {
			kind: 'delivery';
			key: string;
			name: string;
			ordersOnline: boolean;
			delivery: ExploreDelivery;
	  };

/**
 * An offer's key within its business: its kind and name ("pickup:PSU market pickup"). A
 * seller names each of its options differently, so the pair is unique.
 */
function offerKey(kind: SheetOffer['kind'], name: string): string {
	return `${kind}:${name}`;
}

/** A business's offers: its pickups, then its deliveries, as the Offers tab lists them. */
export function offersOf(detail: ExploreBusinessDetail): SheetOffer[] {
	return [
		...detail.pickups.map((pickup): SheetOffer => ({
			kind: 'pickup',
			key: offerKey('pickup', pickup.optionName),
			name: pickup.optionName,
			ordersOnline: pickup.ordersOnline,
			pickup
		})),
		...detail.deliveries.map((delivery): SheetOffer => ({
			kind: 'delivery',
			key: offerKey('delivery', delivery.name),
			name: delivery.name,
			ordersOnline: delivery.ordersOnline,
			delivery
		}))
	];
}

/** The offer with this key, or undefined if the business has no such offer. */
export function findOffer(detail: ExploreBusinessDetail, key: string) {
	return offersOf(detail).find((offer) => offer.key === key);
}

/**
 * An offer sheet's id in the sheet stack: the business's slug, a slash, then the offer's
 * key ("gathering-together-farm/pickup:PSU market pickup"). Slugs have no slash, so the
 * first one splits them.
 */
export function offerSheetId(slug: string, key: string): string {
	return `${slug}/${key}`;
}

/** The business's slug and the offer's key from an offer sheet's id. */
export function readOfferSheetId(id: string): { slug: string; key: string } {
	const slash = id.indexOf('/');
	return { slug: id.slice(0, slash), key: id.slice(slash + 1) };
}

/**
 * The offer's button: "order for pickup", "order for delivery", or "on-site only – see menu"
 * for a menu-only offer (Joe, 2026-12-14).
 */
export function offerActionText(offer: SheetOffer): string {
	if (!offer.ordersOnline) return 'On-site only – see menu';
	return offer.kind === 'pickup' ? 'Order for pickup' : 'Order for delivery';
}

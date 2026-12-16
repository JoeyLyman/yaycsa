/**
 * The checkboxes under a business page's tabs (Joe, 2026-12-01/14), all ticked to start,
 * each tab its own:
 * - Offers: "order pickup", "order delivery" and "on-site options" (menu-only offers);
 * - Sales and Purchases: "farms", "restaurants", "stores", "distributors", by the kind each
 *   business is listed under.
 * The map's pins follow them (Joe, 2026-12-14): what's unticked loses its pins as well as its
 * cards. So the Explore layout keeps one BusinessSheetFilters per business: the sheet ticks
 * it, and the pins (explore-sheets-pins.ts) read it.
 */
import type { BusinessKind } from '#lib/api/shop/explore-types.ts';
import type { SheetOffer } from './explore-sheets-offers.ts';

/** The Offers tab's boxes: ordering for pickup, ordering for delivery, and on-site only. */
export type OfferBox = 'order-pickup' | 'order-delivery' | 'on-site';

/** The Offers tab's checkboxes, in order. */
export const offerBoxes: readonly { value: OfferBox; label: string }[] = [
	{ value: 'order-pickup', label: 'Order pickup' },
	{ value: 'order-delivery', label: 'Order delivery' },
	{ value: 'on-site', label: 'On-site options' }
];

/**
 * The Sales and Purchases tabs' checkboxes: the kinds of business, in the order a card lists
 * them ("farm · restaurant · store").
 */
export const businessKindBoxes: readonly { value: BusinessKind; label: string }[] = [
	{ value: 'farm', label: 'Farms' },
	{ value: 'restaurant', label: 'Restaurants' },
	{ value: 'store', label: 'Stores' },
	{ value: 'distributor', label: 'Distributors' }
];

/**
 * Which Offers box an offer falls under: a menu-only offer is on-site only (you come by and
 * buy in person); the rest can be ordered, for pickup or for delivery.
 */
export function offerBoxOf(offer: SheetOffer): OfferBox {
	if (!offer.ordersOnline) return 'on-site';
	return offer.kind === 'pickup' ? 'order-pickup' : 'order-delivery';
}

/** One business page's ticked boxes. */
export class BusinessSheetFilters {
	/** The Offers tab's ticked boxes: all three to start. */
	offers = $state<OfferBox[]>(offerBoxes.map((box) => box.value));

	/** The Sales tab's ticked kinds of buyer: all to start. */
	buyers = $state<BusinessKind[]>(businessKindBoxes.map((box) => box.value));

	/** The Purchases tab's ticked kinds of seller: all to start. */
	sellers = $state<BusinessKind[]>(businessKindBoxes.map((box) => box.value));

	/** True when this offer's box is ticked. */
	showsOffer(offer: SheetOffer): boolean {
		return this.offers.includes(offerBoxOf(offer));
	}

	/** True when this buyer's kind (the one it's listed under) is ticked on Sales. */
	showsBuyer(buyer: { groupKind: BusinessKind }): boolean {
		return this.buyers.includes(buyer.groupKind);
	}

	/** True when this seller's kind (the one it's listed under) is ticked on Purchases. */
	showsSeller(seller: { groupKind: BusinessKind }): boolean {
		return this.sellers.includes(seller.groupKind);
	}
}

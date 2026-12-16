/**
 * The checkboxes under a business page's tabs (Joe, 2026-12-01/14), all ticked to start,
 * each tab its own:
 * - Offers: "order pickup", "order delivery" and "on-site menu" (menu-only offers; was
 *   "on-site options"), worded like the offer cards' buttons (Joe, 2026-12-16);
 * - Sales and Purchases: "farms", "restaurants", "stores", "distributors" (by the kind each
 *   business is listed under) and "people".
 * The map's pins follow them (Joe, 2026-12-14): what's unticked loses its pins as well as its
 * cards. So the Explore layout keeps one BusinessSheetFilters per business: the sheet ticks
 * it, and the pins (explore-sheets-pins.ts) read it.
 */
import BasketIcon from 'phosphor-svelte/lib/BasketIcon';
import MapPinIcon from 'phosphor-svelte/lib/MapPinIcon';
import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
import type { Component } from 'svelte';
import type { GroupKind } from '#lib/api/shop/explore-types.ts';
import type { SheetOffer } from './explore-sheets-offers.ts';

/** The Offers tab's boxes: ordering for pickup, ordering for delivery, and on-site only. */
export type OfferBox = 'order-pickup' | 'order-delivery' | 'on-site';

/**
 * Each kind of offer's color and icon (Joe, 2026-12-16), so its offer cards and its
 * checkbox match:
 * - `icon`: a pin for pickup, a truck for delivery, a basket for on-site (come by and buy),
 *   on the card's second line and at the start of its button;
 * - `button`: the button's color, the primary amber for pickup, gold for delivery
 *   (--delivery), brown for on-site (--on-site), running brown, amber, gold;
 * - `box`: the checkbox's edge, and its fill when ticked, in the same color.
 */
export const offerBoxLooks: Record<OfferBox, { icon: Component; button: string; box: string }> = {
	'order-pickup': { icon: MapPinIcon, button: '', box: 'border-primary/70' },
	'order-delivery': {
		icon: TruckIcon,
		button: 'bg-delivery text-delivery-foreground hover:bg-delivery/80',
		box: 'border-delivery data-checked:border-delivery data-checked:bg-delivery data-checked:text-delivery-foreground dark:data-checked:bg-delivery'
	},
	'on-site': {
		icon: BasketIcon,
		button: 'bg-on-site text-on-site-foreground hover:bg-on-site/80',
		box: 'border-on-site/70 data-checked:border-on-site data-checked:bg-on-site data-checked:text-on-site-foreground dark:data-checked:bg-on-site'
	}
};

/** The Offers tab's checkboxes, in order, each in its offers' color. */
export const offerBoxes: readonly { value: OfferBox; label: string; class: string }[] = [
	{ value: 'order-pickup', label: 'Order pickup', class: offerBoxLooks['order-pickup'].box },
	{ value: 'order-delivery', label: 'Order delivery', class: offerBoxLooks['order-delivery'].box },
	{ value: 'on-site', label: 'On-site menu', class: offerBoxLooks['on-site'].box }
];

/**
 * The Sales and Purchases tabs' checkboxes: the kinds of business, in the order a card lists
 * them ("farm · restaurant · store"), then people (Joe, 2026-12-16: people who bought from
 * or sold to it, with their reviews).
 */
export const groupBoxes: readonly { value: GroupKind; label: string }[] = [
	{ value: 'farm', label: 'Farms' },
	{ value: 'restaurant', label: 'Restaurants' },
	{ value: 'store', label: 'Stores' },
	{ value: 'distributor', label: 'Distributors' },
	{ value: 'person', label: 'People' }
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

	/** The Sales tab's ticked groups of buyer (kinds of business, and people): all to start. */
	buyers = $state<GroupKind[]>(groupBoxes.map((box) => box.value));

	/** The Purchases tab's ticked groups of seller: all to start. */
	sellers = $state<GroupKind[]>(groupBoxes.map((box) => box.value));

	/** True when this offer's box is ticked. */
	showsOffer(offer: SheetOffer): boolean {
		return this.offers.includes(offerBoxOf(offer));
	}

	/** True when this buyer's group (the kind it's listed under, or people) is ticked on Sales. */
	showsBuyer(buyer: { groupKind: GroupKind }): boolean {
		return this.buyers.includes(buyer.groupKind);
	}

	/** True when this seller's group is ticked on Purchases. */
	showsSeller(seller: { groupKind: GroupKind }): boolean {
		return this.sellers.includes(seller.groupKind);
	}
}

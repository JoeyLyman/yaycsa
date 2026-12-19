/**
 * The checkboxes under a business page's tabs (Joe, 2026-12-01/14), all ticked to start,
 * each tab its own:
 * - Offers: "order delivery", "order pickup" and "on-site menu" (the kinds of way to get an
 *   offer, delivery first, Joe 2026-12-16). An offer shows while any kind it can be had by
 *   is ticked;
 * - Sales and Purchases: "farms", "restaurants", "stores", "distributors" (by the kind each
 *   business is listed under) and "people";
 * - Photos: "business", "offers", "reviews", "wholesale reviews" (where each photo comes
 *   from, Joe 2026-12-16; short names, 2026-12-18).
 * Every tab shows all its boxes, even one that would count 0: that one shows 0, unticked and
 * disabled (Joe, 2026-12-18).
 * The map's pins follow the tab showing (Joe, 2026-12-18; explore-sheets-pins.ts) and the
 * first three tabs' boxes (Joe, 2026-12-14): what's unticked loses its pins as well as its
 * cards. So the Explore layout keeps one BusinessSheetFilters per business, with its tab and
 * its boxes: the sheet sets them, and the pins read them.
 */
import BasketIcon from 'phosphor-svelte/lib/BasketIcon';
import MapPinIcon from 'phosphor-svelte/lib/MapPinIcon';
import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
import type { Component } from 'svelte';
import type {
	ExploreBusinessDetail,
	ExploreOfferOption,
	GroupKind
} from '#lib/api/shop/explore-types.ts';
import {
	offerBoxesOf,
	offerBoxOrder,
	optionBoxOf,
	type OfferBox,
	type SheetOffer
} from './explore-sheets-offers.ts';

/**
 * Each kind of way to get an offer: its color and icon (Joe, 2026-12-16), so an offer's
 * card, its sheet and the checkboxes match:
 * - `icon`: a truck for delivery, a pin for pickup, a basket for on-site (come by and buy);
 * - `iconColor`: the icon's color before a way's line (an offer card's, a way's row on the
 *   offer's sheet), its kind's (Joe, 2026-12-19: not the text's white in dark mode);
 * - `button`: an offer button's color: gold for delivery (--delivery), the primary amber for
 *   pickup, brown for on-site (--on-site);
 * - `box`: a checkbox's or radio button's edge, and its fill when ticked, in the same color.
 */
export const offerBoxLooks: Record<
	OfferBox,
	{ icon: Component; iconColor: string; button: string; box: string }
> = {
	'order-delivery': {
		icon: TruckIcon,
		iconColor: 'text-delivery',
		button: 'bg-delivery text-delivery-foreground hover:bg-delivery/80',
		box: 'border-delivery data-checked:border-delivery data-checked:bg-delivery data-checked:text-delivery-foreground dark:data-checked:bg-delivery'
	},
	'order-pickup': {
		icon: MapPinIcon,
		iconColor: 'text-primary',
		button: '',
		box: 'border-primary/70'
	},
	'on-site': {
		icon: BasketIcon,
		iconColor: 'text-on-site-icon',
		button: 'bg-on-site text-on-site-foreground hover:bg-on-site/80',
		box: 'border-on-site/70 data-checked:border-on-site data-checked:bg-on-site data-checked:text-on-site-foreground dark:data-checked:bg-on-site'
	}
};

/** Each Offers checkbox's words. */
const offerBoxLabels: Record<OfferBox, string> = {
	'order-delivery': 'Order delivery',
	'order-pickup': 'Order pickup',
	'on-site': 'On-site menu'
};

/** The Offers tab's checkboxes, in order (delivery, pickup, on-site), each in its color. */
export const offerBoxes: readonly { value: OfferBox; label: string; class: string }[] =
	offerBoxOrder.map((box) => ({
		value: box,
		label: offerBoxLabels[box],
		class: offerBoxLooks[box].box
	}));

/**
 * The Sales and Purchases tabs' checkboxes: the kinds of business, in the order a card lists
 * them ("farm · restaurant · store"), then people (Joe, 2026-12-16: people who bought from
 * or sold to it, with their reviews). Each box is in its kind's color (`class`: its edge, and
 * its fill when ticked), the same as that kind's pins, icons and the dot by its group below
 * (Joe, 2026-12-16; layout.css, --kind-…): emerald farms, amber restaurants, indigo stores,
 * rose distributors (Joe, 2026-12-19). People have no pins, so theirs is the places' stone
 * gray, like their dot.
 */
export const groupBoxes: readonly { value: GroupKind; label: string; class: string }[] = [
	{
		value: 'farm',
		label: 'Farms',
		class:
			'border-kind-farm data-checked:border-kind-farm data-checked:bg-kind-farm dark:data-checked:bg-kind-farm'
	},
	{
		value: 'restaurant',
		label: 'Restaurants',
		class:
			'border-kind-restaurant data-checked:border-kind-restaurant data-checked:bg-kind-restaurant dark:data-checked:bg-kind-restaurant'
	},
	{
		value: 'store',
		label: 'Stores',
		class:
			'border-kind-store data-checked:border-kind-store data-checked:bg-kind-store dark:data-checked:bg-kind-store'
	},
	{
		value: 'distributor',
		label: 'Distributors',
		class:
			'border-kind-distributor data-checked:border-kind-distributor data-checked:bg-kind-distributor dark:data-checked:bg-kind-distributor'
	},
	{
		value: 'person',
		label: 'People',
		class:
			'border-kind-place data-checked:border-kind-place data-checked:bg-kind-place dark:data-checked:bg-kind-place'
	}
];

/**
 * Where a photo on a business page's Photos tab comes from (Joe, 2026-12-16): the business's
 * own, the ones on its offers, the ones other businesses added with their reviews of it, and
 * the ones people added with theirs.
 */
export type PhotoBox = 'business' | 'offers' | 'wholesale-reviews' | 'reviews';

/**
 * The Photos tab's checkboxes, in order, with short names (Joe, 2026-12-18): "business",
 * "offers", "reviews" (people's), "wholesale reviews" (other businesses').
 */
export const photoBoxes: readonly { value: PhotoBox; label: string }[] = [
	{ value: 'business', label: 'Business' },
	{ value: 'offers', label: 'Offers' },
	{ value: 'reviews', label: 'Reviews' },
	{ value: 'wholesale-reviews', label: 'Wholesale reviews' }
];

/** A business page's tabs, and its About (picked from the More menu, shown like a tab). */
export type SheetTab = 'offers' | 'sales' | 'purchases' | 'photos' | 'about';

/**
 * The tab a business page opens on: the first with something in it (Offers, then Sales, then
 * Purchases), so a restaurant that only buys opens on Purchases. Offers when none has.
 */
export function firstTab(detail: ExploreBusinessDetail): SheetTab {
	if (detail.offers.length > 0) return 'offers';
	if (detail.buyers.length + detail.peopleBuyers.length > 0) return 'sales';
	if (detail.sellers.length + detail.peopleSellers.length > 0) return 'purchases';
	return 'offers';
}

/** One business page's tab and ticked boxes. */
export class BusinessSheetFilters {
	/**
	 * The tab the person picked (or About, from the More menu), or null until they pick one:
	 * the page then shows its first tab with something in it (`shownTab`). Kept with the
	 * boxes, so the map's pins can follow it and reopening the business keeps it.
	 */
	chosenTab = $state<SheetTab | null>(null);

	/** The tab showing: the one picked, or else the first with something in it. */
	shownTab(detail: ExploreBusinessDetail): SheetTab {
		return this.chosenTab ?? firstTab(detail);
	}

	/** The Offers tab's ticked boxes: all three to start. */
	offers = $state<OfferBox[]>([...offerBoxOrder]);

	/** The Sales tab's ticked groups of buyer (kinds of business, and people): all to start. */
	buyers = $state<GroupKind[]>(groupBoxes.map((box) => box.value));

	/** The Purchases tab's ticked groups of seller: all to start. */
	sellers = $state<GroupKind[]>(groupBoxes.map((box) => box.value));

	/** The Photos tab's ticked sources of photo: all four to start. */
	photos = $state<PhotoBox[]>(photoBoxes.map((box) => box.value));

	/** True when the offer can be had by a kind of way that's ticked: its card shows. */
	showsOffer(offer: Pick<SheetOffer, 'options'>): boolean {
		return offerBoxesOf(offer).some((box) => this.offers.includes(box));
	}

	/** True when this way's own kind is ticked: a pickup's or an on-site place's pin shows. */
	showsOption(option: ExploreOfferOption): boolean {
		return this.offers.includes(optionBoxOf(option));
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

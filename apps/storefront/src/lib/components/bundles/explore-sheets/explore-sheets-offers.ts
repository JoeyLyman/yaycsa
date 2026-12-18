/**
 * A business's offers on its sheet (Joe, 2026-12-01; reworked 2026-12-16). An offer is one
 * list of items with its prices and amounts, and it can be had in several ways (fulfillment
 * options), each with its own days and order deadline: deliveries, pickups that can be
 * ordered on yaycsa, and on-site places (menu-only: come by and buy in person). So one offer
 * is one card on the Offers tab, with one button that says how it can be had ("order for
 * delivery or pickup"), and one sheet of its own, where the buyer picks the way. The offer's
 * sheet is a stand-in for now; it becomes the order sheet (design/flows.md, 3b) or the menu.
 */
import type {
	ExploreBusinessDetail,
	ExploreOfferDetail,
	ExploreOfferOption
} from '#lib/api/shop/explore-types.ts';
import {
	daysText,
	deliveryWhenText,
	orderByText,
	scheduleText
} from '#lib/components/bundles/explore-results/index.ts';

/** One of a business's offers, with its key within the business. */
export type SheetOffer = ExploreOfferDetail & { key: string };

/**
 * The kinds of way to get an offer, in the order that matters everywhere (Joe, 2026-12-16):
 * ordering for delivery first, then ordering for pickup, then on-site (menu-only). The
 * Offers tab's checkboxes, a card's lines, its button's words and its color all follow it.
 */
export const offerBoxOrder = ['order-delivery', 'order-pickup', 'on-site'] as const;

/** One kind of way to get an offer; also the Offers tab's checkboxes. */
export type OfferBox = (typeof offerBoxOrder)[number];

/**
 * Which kind a way to get an offer is: a menu-only pickup is on-site only (you come by and
 * buy in person); the rest can be ordered, for pickup or for delivery.
 */
export function optionBoxOf(option: ExploreOfferOption): OfferBox {
	if (!option.ordersOnline) return 'on-site';
	return option.kind === 'pickup' ? 'order-pickup' : 'order-delivery';
}

/**
 * A way's key within its offer: its kind and name ("pickup:PSU market pickup"). A seller
 * names each of its options differently, so the pair is unique.
 */
export function optionKey(option: ExploreOfferOption): string {
	return `${option.kind}:${option.name}`;
}

/** The kinds of way an offer can be had, in order (delivery, pickup, on-site). */
export function offerBoxesOf(offer: Pick<ExploreOfferDetail, 'options'>): OfferBox[] {
	return offerBoxOrder.filter((box) => offer.options.some((option) => optionBoxOf(option) === box));
}

/** An offer's ways of one kind, in the seller's order. */
export function optionsIn(
	offer: Pick<ExploreOfferDetail, 'options'>,
	box: OfferBox
): ExploreOfferOption[] {
	return offer.options.filter((option) => optionBoxOf(option) === box);
}

/** A business's offers, in the seller's order, as the Offers tab lists them. */
export function offersOf(detail: ExploreBusinessDetail): SheetOffer[] {
	// A seller names each of its offers differently, so the name is its key.
	return detail.offers.map((offer) => ({ ...offer, key: offer.name }));
}

/** The offer with this key, or undefined if the business has no such offer. */
export function findOffer(detail: ExploreBusinessDetail, key: string) {
	return offersOf(detail).find((offer) => offer.key === key);
}

/**
 * An offer sheet's id in the sheet stack: the business's slug, a slash, then the offer's
 * key ("gathering-together-farm/Wholesale fresh sheet"). Slugs have no slash, so the first
 * one splits them.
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
 * The way picked on an offer's sheet: the one with the picked key, or, when nothing is picked
 * yet, its only way if it has just one. null while there are several and none is picked.
 */
export function chosenOption(
	offer: Pick<ExploreOfferDetail, 'options'>,
	pickedKey: string | null | undefined
): ExploreOfferOption | null {
	const picked = offer.options.find((option) => optionKey(option) === pickedKey);
	if (picked) return picked;
	const [only] = offer.options;
	return offer.options.length === 1 && only ? only : null;
}

/** "a", "a or b", "a, b, or c". */
function orList(parts: string[]): string {
	if (parts.length <= 2) return parts.join(' or ');
	return `${parts.slice(0, -1).join(', ')}, or ${parts.at(-1)}`;
}

/**
 * An offer's button (Joe, 2026-12-16): how it can be had, delivery first: "order for
 * delivery", "order for pickup", "order for delivery or pickup", "order for delivery, pickup,
 * or see on-site menu", "order for pickup or see on-site menu"; "see on-site menu" when it
 * can only be had on-site.
 */
export function offerActionText(offer: Pick<ExploreOfferDetail, 'options'>): string {
	const boxes = offerBoxesOf(offer);
	const toOrder = boxes.flatMap((box) =>
		box === 'order-delivery' ? ['delivery'] : box === 'order-pickup' ? ['pickup'] : []
	);
	if (toOrder.length === 0) return 'See on-site menu';
	return `Order for ${orList([...toOrder, ...(boxes.includes('on-site') ? ['see on-site menu'] : [])])}`;
}

/** Up to three different names, then how many more: "Corvallis, Newport, Portland + 2 more". */
function namesList(names: (string | null)[]): string {
	const different = [...new Set(names.filter((name): name is string => !!name))];
	const shown = different.slice(0, 3).join(', ');
	return different.length > 3 ? `${shown} + ${different.length - 3} more` : shown;
}

/** A pickup's town and state ("Beaverton, OR"), or '' when not known. */
export function optionTown(option: Extract<ExploreOfferOption, { kind: 'pickup' }>): string {
	return [option.place.city, option.place.region].filter(Boolean).join(', ');
}

/**
 * One kind of way to get an offer, summed up in a line on its card (Joe, 2026-12-16): the
 * line's first words (`lead`, lowercase like the app) and the rest (`details`, which keeps
 * the capitals of its days, months and towns).
 * - One way: when it is, its order deadline, and where: "delivery" + "Wednesdays 8am – 12pm ·
 *   order by Mon 5pm · Portland"; "pickup" + "Saturdays 9am – 3pm · Jun 13 – Nov 21 ’26 ·
 *   order by Thu 5pm · Beaverton, OR"; on-site "open" + "Tue – Sat 10am – 5pm · Philomath,
 *   OR" ("on-site" when the seller hasn't said when).
 * - Several: how many (then a dot), the days between them, and the towns or areas: "3
 *   deliveries ·" + "Tue – Thu · Portland, Corvallis and Albany"; "8 pickups ·" + "Tue – Thu ·
 *   Corvallis, Newport, Portland"; "on-site at 3 places ·" + "Tue – Sun · Philomath, Newport,
 *   Portland". Each way's own days and deadline are on the offer's sheet.
 */
export function waySummary(
	box: OfferBox,
	options: ExploreOfferOption[]
): { lead: string; details: string } {
	const details = (parts: string[]) => parts.filter(Boolean).join(' · ');
	const [only] = options;
	if (options.length === 1 && only) {
		if (only.kind === 'delivery') {
			return {
				lead: 'Delivery',
				details: details([
					deliveryWhenText(only),
					orderByText(only.days, only.orderBy),
					only.area ?? ''
				])
			};
		}
		const when = only.schedule ? scheduleText(only.schedule) : '';
		return {
			lead: box === 'on-site' ? (when ? 'Open' : 'On-site') : 'Pickup',
			details: details([
				when,
				orderByText(only.schedule?.days ?? [], only.orderBy),
				optionTown(only)
			])
		};
	}
	/** The days any of them runs on, as one text ("Tue – Thu"). */
	const days = daysText(
		options.flatMap((option) =>
			option.kind === 'delivery' ? option.days : (option.schedule?.days ?? [])
		)
	);
	const places = namesList(
		options.map((option) => (option.kind === 'delivery' ? option.area : option.place.city))
	);
	const count =
		box === 'order-delivery'
			? `${options.length} deliveries`
			: box === 'order-pickup'
				? `${options.length} pickups`
				: `On-site at ${options.length} places`;
	const rest = details([days, places]);
	return { lead: rest ? `${count} ·` : count, details: rest };
}

/**
 * The text lines of Explore's business card (design/explore.md, "The card"), shared by the
 * card and the business's sheet so both read the same.
 */
import type {
	BusinessKind,
	ExploreBusiness,
	ExploreRating,
	KindCounts
} from '#lib/api/shop/explore-types.ts';

/**
 * Each kind's name, one and many. Stores are just "stores", like the filters (Joe,
 * 2026-12-01; they were "grocery stores" in the card's lines).
 */
const kindNames: Record<BusinessKind, { one: string; many: string; label: string }> = {
	farm: { one: 'farm', many: 'farms', label: 'Farm' },
	store: { one: 'store', many: 'stores', label: 'Store' },
	restaurant: { one: 'restaurant', many: 'restaurants', label: 'Restaurant' },
	distributor: { one: 'distributor', many: 'distributors', label: 'Distributor' }
};

/** The order kinds are listed in when counted ("Sales: restaurants 98 · stores 22"). */
const countOrder: BusinessKind[] = ['restaurant', 'store', 'distributor', 'farm'];

/** "5 restaurants", "1 store". */
export function countOf(kind: BusinessKind, count: number): string {
	return `${count} ${count === 1 ? kindNames[kind].one : kindNames[kind].many}`;
}

/**
 * "restaurants 98", "distributor 1": the kind, then its count, no parentheses (Joe,
 * 2026-11-28: the number after the kind; 2026-12-01: without the parentheses).
 */
function kindWithCount(kind: BusinessKind, count: number): string {
	return `${count === 1 ? kindNames[kind].one : kindNames[kind].many} ${count}`;
}

/** A kind's name for a heading, e.g. "Restaurants", "Stores". */
export function kindHeading(kind: BusinessKind): string {
	const many = kindNames[kind].many;
	return many.charAt(0).toUpperCase() + many.slice(1);
}

/** Kinds in the order their counts are listed. */
export function inCountOrder<T extends { kind: BusinessKind }>(items: T[]): T[] {
	return items.toSorted((a, b) => countOrder.indexOf(a.kind) - countOrder.indexOf(b.kind));
}

/** Line 2: "Farm · Restaurant · Store", or '' for a business that hasn't said what it is. */
export function kindsLine(kinds: BusinessKind[]): string {
	return kinds.map((kind) => kindNames[kind].label).join(' · ');
}

/** "12 mi", "3.4 mi", "0.2 mi": one decimal under 10 miles. */
export function distanceText(meters: number): string {
	const miles = meters / 1609.344;
	if (miles < 0.1) return '0.1 mi';
	return miles < 10 ? `${miles.toFixed(1)} mi` : `${Math.round(miles)} mi`;
}

/**
 * "★ 4.8": a rating, or '' when there's none. No review count (Joe, 2026-12-01): the Sales
 * and Purchases counts already say how much business it's done, so how many reviews there
 * could be.
 */
export function ratingText(rating: ExploreRating | null): string {
	return rating ? `★ ${rating.stars.toFixed(1)}` : '';
}

/** "Albany, OR" (a name: shown as written), or '' when the town isn't known. */
export function townText(business: Pick<ExploreBusiness, 'city' | 'region'>): string {
	return [business.city, business.region].filter(Boolean).join(', ');
}

/** Counts by kind, in the given order, without the kinds that have none. */
function counted(
	counts: KindCounts,
	order: BusinessKind[] = countOrder
): { kind: BusinessKind; count: number }[] {
	return order.flatMap((kind) => {
		const count = counts[kind] ?? 0;
		return count > 0 ? [{ kind, count }] : [];
	});
}

/** The order of "Purchases: farms 12 · distributor 6": whoever makes the food first. */
const sellerOrder: BusinessKind[] = ['farm', 'distributor', 'store', 'restaurant'];

/**
 * One of the card's labeled lines (Joe, 2026-11-27): a word saying what it counts, then the
 * counts, e.g. { label: 'Offers', text: 'pickup 4 · delivery 3' }. null when there's
 * nothing to count, so the card leaves the line out.
 */
export type LabeledLine = { label: string; text: string } | null;

/** A labeled line from its parts, or null when there are none. */
function labeled(label: string, parts: string[]): LabeledLine {
	const text = parts.filter(Boolean).join(' · ');
	return text ? { label, text } : null;
}

/**
 * Line 4, if it offers its food directly: "Offers: delivery 1 · pickup 2 · on-site menu 1",
 * the word first like Sales and Purchases (Joe, 2026-12-01). It counts offers, in the order
 * and with the numbers of a business page's checkboxes (Joe, 2026-12-16): the ones to order
 * for delivery, the ones to order for pickup, then the on-site (menu-only) ones. An offer
 * that can be had several ways counts under each.
 */
export function offersLine(sells: ExploreBusiness['sells']): LabeledLine {
	if (!sells) return null;
	return labeled('Offers', [
		sells.delivery > 0 ? `delivery ${sells.delivery}` : '',
		sells.pickup > 0 ? `pickup ${sells.pickup}` : '',
		sells.onSite > 0 ? `on-site menu ${sells.onSite}` : ''
	]);
}

/**
 * Line 5, if it has sold to other businesses: "Sales: restaurants 98 · stores 22 ·
 * distributors 15", counting orders by the kind of buyer (Joe, 2026-11-28).
 */
export function salesLine(sells: ExploreBusiness['sells']): LabeledLine {
	if (!sells) return null;
	return labeled(
		'Sales',
		counted(sells.through).map(({ kind, count }) => kindWithCount(kind, count))
	);
}

/**
 * Line 6, if it has bought from other businesses: "Purchases: farms 12 · distributor 6",
 * counting orders by the kind of seller.
 */
export function purchasesLine(buys: ExploreBusiness['buys']): LabeledLine {
	if (!buys) return null;
	return labeled(
		'Purchases',
		counted(buys, sellerOrder).map(({ kind, count }) => kindWithCount(kind, count))
	);
}

/** Line 7: "3% avg to YAYCSA", or '' when it isn't known. */
export function percentLine(averagePercentToYaycsa: number | null): string {
	return averagePercentToYaycsa === null ? '' : `${averagePercentToYaycsa}% avg to YAYCSA`;
}

/**
 * The phone's summary line: how many businesses of each kind shown are in the list, e.g.
 * "12 farms · 20 restaurants · 6 stores". A business counts under each of its kinds, so GTF
 * is a farm, a restaurant and a store (Joe, 2026-11-26).
 */
export function summaryLine(
	businesses: Pick<ExploreBusiness, 'businessKinds'>[],
	shownKinds: BusinessKind[]
): string {
	const parts = summaryOrder
		.filter((kind) => shownKinds.includes(kind))
		.flatMap((kind) => {
			const count = businesses.filter((business) => business.businessKinds.includes(kind)).length;
			return count > 0 ? [countOf(kind, count)] : [];
		});
	return parts.length > 0 ? parts.join(' · ') : 'Nothing here: move the map';
}

/** The summary's order: the filters' order, farms first. */
const summaryOrder: BusinessKind[] = ['farm', 'restaurant', 'store', 'distributor'];

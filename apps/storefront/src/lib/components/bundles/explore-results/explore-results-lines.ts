/**
 * The text lines of Explore's business card (design/explore.md, "The card"), shared by the
 * card and the business's sheet so both read the same.
 */
import type { BusinessKind, ExploreBusiness, KindCounts } from '#lib/api/shop/explore-types.ts';

/** Each kind's name, one and many. Stores are "grocery stores" in the card's lines (Joe). */
const kindNames: Record<BusinessKind, { one: string; many: string; label: string }> = {
	farm: { one: 'farm', many: 'farms', label: 'Farm' },
	store: { one: 'grocery store', many: 'grocery stores', label: 'Store' },
	restaurant: { one: 'restaurant', many: 'restaurants', label: 'Restaurant' },
	distributor: { one: 'distributor', many: 'distributors', label: 'Distributor' }
};

/** The order kinds are listed in when counted ("through 5 restaurants · through 2 grocery stores"). */
const countOrder: BusinessKind[] = ['restaurant', 'store', 'distributor', 'farm'];

/** "5 restaurants", "1 grocery store". */
export function countOf(kind: BusinessKind, count: number): string {
	return `${count} ${count === 1 ? kindNames[kind].one : kindNames[kind].many}`;
}

/** A kind's name for a heading, e.g. "Restaurants", "Grocery stores". */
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
 * Line 3's parts: "★ 4.8 (435 sales)", "Albany, OR", "12 mi". Each is '' when missing: no
 * "(0 sales)" (Joe, 2026-11-26), no rating if it has none, no distance if not given (the
 * sheet leaves it out). Apart, so the town can show as written (proper nouns keep their
 * capitals) while the rest goes lowercase.
 */
export function ratingParts(
	business: Pick<ExploreBusiness, 'rating' | 'salesCount' | 'city' | 'region'>,
	distanceMeters?: number
): { rating: string; town: string; distance: string } {
	const rating =
		business.rating === null
			? ''
			: `★ ${business.rating.toFixed(1)}${
					business.salesCount > 0
						? ` (${business.salesCount.toLocaleString('en-US')} ${business.salesCount === 1 ? 'sale' : 'sales'})`
						: ''
				}`;
	return {
		rating,
		town: [business.city, business.region].filter(Boolean).join(', '),
		distance: distanceMeters === undefined ? '' : distanceText(distanceMeters)
	};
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

/** The order of "Buys from 3 farms · 1 distributor": whoever makes the food first. */
const sellerOrder: BusinessKind[] = ['farm', 'distributor', 'store', 'restaurant'];

/**
 * Line 4, if it sells: "3 direct pickup · 4 direct delivery · through 5 restaurants · through
 * 2 grocery stores · through 1 distributor". '' when it doesn't sell.
 */
export function sellsLine(sells: ExploreBusiness['sells']): string {
	if (!sells) return '';
	return [
		sells.pickup > 0 ? `${sells.pickup} direct pickup` : '',
		sells.delivery > 0 ? `${sells.delivery} direct delivery` : '',
		...counted(sells.through).map(({ kind, count }) => `through ${countOf(kind, count)}`)
	]
		.filter(Boolean)
		.join(' · ');
}

/** Line 5, if it buys: "Buys from 3 farms · 1 distributor". '' when it hasn't bought anything. */
export function buysLine(buys: ExploreBusiness['buys']): string {
	if (!buys) return '';
	const parts = counted(buys, sellerOrder).map(({ kind, count }) => countOf(kind, count));
	return parts.length > 0 ? `Buys from ${parts.join(' · ')}` : '';
}

/** Line 6: "3% avg to YAYCSA", or '' when it isn't known. */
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
			if (count === 0) return [];
			const [one, many] = summaryNames[kind];
			return [`${count} ${count === 1 ? one : many}`];
		});
	return parts.length > 0 ? parts.join(' · ') : 'Nothing here: move the map';
}

/** The summary's order: the filters' order, farms first. */
const summaryOrder: BusinessKind[] = ['farm', 'restaurant', 'store', 'distributor'];

/** The summary names kinds the way the filters do ("stores", not "grocery stores"). */
const summaryNames: Record<BusinessKind, [string, string]> = {
	farm: ['farm', 'farms'],
	restaurant: ['restaurant', 'restaurants'],
	store: ['store', 'stores'],
	distributor: ['distributor', 'distributors']
};

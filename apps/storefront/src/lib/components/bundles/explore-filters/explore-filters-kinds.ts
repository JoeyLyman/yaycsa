/**
 * The kinds of business Explore can show, in the order the filters list them
 * (Joe, 2026-11-22; more filters come later). `value` is the word in the address (plural,
 * so `?show=farms,stores` reads well); `businessKind` is the same kind as the API spells
 * it (a seller's `businessKinds`).
 */
export const exploreKinds = [
	{ value: 'farms', label: 'Farms', businessKind: 'farm' },
	{ value: 'stores', label: 'Stores', businessKind: 'store' },
	{ value: 'restaurants', label: 'Restaurants', businessKind: 'restaurant' },
	{ value: 'distributors', label: 'Distributors', businessKind: 'distributor' }
] as const;

/** One kind's value as it appears in the address, e.g. "farms". */
export type ExploreKind = (typeof exploreKinds)[number]['value'];

/** One kind as the API spells it, e.g. "farm". */
export type ExploreBusinessKind = (typeof exploreKinds)[number]['businessKind'];

/** The kinds shown, as the API spells them (for asking it for businesses). */
export function shownBusinessKinds(url: Pick<URL, 'search'>): ExploreBusinessKind[] {
	const shown = shownKinds(url);
	return exploreKinds.filter((kind) => shown.includes(kind.value)).map((kind) => kind.businessKind);
}

/** Every kind's value, in list order. */
const allKinds: readonly ExploreKind[] = exploreKinds.map((kind) => kind.value);

/**
 * The address parameter that holds the filters: `?show=farms,stores`. Like the search
 * (`?q=`), they live in the address so they can be shared, reloaded and undone.
 */
const showParam = 'show';

/**
 * Which kinds Explore shows, read from the address. No `show` means all of them (the
 * default address stays clean); an empty `show=` means none. Unknown words are ignored.
 */
export function shownKinds(url: Pick<URL, 'search'>): ExploreKind[] {
	const raw = new URLSearchParams(url.search).get(showParam);
	if (raw === null) return [...allKinds];
	const words = new Set(raw.split(','));
	return allKinds.filter((kind) => words.has(kind));
}

/**
 * The address's query (without the "?", or '' when there's none) after showing just
 * `kinds`. Keeps the other parameters, e.g. the search. Showing every kind drops `show`.
 */
export function queryWithShownKinds(
	url: Pick<URL, 'search'>,
	kinds: readonly ExploreKind[]
): string {
	const params = new URLSearchParams(url.search);
	if (kinds.length < allKinds.length) {
		params.set(showParam, allKinds.filter((kind) => kinds.includes(kind)).join(','));
	} else {
		params.delete(showParam);
	}
	return readableQuery(params);
}

/**
 * A query string (without the "?", or '' when empty) with commas left as plain commas, not
 * %2C, so `show=farms,stores` stays readable in the address. A comma is allowed as-is in a
 * query, and reading it back gives the same value either way.
 */
export function readableQuery(params: URLSearchParams): string {
	return params.toString().replaceAll('%2C', ',');
}

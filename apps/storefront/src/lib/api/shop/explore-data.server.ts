/**
 * Explore's facts that aren't in the database yet, from the demo data file
 * (src/lib/api/demo-data): photos, the made-up numbers, offers and their fulfillment options
 * (and when each pickup is open), and who ordered what from whom. explore.remote.ts joins them to the
 * database's businesses by slug.
 *
 * Everything here is counted or looked up from those facts when asked, never stored
 * (no derived fields, data-conventions.md). When fulfillment options, orders and ratings
 * exist, each function here switches to the real data and keeps its shape.
 */
import {
	demoBusinesses,
	demoFulfillmentOptions,
	demoLocations,
	demoOffers,
	demoOrders,
	demoPeopleReviews,
	demoGroupRating,
	demoSales,
	demoStandIns,
	type BusinessKind,
	type DemoBusiness,
	type DemoFulfillmentOption,
	type DemoLocation,
	type DemoOffer
} from '../demo-data/index.ts';
import type {
	ExploreBusiness,
	ExploreBusinessDetail,
	ExploreBusinessRef,
	ExploreDelivery,
	ExploreKindGroup,
	ExploreListedBusiness,
	ExploreLocationDetail,
	ExploreOffer,
	ExploreOfferDetail,
	ExploreOfferOption,
	ExplorePersonReview,
	ExploreOrder,
	ExplorePlaceCard,
	ExplorePlaceRef,
	ExploreSuggestion,
	ExploreSuggestionSections,
	KindCounts
} from './explore-types.ts';
import { metersBetween } from './explore-geo.ts';

const businessBySlug = new Map(demoBusinesses.map((business) => [business.slug, business]));
const locationByKey = new Map(demoLocations.map((location) => [location.key, location]));

/** Each business's main location (its pin), by slug. */
const mainLocationBySlug = new Map(
	demoLocations
		.filter((location) => location.isMainLocationOfBusiness)
		.map((location) => [location.createdBySlug, location])
);

/** The kinds a business's own places can be (as opposed to markets and pickup spots). */
const ownPlaceKinds = new Set(['farm', 'restaurant', 'store', 'distributor', 'farmstand']);

/**
 * Which kind a buyer counts as in "Sales: restaurants (98)": the one its food goes on from.
 * Our Table (a farm and a distributor) passes GTF's food on as a distributor.
 */
const resellerKindOrder: BusinessKind[] = ['distributor', 'store', 'restaurant', 'farm'];

/** Which kind a seller counts as in "Purchases: farms (12)": the one that makes the food. */
const producerKindOrder: BusinessKind[] = ['farm', 'distributor', 'store', 'restaurant'];

/** The first of `order` that the business is; its first kind if none (or 'farm' if it has none). */
function groupKindOf(kinds: BusinessKind[], order: BusinessKind[]): BusinessKind {
	return order.find((kind) => kinds.includes(kind)) ?? kinds[0] ?? 'farm';
}

/**
 * A business's orders, sold (to anyone) or bought (from anyone), counted by the kind of the
 * other business: a buyer by the kind it passes the food on as, a seller by the kind that makes
 * it. Orders, not businesses (Joe, 2026-11-28), so they add up to the Sales and Purchases tabs.
 */
function ordersByKind(slug: string, side: 'sales' | 'purchases'): KindCounts {
	const counts: KindCounts = {};
	for (const order of demoOrders) {
		const mine = side === 'sales' ? order.sellerSlug : order.buyerSlug;
		if (mine !== slug) continue;
		const other = side === 'sales' ? order.buyerSlug : order.sellerSlug;
		const kinds = businessBySlug.get(other)?.businessKinds ?? [];
		const kind = groupKindOf(kinds, side === 'sales' ? resellerKindOrder : producerKindOrder);
		counts[kind] = (counts[kind] ?? 0) + 1;
	}
	return counts;
}

/** The order of a business page's Sales and Purchases groups (Joe, 2026-12-16). */
const groupOrder: BusinessKind[] = ['farm', 'restaurant', 'store', 'distributor'];

/**
 * A business page's Sales or Purchases groups (Joe, 2026-12-16): each kind of business on
 * that side with orders, farms first, then restaurants, stores, distributors, with its
 * orders (counted like ordersByKind, so they add up to the tab) and the rating that kind gave
 * it (made up around its seller or buyer rating, demoGroupRating).
 */
function kindGroups(slug: string, side: 'sales' | 'purchases'): ExploreKindGroup[] {
	const counts = ordersByKind(slug, side);
	const standIns = demoStandIns[slug];
	const overall = (side === 'sales' ? standIns?.sellerRating : standIns?.buyerRating) ?? null;
	const businesses = groupOrder.flatMap((kind): ExploreKindGroup[] => {
		const orders = counts[kind] ?? 0;
		return orders > 0
			? [{ kind, orders, rating: demoGroupRating(slug, side, kind, overall, orders) }]
			: [];
	});
	// People last (Joe, 2026-12-16): their orders, and the average of their reviews' stars.
	const people = peopleOf(slug, side);
	if (people.length === 0) return businesses;
	const stars = people.reduce((sum, person) => sum + person.stars, 0) / people.length;
	return [
		...businesses,
		{
			kind: 'person',
			orders: people.reduce((sum, person) => sum + person.orders, 0),
			rating: { stars: Math.round(stars * 10) / 10, reviews: people.length }
		}
	];
}

/**
 * The people who bought from a business (`sales`) or sold to it (`purchases`), with their
 * reviews, newest first (Joe, 2026-12-16; made up for the demo, people.ts).
 */
function peopleOf(slug: string, side: 'sales' | 'purchases'): ExplorePersonReview[] {
	return demoPeopleReviews
		.filter((review) => review.businessSlug === slug && review.side === side)
		.map(({ name, stars, text, reviewedAt, photos, orders }) => ({
			name,
			stars,
			text,
			reviewedAt,
			photos,
			orders
		}));
}

/** How many made-up photos a business gets from other businesses' reviews. */
const WHOLESALE_REVIEW_PHOTOS = 4;

/**
 * The photos other businesses added with their reviews of a business (Joe, 2026-12-16: the
 * Photos tab's "from wholesale reviews"). Businesses' reviews don't exist yet, so these are
 * made up: the first photo of each of the latest few businesses it sold to, then bought from
 * (what a restaurant made with a farm's food, say), each once.
 */
function wholesaleReviewPhotos(slug: string): string[] {
	const photos = [...buyersOf(slug), ...sellersOf(slug)].flatMap(
		(other) => businessBySlug.get(other)?.photos.slice(0, 1) ?? []
	);
	return [...new Set(photos)].slice(0, WHOLESALE_REVIEW_PHOTOS);
}

/** "33814 Independence Hwy, Philomath, OR 97370": a business's main address, or null. */
function addressOf(slug: string): string | null {
	const main = mainLocationBySlug.get(slug);
	if (!main?.addressLine1) return null;
	const town = [main.city, [main.region, main.postalCode].filter(Boolean).join(' ')]
		.filter(Boolean)
		.join(', ');
	return [main.addressLine1, town].filter(Boolean).join(', ');
}

/** The distinct buyers of a seller, most recent sale first. */
function buyersOf(slug: string): string[] {
	return [
		...new Set(
			demoSales
				.filter((sale) => sale.sellerSlug === slug)
				.toSorted((a, b) => b.lastSoldAt.localeCompare(a.lastSoldAt))
				.map((sale) => sale.buyerSlug)
		)
	];
}

/** The distinct sellers a business bought from, most recent first. */
function sellersOf(slug: string): string[] {
	return [
		...new Set(
			demoSales
				.filter((sale) => sale.buyerSlug === slug)
				.toSorted((a, b) => b.lastSoldAt.localeCompare(a.lastSoldAt))
				.map((sale) => sale.sellerSlug)
		)
	];
}

/** A seller's fulfillment options. */
function optionsOf(slug: string) {
	return demoFulfillmentOptions.filter((option) => option.sellerSlug === slug);
}

/** A seller's offers, in the seller's order. */
function offersOf(slug: string) {
	return demoOffers.filter((offer) => offer.sellerSlug === slug);
}

/**
 * The ways to get an offer: the seller's fulfillment options it names, in its order,
 * skipping a name the seller has no option for.
 */
function optionsOfOffer(offer: DemoOffer): DemoFulfillmentOption[] {
	const options = optionsOf(offer.sellerSlug);
	return offer.optionNames.flatMap((name) => {
		const option = options.find((candidate) => candidate.name === name);
		return option ? [option] : [];
	});
}

/**
 * An offer for a business card's Offers row: its name and how many ways there are to get it,
 * by kind. An on-site (menu-only) option counts on its own, not as a pickup.
 */
function offerSummary(offer: DemoOffer): ExploreOffer {
	const options = optionsOfOffer(offer);
	return {
		name: offer.name,
		delivery: options.filter((option) => option.kind === 'delivery' && !option.menuOnly).length,
		pickup: options.filter((option) => option.kind === 'pickup' && !option.menuOnly).length,
		onSite: options.filter((option) => option.menuOnly).length
	};
}

/** How many of a pair's orders a sheet shows. */
const RECENT_ORDERS = 6;

/** How many orders a card's activity rows show, across every business it dealt with. */
const RECENT_ACTIVITY = 10;

/** An order as the app shows it, naming the other business when `partnerSlug` is given. */
function exploreOrder(order: (typeof demoOrders)[number], partnerSlug?: string): ExploreOrder {
	const partner = partnerSlug ? businessBySlug.get(partnerSlug) : undefined;
	return {
		placedAt: order.placedAt,
		lines: order.lines.map((line) => ({
			quantity: line.quantity,
			unit: line.unit,
			product: productLabel(line.bitCode)
		})),
		...(partner ? { partner: { slug: partner.slug, name: partner.name } } : {})
	};
}

/** A buyer's latest orders from a seller, newest first. */
function ordersBetween(sellerSlug: string, buyerSlug: string): ExploreOrder[] {
	return demoOrders
		.filter((order) => order.sellerSlug === sellerSlug && order.buyerSlug === buyerSlug)
		.toSorted((a, b) => b.placedAt.localeCompare(a.placedAt))
		.slice(0, RECENT_ORDERS)
		.map((order) => exploreOrder(order));
}

/**
 * How many orders a buyer has placed with a seller in all, counted when asked: the number
 * before a business page's "34 purchases from Gathering Together Farm" (Joe, 2026-12-18).
 */
function orderCountBetween(sellerSlug: string, buyerSlug: string): number {
	return demoOrders.filter(
		(order) => order.sellerSlug === sellerSlug && order.buyerSlug === buyerSlug
	).length;
}

/**
 * A business's latest sales (to anyone) or purchases (from anyone), newest first, each
 * naming the other business: its card's activity rows (Joe, 2026-11-28).
 */
function recentActivity(slug: string, side: 'sales' | 'purchases'): ExploreOrder[] {
	return demoOrders
		.filter((order) => (side === 'sales' ? order.sellerSlug : order.buyerSlug) === slug)
		.toSorted((a, b) => b.placedAt.localeCompare(a.placedAt))
		.slice(0, RECENT_ACTIVITY)
		.map((order) => exploreOrder(order, side === 'sales' ? order.buyerSlug : order.sellerSlug));
}

/** The card's numbers and photos for a business (by slug), from the file. */
export function cardExtras(
	slug: string
): Pick<
	ExploreBusiness,
	| 'sellerRating'
	| 'buyerRating'
	| 'salesCount'
	| 'averagePercentToYaycsa'
	| 'photos'
	| 'sells'
	| 'buys'
	| 'offers'
	| 'recentSales'
	| 'recentPurchases'
> {
	const standIns = demoStandIns[slug];
	const offers = offersOf(slug).map(offerSummary);
	const buyers = buyersOf(slug);
	const sellers = sellersOf(slug);
	const sells =
		offers.length > 0 || buyers.length > 0
			? {
					// Offers, not ways to get them: an offer with several kinds counts under each
					// (Joe, 2026-12-16), like the checkboxes on its page.
					delivery: offers.filter((offer) => offer.delivery > 0).length,
					pickup: offers.filter((offer) => offer.pickup > 0).length,
					onSite: offers.filter((offer) => offer.onSite > 0).length,
					through: ordersByKind(slug, 'sales')
				}
			: null;
	return {
		sellerRating: standIns?.sellerRating ?? null,
		buyerRating: standIns?.buyerRating ?? null,
		salesCount: standIns?.salesCount ?? 0,
		averagePercentToYaycsa: standIns?.averagePercentToYaycsa ?? null,
		photos: businessBySlug.get(slug)?.photos ?? [],
		sells,
		buys: sellers.length > 0 ? ordersByKind(slug, 'purchases') : null,
		offers,
		recentSales: recentActivity(slug, 'sales'),
		recentPurchases: recentActivity(slug, 'purchases')
	};
}

/** A product's name from its taxonomy bit code: "leeks" → "Leeks". */
export function productLabel(code: string): string {
	const words = code.replaceAll('-', ' ');
	return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Text made comparable: lowercase, apostrophes dropped ("Squirrel's" finds "squirrels"),
 * everything else that isn't a letter or digit turned into single spaces.
 */
export function normalizeText(text: string): string {
	return text
		.toLowerCase()
		.replace(/['’]/g, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

/** True when `haystack` contains the normalized search, or its singular ("leeks" → "leek"). */
function contains(haystack: string, search: string): boolean {
	const text = normalizeText(haystack);
	if (text.includes(search)) return true;
	return search.length > 3 && search.endsWith('s') && text.includes(search.slice(0, -1));
}

/**
 * True when a business matches a search typed into Explore: its name, a product it has
 * available, or a place it has a pickup at ("PSU Farmers Market"). Empty search matches all.
 */
export function businessMatches(slug: string, name: string, search: string): boolean {
	const wanted = normalizeText(search);
	if (!wanted) return true;
	if (contains(name, wanted)) return true;
	const available = demoStandIns[slug]?.availableBitCodes ?? [];
	if (available.some((code) => contains(productLabel(code), wanted))) return true;
	return optionsOf(slug).some((option) => {
		const place = option.locationKey ? locationByKey.get(option.locationKey) : undefined;
		return place ? contains(place.locationName, wanted) : false;
	});
}

/** The business that added a location, and its own places' count (to tell them apart). */
function ownPlacesOf(slug: string): DemoLocation[] {
	return demoLocations.filter(
		(location) => location.createdBySlug === slug && ownPlaceKinds.has(location.locationKind)
	);
}

/**
 * What to call a place: a market or pickup spot by its own name; a business's own place by the
 * business ("Gathering Together Farm"), plus the place's name when it has several ("First
 * Alternative Co-op, North store").
 */
function placeName(location: DemoLocation): string {
	if (!ownPlaceKinds.has(location.locationKind)) return location.locationName;
	const business = businessBySlug.get(location.createdBySlug);
	if (!business) return location.locationName;
	return ownPlacesOf(business.slug).length > 1
		? `${business.name}, ${location.locationName}`
		: business.name;
}

function placeRef(location: DemoLocation): ExplorePlaceRef {
	return {
		key: location.key,
		name: placeName(location),
		locationKind: location.locationKind,
		city: location.city,
		region: location.region,
		point: location.point.coordinates
	};
}

/** A place's photos: its own, or for a business's own place, the business's. */
function placePhotos(location: DemoLocation): string[] {
	if (location.photos?.length) return location.photos;
	if (!ownPlaceKinds.has(location.locationKind)) return [];
	return businessBySlug.get(location.createdBySlug)?.photos ?? [];
}

/** How many sellers have a pickup at a place. */
function sellerCountAt(key: string): number {
	return new Set(
		demoFulfillmentOptions
			.filter((option) => option.locationKey === key)
			.map((option) => option.sellerSlug)
	).size;
}

/** A place's card; `from` is where its distance is measured from (none in a sheet). */
function placeCard(location: DemoLocation, from?: [number, number]): ExplorePlaceCard {
	return {
		...placeRef(location),
		sellerCount: sellerCountAt(location.key),
		photos: placePhotos(location),
		distanceMeters: from ? metersBetween(from, location.point.coordinates) : null
	};
}

function businessRef(business: DemoBusiness, order: BusinessKind[]): ExploreBusinessRef {
	const main = mainLocationBySlug.get(business.slug);
	return {
		slug: business.slug,
		name: business.name,
		businessKinds: business.businessKinds,
		groupKind: groupKindOf(business.businessKinds, order),
		city: main?.city ?? null,
		region: main?.region ?? null,
		point: main?.point.coordinates ?? null
	};
}

/**
 * A business in a sheet's list, as its full card (Joe, 2026-11-28). Its distance is from
 * `from` (the open business or place), or null when either has no place on the map.
 */
function listedBusiness(
	business: DemoBusiness,
	order: BusinessKind[],
	from: [number, number] | null
): ExploreListedBusiness {
	const ref = businessRef(business, order);
	return {
		...ref,
		...cardExtras(business.slug),
		distanceMeters: from && ref.point ? metersBetween(from, ref.point) : null
	};
}

/** Look up businesses by slug as their cards, skipping any the file doesn't have. */
function listed(
	slugs: string[],
	order: BusinessKind[],
	from: [number, number] | null
): ExploreListedBusiness[] {
	return slugs.flatMap((slug) => {
		const business = businessBySlug.get(slug);
		return business ? [listedBusiness(business, order, from)] : [];
	});
}

/** A delivery option as its card shows it. */
function deliveryCard(option: DemoFulfillmentOption): ExploreDelivery {
	const details = option.delivery;
	return {
		name: option.name,
		days: details?.days ?? [],
		window: details?.window ?? null,
		orderBy: details?.orderBy ?? null,
		area: details?.area ?? null,
		minimumOrderCents: details?.minimumOrderCents ?? null,
		feeCents: details?.feeCents ?? null,
		ordersOnline: !option.menuOnly
	};
}

/**
 * An offer in full, for a business's page: its photos and every way to get it, in the
 * seller's order. A pickup whose place isn't in the file is skipped.
 */
function offerDetail(offer: DemoOffer): ExploreOfferDetail {
	return {
		name: offer.name,
		photos: offer.photos,
		options: optionsOfOffer(offer).flatMap((option): ExploreOfferOption[] => {
			if (option.kind === 'delivery') return [{ kind: 'delivery', ...deliveryCard(option) }];
			const place = option.locationKey ? locationByKey.get(option.locationKey) : undefined;
			return place
				? [
						{
							kind: 'pickup',
							name: option.name,
							place: placeCard(place),
							schedule: option.schedule ?? null,
							orderBy: option.orderBy ?? null,
							ordersOnline: !option.menuOnly
						}
					]
				: [];
		})
	};
}

/**
 * A business's sheet, from what the database says about it (name, kinds, main location)
 * plus the file's facts.
 */
export function businessDetail(seller: {
	slug: string;
	name: string;
	businessKinds: BusinessKind[];
	main: { city: string | null; region: string | null; point: [number, number] } | null;
}): ExploreBusinessDetail {
	/** Where the buyers' and sellers' distances are measured from: this business. */
	const here = seller.main?.point ?? null;
	return {
		slug: seller.slug,
		name: seller.name,
		businessKinds: seller.businessKinds,
		city: seller.main?.city ?? null,
		region: seller.main?.region ?? null,
		point: seller.main?.point ?? null,
		website: businessBySlug.get(seller.slug)?.website ?? null,
		...cardExtras(seller.slug),
		// In full here (the card's summaries, from cardExtras, are replaced): an offer with
		// no way to get it left (its places missing from the file) is left out.
		offers: offersOf(seller.slug)
			.map(offerDetail)
			.filter((offer) => offer.options.length > 0),
		orderCounts: {
			sales: demoOrders.filter((order) => order.sellerSlug === seller.slug).length,
			purchases: demoOrders.filter((order) => order.buyerSlug === seller.slug).length
		},
		salesGroups: kindGroups(seller.slug, 'sales'),
		purchaseGroups: kindGroups(seller.slug, 'purchases'),
		peopleBuyers: peopleOf(seller.slug, 'sales'),
		peopleSellers: peopleOf(seller.slug, 'purchases'),
		wholesaleReviewPhotos: wholesaleReviewPhotos(seller.slug),
		address: addressOf(seller.slug),
		// Each card in these lists shows only the orders between the two businesses (Joe,
		// 2026-11-30: no Offers, Sales or Purchases rows), so those aren't sent.
		buyers: listed(buyersOf(seller.slug), resellerKindOrder, here).map((buyer) => ({
			...buyer,
			offers: [],
			recentSales: [],
			recentPurchases: [],
			orders: ordersBetween(seller.slug, buyer.slug),
			orderCount: orderCountBetween(seller.slug, buyer.slug)
		})),
		sellers: listed(sellersOf(seller.slug), producerKindOrder, here).map((from) => ({
			...from,
			offers: [],
			recentSales: [],
			recentPurchases: [],
			orders: ordersBetween(from.slug, seller.slug),
			orderCount: orderCountBetween(from.slug, seller.slug)
		}))
	};
}

/** A market's or pickup spot's sheet, by its key; null if there's no such place. */
export function locationDetail(key: string): ExploreLocationDetail | null {
	const location = locationByKey.get(key);
	if (!location || !location.isShownOnPublicMap) return null;
	const addedBy = businessBySlug.get(location.createdBySlug);
	return {
		...placeRef(location),
		locationName: location.locationName,
		addressLine1: location.addressLine1 ?? null,
		postalCode: location.postalCode ?? null,
		photos: placePhotos(location),
		addedBy: addedBy ? businessRef(addedBy, producerKindOrder) : null,
		sellersHere: demoFulfillmentOptions.flatMap((option) => {
			const business = businessBySlug.get(option.sellerSlug);
			return option.locationKey === key && business
				? [
						{
							...listedBusiness(business, producerKindOrder, location.point.coordinates),
							optionName: option.name,
							schedule: option.schedule ?? null
						}
					]
				: [];
		})
	};
}

/** "Farm · Restaurant" from a business's kinds. */
function kindsLabel(kinds: BusinessKind[]): string {
	return kinds.map((kind) => kind.charAt(0).toUpperCase() + kind.slice(1)).join(' · ');
}

/** "Portland, OR", or '' when the town isn't known. */
function townLabel(city: string | null | undefined, region: string | null | undefined): string {
	return [city, region].filter(Boolean).join(', ');
}

/** What each kind of place is called in a suggestion's second line. */
const locationKindLabel: Record<string, string> = {
	farmers_market: 'Farmers market',
	pickup_spot: 'Pickup spot'
};

/** How many of each section to suggest. */
const PER_SECTION = 4;

/**
 * YAYCSA's own suggestions for what's typed, matched everywhere (not just on the map) and
 * closest to `center` first, with names that start with the text before names that only
 * contain it: businesses, markets and pickup spots, and products.
 */
export function suggestionsFor(text: string, center: [number, number]): ExploreSuggestionSections {
	const wanted = normalizeText(text);
	if (wanted.length < 2) return { businesses: [], locations: [], products: [] };

	/** Sorts names that start with the text first, then by distance from the map's center. */
	const rank = (name: string, point: [number, number] | undefined) =>
		(normalizeText(name).startsWith(wanted) ? 0 : 1e9) +
		(point ? metersBetween(center, point) : 5e8);

	// Businesses show as their full card (Joe, 2026-11-27), so only ones with a place on the
	// map (a main location) can be suggested.
	const businesses: ExploreSuggestion[] = demoBusinesses
		.flatMap((business) => {
			const main = mainLocationBySlug.get(business.slug);
			if (!main || !contains(business.name, wanted)) return [];
			return [{ business, main, order: rank(business.name, main.point.coordinates) }];
		})
		.toSorted((a, b) => a.order - b.order)
		.slice(0, PER_SECTION)
		.map(({ business, main }) => ({
			kind: 'business',
			slug: business.slug,
			label: business.name,
			detail: kindsLabel(business.businessKinds),
			town: townLabel(main.city, main.region),
			card: {
				slug: business.slug,
				name: business.name,
				businessKinds: business.businessKinds,
				city: main.city,
				region: main.region,
				point: main.point.coordinates,
				distanceMeters: metersBetween(center, main.point.coordinates),
				...cardExtras(business.slug)
			}
		}));

	const locations: ExploreSuggestion[] = demoLocations
		.filter(
			(location) =>
				location.isShownOnPublicMap &&
				!ownPlaceKinds.has(location.locationKind) &&
				contains(location.locationName, wanted)
		)
		.map((location) => ({
			location,
			order: rank(location.locationName, location.point.coordinates)
		}))
		.toSorted((a, b) => a.order - b.order)
		.slice(0, PER_SECTION)
		.map(({ location }) => ({
			kind: 'location',
			key: location.key,
			label: location.locationName,
			detail: locationKindLabel[location.locationKind] ?? '',
			town: townLabel(location.city, location.region),
			locationKind: location.locationKind,
			card: placeCard(location, center)
		}));

	/** Every product any business has available, with how many have it. */
	const productCounts = new Map<string, number>();
	for (const standIns of Object.values(demoStandIns)) {
		for (const code of standIns.availableBitCodes) {
			productCounts.set(code, (productCounts.get(code) ?? 0) + 1);
		}
	}
	const products: ExploreSuggestion[] = [...productCounts]
		.filter(([code]) => contains(productLabel(code), wanted))
		.toSorted(
			([a], [b]) =>
				Number(!normalizeText(a).startsWith(wanted)) -
					Number(!normalizeText(b).startsWith(wanted)) || a.localeCompare(b)
		)
		.slice(0, PER_SECTION)
		.map(([code, count]) => ({
			kind: 'product',
			code,
			label: productLabel(code),
			detail: `${count} ${count === 1 ? 'business has' : 'businesses have'} it`,
			town: ''
		}));

	return { businesses, locations, products };
}

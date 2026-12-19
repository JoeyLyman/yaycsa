/**
 * What Explore's remote functions (explore.remote.ts) return, for the components that show it.
 * Plain types only, so any component can import them.
 *
 * Coordinates are GeoJSON's [longitude, latitude] everywhere.
 */
import type {
	BusinessKind,
	DemoOrderDeadline,
	DemoSchedule,
	LocationKind
} from '../demo-data/types.ts';

export type { BusinessKind, LocationKind };

/**
 * When a pickup is open: some days of each week, the same hours, within a season (or all
 * year). Wall-clock times at the pickup, e.g. Saturdays 09:00–15:00, 2026-06-13 to 2026-11-21.
 */
export type PickupSchedule = DemoSchedule;

/**
 * When orders close for a pickup or a delivery: how many days before its day, at what time
 * ("HH:MM", wall-clock at the seller). Each fulfillment option has its own (Joe, 2026-12-16).
 */
export type OrderDeadline = DemoOrderDeadline;

/** One recent order between two businesses: when, and what was in it. */
export type ExploreOrder = {
	/** When it was placed (ISO timestamp, UTC). */
	placedAt: string;
	/** What was in it, e.g. { quantity: 20, unit: 'lb', product: 'Leeks' }. */
	lines: { quantity: number; unit: string; product: string }[];
	/**
	 * The other business in the order, when the row mixes several (a card's activity rows,
	 * Joe 2026-11-28): the buyer of a sale, the seller of a purchase.
	 */
	partner?: { slug: string; name: string };
};

/** How many businesses of each kind, e.g. { restaurant: 5, store: 2 }. Kinds with none are left out. */
export type KindCounts = Partial<Record<BusinessKind, number>>;

/** An average rating out of 5 and how many reviews it comes from. */
export type ExploreRating = { stars: number; reviews: number };

/** A rectangle on the map, edges in degrees. */
export type GeoBounds = { west: number; south: number; east: number; north: number };

/** One business in Explore's list: everything its card shows (design/explore.md, "The card"). */
export type ExploreBusiness = {
	slug: string;
	name: string;
	/** What it is, in the order the business gave them. Drives the card's kinds line. */
	businessKinds: BusinessKind[];
	/** Its main location's town and state, e.g. "Albany", "OR". */
	city: string | null;
	region: string | null;
	/** Its main location: its pin, and what distance is measured to. */
	point: [number, number];
	/** From the map's center to its main location, in meters. */
	distanceMeters: number;
	/**
	 * Its rating as a seller (shown on its Sales row) and as a buyer (on its Purchases row), each
	 * null when it hasn't sold or bought (Joe, 2026-11-28). Made up for now: ratings and
	 * reviews don't exist yet.
	 */
	sellerRating: ExploreRating | null;
	buyerRating: ExploreRating | null;
	/** How many sales it has made (a made-up stand-in; not shown for now). */
	salesCount: number;
	/** Average share of its sales it pays YAYCSA, in percent; null when unknown. */
	averagePercentToYaycsa: number | null;
	/** Photo links, best first, shown with referrerpolicy="no-referrer". */
	photos: string[];
	/**
	 * How to get its food, counted from its fulfillment options and its buyers. null when it
	 * doesn't sell, so the card leaves the line out.
	 */
	sells: {
		/**
		 * How many of its offers can be ordered on yaycsa for delivery, for pickup (markets, CSA
		 * spots), and how many can be had on-site (menu-only, bought in person: a farm stand, a
		 * restaurant). An offer with several ways counts under each (Joe, 2026-12-16), like the
		 * checkboxes on its page's Offers tab.
		 */
		delivery: number;
		pickup: number;
		onSite: number;
		/**
		 * The orders it has sold, by the kind of buyer (the kind it passes the food on as).
		 * Orders, not businesses (Joe, 2026-11-28).
		 */
		through: KindCounts;
	} | null;
	/**
	 * The orders it has bought, by the kind of seller. null when it hasn't bought anything.
	 * Orders, not businesses (Joe, 2026-11-28).
	 */
	buys: KindCounts | null;
	/** Its offers, for its card's Offers row (Joe, 2026-11-28; one mini card per offer, 2026-12-16). */
	offers: ExploreOffer[];
	/** Its latest sales to any business, newest first, each naming the buyer (`partner`). */
	recentSales: ExploreOrder[];
	/** Its latest purchases from any business, newest first, each naming the seller. */
	recentPurchases: ExploreOrder[];
};

/** A business mentioned inside a sheet: a buyer, a seller, the one who added a place. */
export type ExploreBusinessRef = {
	slug: string;
	name: string;
	businessKinds: BusinessKind[];
	/** The kind it's grouped under in the sheet's lists (e.g. Our Table buys as a distributor). */
	groupKind: BusinessKind;
	city: string | null;
	region: string | null;
	/** Its main location, or null if it has none (then it has no pin). */
	point: [number, number] | null;
};

/** A place mentioned inside a sheet: a pickup spot, a market, a business's own place. */
export type ExplorePlaceRef = {
	/** The place's key, which opens its sheet. */
	key: string;
	/** What to call it: a market's own name, or "Gathering Together Farm" for a business's own place. */
	name: string;
	locationKind: LocationKind;
	city: string | null;
	region: string | null;
	point: [number, number];
};

/**
 * What a business card shows (the list, the search suggestions, and the lists inside sheets,
 * Joe 2026-11-28). `distanceMeters` is from the map's center in the list and suggestions,
 * from the open business or place in a sheet; null when it can't be measured.
 */
export type ExploreCardBusiness = Pick<
	ExploreBusiness,
	| 'slug'
	| 'name'
	| 'businessKinds'
	| 'city'
	| 'region'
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
> & { distanceMeters: number | null };

/** A business in one of a sheet's lists: its full card, plus its pin and the kind it's listed as. */
export type ExploreListedBusiness = ExploreBusinessRef & ExploreCardBusiness;

/**
 * What a place card shows (Joe, 2026-11-28: pickups look like the business cards): a market,
 * a pickup spot or a business's own place.
 */
export type ExplorePlaceCard = ExplorePlaceRef & {
	/** How many sellers have a pickup there. */
	sellerCount: number;
	/** Photo links, best first; empty when it has none yet (a business's own place uses its photos). */
	photos: string[];
	/** From the map's center (suggestions); null in a sheet. */
	distanceMeters: number | null;
};

/**
 * When and where a delivery runs: the same window on some days of each week, the order
 * deadline, the area it covers and what it costs. Wall-clock times at the seller, like
 * PickupSchedule.
 */
export type ExploreDelivery = {
	/** As the seller names it, e.g. "Portland delivery (Wed)". */
	name: string;
	/** The days it delivers: 0 Sunday … 6 Saturday. Empty if the seller hasn't said. */
	days: number[];
	/** The delivery window, "HH:MM", or null if not given. */
	window: { from: string; to: string } | null;
	/** The order deadline: how many days before the delivery day, at what time ("HH:MM"). */
	orderBy: OrderDeadline | null;
	/** Where it delivers, as the seller says it, e.g. "Portland". */
	area: string | null;
	/** The smallest order it delivers, in cents; null for none. */
	minimumOrderCents: number | null;
	/** What delivery costs, in cents; 0 for free, null if not given. */
	feeCents: number | null;
	/** True when it can be ordered on yaycsa; false for a menu-only offer (see a menu, order another way). */
	ordersOnline: boolean;
};

/**
 * One of a business's offers as a mini card in its card's Offers row (Joe, 2026-12-16): its
 * name ("Wholesale fresh sheet") and how many ways there are to get it, by kind. An offer is
 * one list of items with its prices and amounts; its ways (fulfillment options) each have
 * their own days and order deadline, and the buyer picks one when ordering.
 */
export type ExploreOffer = {
	/** As the seller names it. Unique per seller. */
	name: string;
	/** Its deliveries, its pickups that can be ordered, and its on-site (menu-only) places. */
	delivery: number;
	pickup: number;
	onSite: number;
};

/**
 * One way to get an offer (a fulfillment option, Joe 2026-12-16): a pickup at a place, or a
 * delivery, each with its own days and order deadline.
 */
export type ExploreOfferOption =
	| {
			kind: 'pickup';
			/** As the seller names it, e.g. "PSU market pickup". Unique per seller. */
			name: string;
			/** The place it's at (a market, a pickup spot, the business's own place). */
			place: ExplorePlaceCard;
			/** When it's open; null if the seller hasn't said. */
			schedule: PickupSchedule | null;
			/** When orders close; null for an on-site one, or if the seller hasn't said. */
			orderBy: OrderDeadline | null;
			/**
			 * True when it can be ordered on yaycsa; false for an on-site (menu-only) one: buyers
			 * see what it usually has, come by and buy in person.
			 */
			ordersOnline: boolean;
	  }
	| ({ kind: 'delivery' } & ExploreDelivery);

/**
 * One of a business's offers on its page (Joe, 2026-12-16): its name, its photos, and every
 * way to get it, in the seller's order. Its card and its own sheet show these.
 */
export type ExploreOfferDetail = {
	/** As the seller names it, e.g. "Wholesale fresh sheet". Unique per seller. */
	name: string;
	/** Photo links the seller put on the offer, best first; maybe none. */
	photos: string[];
	/** The ways to get it: at least one. */
	options: ExploreOfferOption[];
};

/**
 * The groups on a business page's Sales and Purchases tabs: each kind of business, and people
 * (Joe, 2026-12-16: people who bought from or sold to it, with reviews like Yelp's).
 */
export type GroupKind = BusinessKind | 'person';

/**
 * One group on a business page's Sales or Purchases tab (Joe, 2026-12-16): its line above
 * the group reads "Restaurants · 95 sales · ★ 4.7". How many orders went to (or came from)
 * that kind of business, or people, and the rating they gave it (null when none).
 */
export type ExploreKindGroup = {
	kind: GroupKind;
	orders: number;
	rating: ExploreRating | null;
};

/**
 * A person who bought from a business, or sold to one, and their review (Joe, 2026-12-16):
 * shown as a review card in its People group, never as a pin.
 */
export type ExplorePersonReview = {
	/** First name and last initial, e.g. "Deborah V.". */
	name: string;
	/** Their stars, 1 to 5. */
	stars: number;
	/** What they wrote. */
	text: string;
	/** When they wrote it (timestamptz, UTC). */
	reviewedAt: string;
	/** Their photos (links), maybe none. */
	photos: string[];
	/** How many orders between them and the business. */
	orders: number;
};

/**
 * A business on another one's Sales or Purchases tab: its card, its latest orders with that
 * business (newest first, a few), and how many orders there are between the two in all
 * (Joe, 2026-12-18: "34 purchases from Gathering Together Farm").
 */
export type ExploreTrader = ExploreListedBusiness & { orders: ExploreOrder[]; orderCount: number };

/** Everything a business's sheet shows (design/explore.md, "Opening a business"). */
export type ExploreBusinessDetail = Omit<ExploreBusiness, 'distanceMeters' | 'point' | 'offers'> & {
	/** Its main location, or null if it has none. */
	point: [number, number] | null;
	/** Its own website, if it has one. */
	website: string | null;
	/**
	 * Its offers in full (Joe, 2026-12-16), in the seller's order: each with every way to get
	 * it (pickups at their places, deliveries), for the Offers tab's cards and the offers' own
	 * sheets.
	 */
	offers: ExploreOfferDetail[];
	/**
	 * How many orders it has sold and bought, counted when asked (no stored counts), for the
	 * Sales and Purchases tabs' numbers (Joe, 2026-11-28).
	 */
	orderCounts: { sales: number; purchases: number };
	/**
	 * The Sales and Purchases tabs' group lines (Joe, 2026-12-16): each kind of business it
	 * sold to / bought from, farms first, then restaurants, stores, distributors, then people.
	 */
	salesGroups: ExploreKindGroup[];
	purchaseGroups: ExploreKindGroup[];
	/** The businesses that bought from it (where to find its food), each with its latest orders. */
	buyers: ExploreTrader[];
	/** The businesses it bought from, each with its latest orders from them. */
	sellers: ExploreTrader[];
	/** People who bought from it, with their reviews, newest first (Joe, 2026-12-16). */
	peopleBuyers: ExplorePersonReview[];
	/** People who sold to it, with their reviews of it as a buyer, newest first. */
	peopleSellers: ExplorePersonReview[];
	/**
	 * Photo links that other businesses added with their reviews of it, as a seller or as a
	 * buyer (Joe, 2026-12-16: the Photos tab's "from wholesale reviews"); maybe none.
	 * Businesses' reviews don't exist yet, so these are made up for now.
	 */
	wholesaleReviewPhotos: string[];
	/**
	 * Its main location's address as written ("33814 Independence Hwy, Philomath, OR
	 * 97370"), for its About (the More menu); null if it has none.
	 */
	address: string | null;
};

/** Everything a market's or pickup spot's sheet shows (simple for now). */
export type ExploreLocationDetail = ExplorePlaceRef & {
	/** The place's own name as its creator wrote it, e.g. "The farm" (name may differ). */
	locationName: string;
	addressLine1: string | null;
	postalCode: string | null;
	/** Photo links, best first; empty when it has none yet. */
	photos: string[];
	/** The seller that added it to the map. */
	addedBy: ExploreBusinessRef | null;
	/** The sellers with a pickup there (as their cards), what each calls it, and when it's open. */
	sellersHere: (ExploreListedBusiness & {
		optionName: string;
		schedule: PickupSchedule | null;
	})[];
};

/**
 * One search suggestion (design/explore.md, "Search"). `label` is its name (a business's,
 * a market's, a town or an address: shown as written, capitals kept) or a product (shown
 * lowercase like the app). The second line is `detail` (lowercase, e.g. "Farmers market",
 * "City") then `town` (as written, e.g. "Albany, OR", "Oregon"), either of which may be ''.
 * Businesses and markets show as their full cards (`card`, Joe 2026-11-27/28); products and
 * places as rows in a shared card.
 */
export type ExploreSuggestion =
	| {
			kind: 'business';
			slug: string;
			label: string;
			detail: string;
			town: string;
			/** Everything its card shows, distance measured from the map's center. */
			card: ExploreBusiness;
	  }
	| {
			kind: 'location';
			key: string;
			label: string;
			detail: string;
			town: string;
			/** A farmers market or a pickup spot: picks its icon. */
			locationKind: LocationKind;
			/** Its card (Joe, 2026-11-28: markets look like business cards), distance from the map's center. */
			card: ExplorePlaceCard;
	  }
	| { kind: 'product'; code: string; label: string; detail: string; town: '' }
	| {
			kind: 'place';
			label: string;
			detail: string;
			town: string;
			/** What sort of place it is, as the address lookup says: "city", "county", "street"… */
			placeKind: string;
			point: [number, number];
			/** The area a town covers, to fit the map to; null for a single address. */
			bounds: GeoBounds | null;
	  };

/** YAYCSA's own suggestions, by section, in the order they're shown. */
export type ExploreSuggestionSections = {
	businesses: ExploreSuggestion[];
	locations: ExploreSuggestion[];
	products: ExploreSuggestion[];
};

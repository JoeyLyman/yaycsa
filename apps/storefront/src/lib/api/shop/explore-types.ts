/**
 * What Explore's remote functions (explore.remote.ts) return, for the components that show it.
 * Plain types only, so any component can import them.
 *
 * Coordinates are GeoJSON's [longitude, latitude] everywhere.
 */
import type { BusinessKind, DemoSchedule, LocationKind } from '../demo-data/types.ts';

export type { BusinessKind, LocationKind };

/**
 * When a pickup is open: some days of each week, the same hours, within a season (or all
 * year). Wall-clock times at the pickup, e.g. Saturdays 09:00–15:00, 2026-06-13 to 2026-11-21.
 */
export type PickupSchedule = DemoSchedule;

/** One recent order between two businesses: when, and what was in it. */
export type ExploreOrder = {
	/** When it was placed (ISO timestamp, UTC). */
	placedAt: string;
	/** What was in it, e.g. { quantity: 20, unit: 'lb', product: 'Leeks' }. */
	lines: { quantity: number; unit: string; product: string }[];
};

/** How many businesses of each kind, e.g. { restaurant: 5, store: 2 }. Kinds with none are left out. */
export type KindCounts = Partial<Record<BusinessKind, number>>;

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
	/** Average rating out of 5, or null if it has none. Made up for now (ratings don't exist yet). */
	rating: number | null;
	/** How many sales it has made. 0 leaves "(N sales)" off the card. */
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
		/** Its own pickup options (farmstand, markets, CSA spots). */
		pickup: number;
		/** Its delivery options. */
		delivery: number;
		/** The businesses that bought from it, each counted once, by the kind it resells as. */
		through: KindCounts;
	} | null;
	/** The businesses it bought from, by kind. null when it hasn't bought anything. */
	buys: KindCounts | null;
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

/** Everything a business's sheet shows (design/explore.md, "Opening a business"). */
export type ExploreBusinessDetail = Omit<ExploreBusiness, 'distanceMeters' | 'point'> & {
	/** Its main location, or null if it has none. */
	point: [number, number] | null;
	/** Its own website, if it has one. */
	website: string | null;
	/**
	 * Its pickup options, each at a place: the option's name (e.g. "PSU market pickup") and
	 * when it's open (null if the seller hasn't said).
	 */
	pickups: (ExplorePlaceRef & { optionName: string; schedule: PickupSchedule | null })[];
	/** Its delivery options' names, e.g. "Portland delivery (Wed)". */
	deliveries: string[];
	/** The businesses that bought from it (where to find its food), each with its latest orders. */
	buyers: (ExploreBusinessRef & { orders: ExploreOrder[] })[];
	/** The businesses it bought from, each with its latest orders from them. */
	sellers: (ExploreBusinessRef & { orders: ExploreOrder[] })[];
};

/** Everything a market's or pickup spot's sheet shows (simple for now). */
export type ExploreLocationDetail = ExplorePlaceRef & {
	/** The place's own name as its creator wrote it, e.g. "The farm" (name may differ). */
	locationName: string;
	addressLine1: string | null;
	postalCode: string | null;
	/** The seller that added it to the map. */
	addedBy: ExploreBusinessRef | null;
	/** The sellers with a pickup there, what each calls it, and when it's open. */
	sellersHere: (ExploreBusinessRef & {
		optionName: string;
		schedule: PickupSchedule | null;
	})[];
};

/**
 * One search suggestion (design/explore.md, "Search"). `label` is its name (a business's,
 * a market's, a town or an address: shown as written, capitals kept) or a product (shown
 * lowercase like the app). The second line is `detail` (lowercase, e.g. "Farmers market",
 * "City") then `town` (as written, e.g. "Albany, OR", "Oregon"), either of which may be ''.
 * A business shows as its full card (`card`, Joe 2026-11-27), the rest as rows.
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

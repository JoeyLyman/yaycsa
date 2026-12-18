/**
 * Shapes for Explore's demo data (design/explore.md, "Demo data").
 *
 * They follow the location plugin's spec (plugins/location-plugin.md) field for field, so a
 * seed script can later load the same records through the Admin API. Records point at each
 * other by slug (a stand-in for ids, which only exist once the records are in Vendure).
 *
 * Facts only, never counts: the card's "14 direct pickup · through 5 restaurants" is
 * counted from fulfillment options and sales, the way it will be from the real data.
 */

/** A GeoJSON point. Coordinates are [longitude, latitude], GeoJSON's order. */
export type GeoPoint = { type: 'Point'; coordinates: [number, number] };

/**
 * What a business is, on the Seller (`businessKinds`, several allowed). Drives the card's
 * kinds line and Explore's filters.
 */
export type BusinessKind = 'farm' | 'store' | 'restaurant' | 'distributor';

/** What a place is (`Location.locationKind`), not what it is to any one seller. */
export type LocationKind =
	'farm' | 'restaurant' | 'store' | 'distributor' | 'farmers_market' | 'farmstand' | 'pickup_spot';

/** Whether other sellers can pick a location, e.g. as their own pickup spot. */
export type OtherSellersCanUse = 'nobody' | 'anyone' | 'on_request';

/** A business: one Vendure Seller record. */
export type DemoBusiness = {
	/** The seller's URL slug: `/@slug`. Also the key other records point at. */
	slug: string;
	/** The business's name, as it writes it. */
	name: string;
	/** What it is. A farm with a farmstand and a lunch counter is all three. */
	businessKinds: BusinessKind[];
	/** Its own website, where its photos come from. */
	website?: string;
	/**
	 * Photo links, best first, taken from the business's own website (Joe, 2026-11-22: local
	 * demo only). Linked, never copied into the repo.
	 */
	photos: string[];
};

/** A place on the map: one `Location` record. */
export type DemoLocation = {
	/** Our key for the place, so fulfillment options can point at it. */
	key: string;
	/**
	 * The seller that created it (`createdBySellerId`), its only link to a seller (Joe,
	 * 2026-11-26: sellers make their own locations). Only it can edit the place.
	 */
	createdBySlug: string;
	/** The place's own name: "The farm", "PSU Farmers Market". */
	locationName: string;
	locationKind: LocationKind;
	addressLine1?: string;
	city: string;
	/** Two-letter state, e.g. "OR", so lists can show "Philomath, OR". */
	region: string;
	postalCode?: string;
	point: GeoPoint;
	/**
	 * Photo links, best first, like a business's (Joe, 2026-11-28: place cards can have
	 * pictures). None yet: a business's own place shows the business's photos instead.
	 */
	photos?: string[];
	/** True for the one pin that stands for its seller on Explore, and that distance is measured to. */
	isMainLocationOfBusiness: boolean;
	/** False only for places the creator alone should see (e.g. a customer's home). */
	isShownOnPublicMap: boolean;
	otherSellersCanUse: OtherSellersCanUse;
};

/** One way to get a seller's food straight from the seller. */
export type DemoFulfillmentOption = {
	/** The seller offering it. */
	sellerSlug: string;
	/** Pickup at a place, or delivery to the buyer. */
	kind: 'pickup' | 'delivery';
	/** As the seller names it: "Portland delivery", "PSU market pickup". */
	name: string;
	/** Where a pickup happens (a DemoLocation key). Deliveries have none. */
	locationKey?: string;
	/** When a pickup is open. */
	schedule?: DemoSchedule;
	/**
	 * When orders for a pickup close: this many days before the pickup day, at this time
	 * ("HH:MM"), like a delivery's (which keeps its own in `delivery`). Left out for an on-site
	 * (menu-only) pickup: nothing is ordered ahead.
	 */
	orderBy?: DemoOrderDeadline;
	/** When and where a delivery runs, and what it costs. */
	delivery?: DemoDeliveryDetails;
	/**
	 * True for a menu-only offer, which is on-site only (Joe, 2026-12-14): buyers see what it
	 * usually has, come by and buy in person; they can't order it on yaycsa. Only pickups.
	 * Left out: it can be ordered online.
	 */
	menuOnly?: boolean;
};

/**
 * When orders close for a pickup or a delivery: how many days before its day, at what time
 * (24-hour "HH:MM", wall-clock at the seller). Every fulfillment option has its own (Joe,
 * 2026-12-16); the offer plugin stores it as a weekday and minutes from midnight.
 */
export type DemoOrderDeadline = { daysBefore: number; time: string };

/**
 * An offer: one list of what a seller has, with its prices and amounts, and the ways to get
 * it (Joe, 2026-12-16). The stand-in for the offer plugin's Offer, which points at several of
 * the seller's fulfillment options (`Offer.fulfillmentOptions`): options that share the same
 * items, amounts and prices belong to one offer, and the buyer picks one of them when
 * ordering. The items themselves aren't in the demo yet.
 */
export type DemoOffer = {
	/** The seller offering it. */
	sellerSlug: string;
	/** As the seller names it: "Wholesale fresh sheet", "CSA share". Unique per seller. */
	name: string;
	/**
	 * The ways to get it: the seller's fulfillment options, by name (DemoFulfillmentOption.name),
	 * in the seller's order.
	 */
	optionNames: string[];
	/**
	 * Photo links the seller put on the offer, best first. Made up for the demo: a few of the
	 * business's own photos.
	 */
	photos: string[];
};

/**
 * A delivery's details (Joe, 2026-11-28: delivery cards say when to order by): the days it
 * runs, its window, the order deadline, the area and the money. Wall-clock times at the
 * seller, like DemoSchedule; money in cents (data-conventions.md). Made up for the demo.
 */
export type DemoDeliveryDetails = {
	/** The days it delivers: 0 Sunday … 6 Saturday. */
	days: number[];
	/** The delivery window, 24-hour "HH:MM". */
	window: { from: string; to: string };
	/** Orders close this many days before the delivery day, at this time ("HH:MM"). */
	orderBy: DemoOrderDeadline;
	/** Where it delivers, as the seller says it, e.g. "Portland". */
	area: string;
	/** The smallest order it delivers, in cents. */
	minimumOrderCents?: number;
	/** What delivery costs, in cents; 0 for free. */
	feeCents?: number;
};

/**
 * When a pickup is open: the same hours on some days of each week, within a season. Shown
 * as "Saturdays 9am – 3pm · Jun 13 – Nov 21" (Joe, 2026-11-27).
 *
 * Wall-clock times and calendar days at the pickup (Pacific time), the way a seller states
 * them. When fulfillment options are real, their windows are stored as timestamptz like
 * every other time (data-conventions.md); this is only the demo's stand-in.
 */
export type DemoSchedule = {
	/** The days of the week it's open: 0 Sunday … 6 Saturday. */
	days: number[];
	/** Opening and closing time, 24-hour "HH:MM", e.g. "09:00", "15:00". */
	opens: string;
	closes: string;
	/** The season's first and last day, "YYYY-MM-DD"; left out when it's open all year. */
	season?: { from: string; to: string };
};

/** One quantity of one product in an order, e.g. 20 lb of leeks. */
export type DemoOrderLine = {
	/** The product, as a taxonomy bit code (server/src/seed-taxonomy.ts), e.g. "leeks". */
	bitCode: string;
	quantity: number;
	/** "lb", "ct" (a count of bunches or heads), "dz" (dozen), "gal". */
	unit: string;
};

/** One order a business placed with another: the stand-in for real orders. Made up. */
export type DemoOrder = {
	sellerSlug: string;
	buyerSlug: string;
	/** When it was placed (ISO timestamp, UTC). */
	placedAt: string;
	lines: DemoOrderLine[];
};

/**
 * A business buying from another, the stand-in for orders. "Through 5 restaurants" counts the
 * distinct restaurant buyers of a seller within the date range; the business panel shows
 * their pins.
 */
export type DemoSale = {
	sellerSlug: string;
	buyerSlug: string;
	/** When the latest order between them was placed (ISO timestamp, UTC). */
	lastSoldAt: string;
	/**
	 * What the buyer gets from this seller (taxonomy bit codes), when it's only some of what
	 * the seller has, e.g. GTF buys only meat from Deck Family Farm. Orders pick from these.
	 */
	products?: string[];
};

/** An average rating out of 5 and how many reviews it comes from. */
export type DemoRating = { stars: number; reviews: number };

/**
 * A person who bought from a business (`sales`, the person reviews it as a seller) or sold
 * to one (`purchases`, the person reviews it as a buyer), and their review (Joe, 2026-12-16).
 * Made up for the demo (people.ts). No place: a person never gets a pin.
 */
export type DemoPersonReview = {
	/** The business they bought from or sold to. */
	businessSlug: string;
	/** `sales`: they bought from it; `purchases`: it bought from them. */
	side: 'sales' | 'purchases';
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
 * Numbers that will be counted from data the app doesn't have yet. Made up for the demo, and
 * never stored by the seed script.
 */
export type DemoStandIns = {
	/**
	 * Its rating as a seller (from the businesses that bought from it) and as a buyer (from the
	 * ones it bought from), each null when it hasn't sold or bought (Joe, 2026-11-28: seller
	 * and buyer reviews). Ratings don't exist yet (features/seller-trust.md).
	 */
	sellerRating: DemoRating | null;
	buyerRating: DemoRating | null;
	/** How many sales it has made; later counted from orders. */
	salesCount: number;
	/** Average share of its sales it pays YAYCSA, in percent (features/pricing-model.md). */
	averagePercentToYaycsa: number;
	/**
	 * What it has available right now, as taxonomy bit codes (server/src/seed-taxonomy.ts),
	 * e.g. "leeks". Later this comes from its live offers. Searching for a product narrows the
	 * list to businesses that have it.
	 */
	availableBitCodes: string[];
};

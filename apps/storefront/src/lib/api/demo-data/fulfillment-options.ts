import type {
	DemoDeliveryDetails,
	DemoFulfillmentOption,
	DemoOrderDeadline,
	DemoSchedule
} from './types.ts';

/**
 * When orders for a pickup close, unless the seller says otherwise: 5pm, two days before the
 * pickup day (Thursday 5pm for a Saturday market). Made up for the demo (Joe, 2026-12-16:
 * every fulfillment option has its own dates and cutoff).
 */
const twoDaysAhead: DemoOrderDeadline = { daysBefore: 2, time: '17:00' };

/**
 * Shorthand for a pickup option at a place (a DemoLocation key), open on a schedule, with
 * orders closing at `orderBy` (two days ahead at 5pm when left out).
 */
function pickup(
	sellerSlug: string,
	name: string,
	locationKey: string,
	schedule?: DemoSchedule,
	orderBy: DemoOrderDeadline = twoDaysAhead
): DemoFulfillmentOption {
	return { sellerSlug, kind: 'pickup', name, locationKey, schedule, orderBy };
}

/** Shorthand for a delivery option and its details. */
function delivery(
	sellerSlug: string,
	name: string,
	details: DemoDeliveryDetails
): DemoFulfillmentOption {
	return { sellerSlug, kind: 'delivery', name, delivery: details };
}

/**
 * Marks a pickup menu-only, which means on-site only: buyers see what it usually has, come by
 * and buy in person; it can't be ordered on yaycsa. The demo mixes both for every seller
 * (Joe, 2026-12-01: GTF's restaurant has no online ordering, its produce deliveries do).
 * Deliveries can all be ordered (Joe, 2026-12-14: "on-site" doesn't fit a delivery).
 */
function menuOnly(option: DemoFulfillmentOption): DemoFulfillmentOption {
	// Nothing is ordered ahead, so there's no order deadline.
	return { ...option, orderBy: undefined, menuOnly: true };
}

/**
 * Shorthand for a delivery's details: these days (0 Sunday … 6 Saturday) between these
 * times, orders closing `daysBefore` days ahead at `orderTime`, to this area, with a minimum
 * order and a fee in whole dollars (stored in cents). Made up for the demo (Joe, 2026-11-28).
 */
function runs(
	days: number[],
	[from, to]: [string, string],
	[daysBefore, orderTime]: [number, string],
	area: string,
	minimumDollars?: number,
	feeDollars?: number
): DemoDeliveryDetails {
	return {
		days,
		window: { from, to },
		orderBy: { daysBefore, time: orderTime },
		area,
		minimumOrderCents: minimumDollars === undefined ? undefined : minimumDollars * 100,
		feeCents: feeDollars === undefined ? undefined : feeDollars * 100
	};
}

/** Shorthand for a schedule: these days (0 Sunday … 6 Saturday), these hours, this season. */
function weekly(days: number[], opens: string, closes: string, from?: string, to?: string) {
	return { days, opens, closes, season: from && to ? { from, to } : undefined };
}

/*
	When each pickup is open. Made up for the demo (Joe, 2026-11-27: show a pickup's days,
	hours and season), close to each market's usual day; check them before real buyers see
	them. Seasons are 2026's.
*/
const psuMarket = weekly([6], '08:30', '14:00');
const corvallisMarket = weekly([6], '09:00', '13:00', '2026-04-18', '2026-11-21');
const beavertonMarket = weekly([6], '09:00', '15:00', '2026-06-13', '2026-11-21');
const newportMarket = weekly([6], '09:00', '13:00', '2026-03-21', '2026-10-31');
const hillsdaleMarket = weekly([0], '10:00', '14:00');
const shemanskiMarket = weekly([3], '10:00', '14:00', '2026-05-06', '2026-11-18');
const kingMarket = weekly([0], '10:00', '14:00', '2026-05-03', '2026-11-22');
const albanyMarket = weekly([6], '09:00', '13:00', '2026-04-18', '2026-11-21');
/** GTF's CSA pickups: one afternoon a week, June to mid-November. */
const csaWednesday = weekly([3], '15:00', '18:00', '2026-06-03', '2026-11-18');
const csaThursday = weekly([4], '16:00', '19:00', '2026-06-04', '2026-11-19');
const csaTuesday = weekly([2], '16:00', '19:00', '2026-06-02', '2026-11-17');

const gtf = 'gathering-together-farm';

/**
 * Every way to get a seller's food straight from the seller.
 *
 * GTF's are real: the restaurant fresh sheet in design/stories.md (deliveries, market
 * pickups, farm pickup) and the CSA pickup sites on gatheringtogetherfarm.com
 * (/pick-up-locations, read 2026-11-22). The other farms' markets come from the Portland and
 * Corvallis-Albany market directories; their deliveries are made up. Every schedule is made up.
 */
export const demoFulfillmentOptions: DemoFulfillmentOption[] = [
	// Gathering Together Farm
	// The farm stand and restaurant: no online ordering yet.
	menuOnly(
		pickup(gtf, 'Farm pickup', 'gathering-together-farm', weekly([2, 3, 4, 5, 6], '10:00', '17:00'))
	),
	pickup(gtf, 'PSU market pickup', 'psu-farmers-market', psuMarket),
	pickup(gtf, 'Corvallis market pickup', 'corvallis-farmers-market', corvallisMarket),
	pickup(gtf, 'Beaverton market pickup', 'beaverton-farmers-market', beavertonMarket),
	menuOnly(pickup(gtf, 'Newport market pickup', 'newport-farmers-market', newportMarket)),
	menuOnly(pickup(gtf, 'Hillsdale market pickup', 'hillsdale-farmers-market', hillsdaleMarket)),
	pickup(
		gtf,
		'CSA pickup: NW Hills Community Church',
		'csa-nw-hills-community-church',
		csaWednesday
	),
	pickup(gtf, 'CSA pickup: Newport Wednesday', 'csa-newport', csaWednesday),
	pickup(gtf, 'CSA pickup: Spring Garden Park', 'csa-spring-garden-park', csaThursday),
	pickup(gtf, 'CSA pickup: NE Hassalo St', 'csa-ne-hassalo', csaThursday),
	pickup(gtf, 'CSA pickup: Sellwood Community House', 'csa-sellwood-community-house', csaThursday),
	pickup(gtf, 'CSA pickup: SE 25th Ave', 'csa-se-25th', csaTuesday),
	pickup(gtf, 'CSA pickup: Irvington', 'csa-irvington', csaTuesday),
	pickup(gtf, 'CSA pickup: G-Love', 'g-love', csaWednesday),
	delivery(
		gtf,
		'Portland delivery (Wed)',
		runs([3], ['08:00', '12:00'], [2, '17:00'], 'Portland', 150, 0)
	),
	delivery(
		gtf,
		'Corvallis delivery (Tue)',
		runs([2], ['09:00', '13:00'], [1, '17:00'], 'Corvallis and Albany', 75, 0)
	),
	delivery(
		gtf,
		'Corvallis delivery (Thu)',
		runs([4], ['09:00', '13:00'], [1, '17:00'], 'Corvallis and Albany', 75, 0)
	),

	// Neighboring farms
	pickup('groundwork-organics', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	pickup(
		'groundwork-organics',
		'Shemanski market pickup',
		'shemanski-farmers-market',
		shemanskiMarket
	),
	menuOnly(pickup('groundwork-organics', 'King market pickup', 'king-farmers-market', kingMarket)),
	delivery(
		'groundwork-organics',
		'Portland delivery',
		runs([2, 5], ['07:00', '11:00'], [1, '12:00'], 'Portland', 200, 0)
	),
	delivery(
		'groundwork-organics',
		'Eugene delivery',
		runs([4], ['08:00', '12:00'], [1, '12:00'], 'Eugene and Springfield', 100, 15)
	),

	menuOnly(
		pickup('deck-family-farm', 'Farm pickup', 'deck-family-farm', weekly([5, 6], '10:00', '16:00'))
	),
	pickup('deck-family-farm', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	pickup('deck-family-farm', 'King market pickup', 'king-farmers-market', kingMarket),
	delivery(
		'deck-family-farm',
		'Portland delivery',
		runs([4], ['10:00', '15:00'], [2, '18:00'], 'Portland', 150, 25)
	),
	delivery(
		'deck-family-farm',
		'Eugene delivery',
		runs([3], ['10:00', '14:00'], [1, '18:00'], 'Eugene', 100, 15)
	),
	delivery(
		'deck-family-farm',
		'Corvallis delivery',
		runs([2], ['10:00', '14:00'], [1, '18:00'], 'Corvallis', 100, 15)
	),

	pickup('sunrise-organic-farm', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	menuOnly(
		pickup(
			'sunrise-organic-farm',
			'Shemanski market pickup',
			'shemanski-farmers-market',
			shemanskiMarket
		)
	),
	delivery(
		'sunrise-organic-farm',
		'Portland delivery',
		runs([3], ['07:00', '11:00'], [2, '12:00'], 'Portland', 150, 0)
	),

	menuOnly(
		pickup(
			'berkeys-blueberries',
			'U-pick and farm pickup',
			'berkeys-blueberries',
			weekly([0, 1, 2, 3, 4, 5, 6], '08:00', '18:00', '2026-07-01', '2026-08-31')
		)
	),
	pickup(
		'berkeys-blueberries',
		'Corvallis market pickup',
		'corvallis-farmers-market',
		corvallisMarket
	),
	menuOnly(
		pickup('berkeys-blueberries', 'Albany market pickup', 'albany-farmers-market', albanyMarket)
	),

	menuOnly(
		pickup('anchor-ranch-farm', 'Farm pickup', 'anchor-ranch-farm', weekly([6], '10:00', '14:00'))
	),
	pickup('anchor-ranch-farm', 'Albany market pickup', 'albany-farmers-market', albanyMarket),

	menuOnly(
		pickup('fraga-farmstead-creamery', 'PSU market pickup', 'psu-farmers-market', psuMarket)
	),
	delivery(
		'fraga-farmstead-creamery',
		'Portland delivery',
		runs([5], ['09:00', '13:00'], [2, '17:00'], 'Portland', 100, 10)
	),

	menuOnly(
		pickup('lady-lane-farm', 'Farm stand', 'lady-lane-farm', weekly([4, 5, 6], '10:00', '17:00'))
	),
	pickup('lady-lane-farm', 'PSU market pickup', 'psu-farmers-market', psuMarket),

	menuOnly(
		pickup(
			'kiyokawa-family-orchards',
			'Farm stand',
			'kiyokawa-family-orchards',
			weekly([0, 1, 2, 3, 4, 5, 6], '09:00', '17:00', '2026-08-01', '2026-10-31')
		)
	),
	pickup('kiyokawa-family-orchards', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	menuOnly(
		pickup('kiyokawa-family-orchards', 'King market pickup', 'king-farmers-market', kingMarket)
	),
	delivery(
		'kiyokawa-family-orchards',
		'Portland delivery',
		runs([2, 5], ['08:00', '13:00'], [1, '15:00'], 'Portland', 250, 0)
	),

	menuOnly(pickup('helvetia-creamery', 'PSU market pickup', 'psu-farmers-market', psuMarket)),

	pickup('winters-farms', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	menuOnly(pickup('winters-farms', 'King market pickup', 'king-farmers-market', kingMarket)),

	pickup('totum-farm', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	delivery(
		'totum-farm',
		'Portland delivery',
		runs([4], ['09:00', '12:00'], [2, '17:00'], 'Portland', 100, 20)
	),

	menuOnly(
		pickup(
			'midway-farms',
			'Farm stand',
			'midway-farms',
			weekly([1, 2, 3, 4, 5, 6], '09:00', '18:00')
		)
	),
	pickup('midway-farms', 'Corvallis market pickup', 'corvallis-farmers-market', corvallisMarket),

	pickup('westwind-gardens', 'PSU market pickup', 'psu-farmers-market', psuMarket),

	menuOnly(
		pickup('our-table', 'Farm store', 'our-table', weekly([2, 3, 4, 5, 6], '10:00', '18:00'))
	),
	delivery(
		'our-table',
		'Portland delivery',
		runs([2, 4], ['08:00', '12:00'], [1, '14:00'], 'Portland', 150, 0)
	),

	// Distributors
	delivery(
		'organically-grown-company',
		'Portland delivery',
		runs([1, 2, 3, 4, 5], ['05:00', '10:00'], [1, '18:00'], 'Portland metro', 250, 25)
	),
	delivery(
		'organically-grown-company',
		'Willamette Valley delivery',
		runs([2, 4], ['06:00', '12:00'], [1, '18:00'], 'Salem to Eugene', 300, 35)
	),
	delivery(
		'gorge-farmer-collective',
		'Portland delivery',
		runs([3, 6], ['08:00', '12:00'], [2, '12:00'], 'Portland', 150, 20)
	),
	delivery(
		'gorge-farmer-collective',
		'Hood River delivery',
		runs([2, 5], ['09:00', '13:00'], [1, '12:00'], 'Hood River and The Dalles', 75, 0)
	)
];

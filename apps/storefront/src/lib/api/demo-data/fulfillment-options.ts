import type { DemoFulfillmentOption, DemoSchedule } from './types.ts';

/** Shorthand for a pickup option at a place (a DemoLocation key), open on a schedule. */
function pickup(
	sellerSlug: string,
	name: string,
	locationKey: string,
	schedule?: DemoSchedule
): DemoFulfillmentOption {
	return { sellerSlug, kind: 'pickup', name, locationKey, schedule };
}

/** Shorthand for a delivery option. */
function delivery(sellerSlug: string, name: string): DemoFulfillmentOption {
	return { sellerSlug, kind: 'delivery', name };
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
	pickup(gtf, 'Farm pickup', 'gathering-together-farm', weekly([2, 3, 4, 5, 6], '10:00', '17:00')),
	pickup(gtf, 'PSU market pickup', 'psu-farmers-market', psuMarket),
	pickup(gtf, 'Corvallis market pickup', 'corvallis-farmers-market', corvallisMarket),
	pickup(gtf, 'Beaverton market pickup', 'beaverton-farmers-market', beavertonMarket),
	pickup(gtf, 'Newport market pickup', 'newport-farmers-market', newportMarket),
	pickup(gtf, 'Hillsdale market pickup', 'hillsdale-farmers-market', hillsdaleMarket),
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
	delivery(gtf, 'Portland delivery (Wed)'),
	delivery(gtf, 'Corvallis delivery (Tue)'),
	delivery(gtf, 'Corvallis delivery (Thu)'),

	// Neighboring farms
	pickup('groundwork-organics', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	pickup(
		'groundwork-organics',
		'Shemanski market pickup',
		'shemanski-farmers-market',
		shemanskiMarket
	),
	pickup('groundwork-organics', 'King market pickup', 'king-farmers-market', kingMarket),
	delivery('groundwork-organics', 'Portland delivery'),
	delivery('groundwork-organics', 'Eugene delivery'),

	pickup('deck-family-farm', 'Farm pickup', 'deck-family-farm', weekly([5, 6], '10:00', '16:00')),
	pickup('deck-family-farm', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	pickup('deck-family-farm', 'King market pickup', 'king-farmers-market', kingMarket),
	delivery('deck-family-farm', 'Portland delivery'),
	delivery('deck-family-farm', 'Eugene delivery'),
	delivery('deck-family-farm', 'Corvallis delivery'),

	pickup('sunrise-organic-farm', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	pickup(
		'sunrise-organic-farm',
		'Shemanski market pickup',
		'shemanski-farmers-market',
		shemanskiMarket
	),
	delivery('sunrise-organic-farm', 'Portland delivery'),

	pickup(
		'berkeys-blueberries',
		'U-pick and farm pickup',
		'berkeys-blueberries',
		weekly([0, 1, 2, 3, 4, 5, 6], '08:00', '18:00', '2026-07-01', '2026-08-31')
	),
	pickup(
		'berkeys-blueberries',
		'Corvallis market pickup',
		'corvallis-farmers-market',
		corvallisMarket
	),
	pickup('berkeys-blueberries', 'Albany market pickup', 'albany-farmers-market', albanyMarket),

	pickup('anchor-ranch-farm', 'Farm pickup', 'anchor-ranch-farm', weekly([6], '10:00', '14:00')),
	pickup('anchor-ranch-farm', 'Albany market pickup', 'albany-farmers-market', albanyMarket),

	pickup('fraga-farmstead-creamery', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	delivery('fraga-farmstead-creamery', 'Portland delivery'),

	pickup('lady-lane-farm', 'Farm stand', 'lady-lane-farm', weekly([4, 5, 6], '10:00', '17:00')),
	pickup('lady-lane-farm', 'PSU market pickup', 'psu-farmers-market', psuMarket),

	pickup(
		'kiyokawa-family-orchards',
		'Farm stand',
		'kiyokawa-family-orchards',
		weekly([0, 1, 2, 3, 4, 5, 6], '09:00', '17:00', '2026-08-01', '2026-10-31')
	),
	pickup('kiyokawa-family-orchards', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	pickup('kiyokawa-family-orchards', 'King market pickup', 'king-farmers-market', kingMarket),
	delivery('kiyokawa-family-orchards', 'Portland delivery'),

	pickup('helvetia-creamery', 'PSU market pickup', 'psu-farmers-market', psuMarket),

	pickup('winters-farms', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	pickup('winters-farms', 'King market pickup', 'king-farmers-market', kingMarket),

	pickup('totum-farm', 'PSU market pickup', 'psu-farmers-market', psuMarket),
	delivery('totum-farm', 'Portland delivery'),

	pickup(
		'midway-farms',
		'Farm stand',
		'midway-farms',
		weekly([1, 2, 3, 4, 5, 6], '09:00', '18:00')
	),
	pickup('midway-farms', 'Corvallis market pickup', 'corvallis-farmers-market', corvallisMarket),

	pickup('westwind-gardens', 'PSU market pickup', 'psu-farmers-market', psuMarket),

	pickup('our-table', 'Farm store', 'our-table', weekly([2, 3, 4, 5, 6], '10:00', '18:00')),
	delivery('our-table', 'Portland delivery'),

	// Distributors
	delivery('organically-grown-company', 'Portland delivery'),
	delivery('organically-grown-company', 'Willamette Valley delivery'),
	delivery('gorge-farmer-collective', 'Portland delivery'),
	delivery('gorge-farmer-collective', 'Hood River delivery')
];

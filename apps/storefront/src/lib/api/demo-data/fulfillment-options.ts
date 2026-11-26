import type { DemoFulfillmentOption } from './types.ts';

/** Shorthand for a pickup option at a place (a DemoLocation key). */
function pickup(sellerSlug: string, name: string, locationKey: string): DemoFulfillmentOption {
	return { sellerSlug, kind: 'pickup', name, locationKey };
}

/** Shorthand for a delivery option. */
function delivery(sellerSlug: string, name: string): DemoFulfillmentOption {
	return { sellerSlug, kind: 'delivery', name };
}

const gtf = 'gathering-together-farm';

/**
 * Every way to get a seller's food straight from the seller.
 *
 * GTF's are real: the restaurant fresh sheet in design/stories.md (deliveries, market
 * pickups, farm pickup) and the CSA pickup sites on gatheringtogetherfarm.com
 * (/pick-up-locations, read 2026-11-22). The other farms' markets come from the Portland and
 * Corvallis-Albany market directories; their deliveries are made up.
 */
export const demoFulfillmentOptions: DemoFulfillmentOption[] = [
	// Gathering Together Farm
	pickup(gtf, 'Farm pickup', 'gathering-together-farm'),
	pickup(gtf, 'PSU market pickup', 'psu-farmers-market'),
	pickup(gtf, 'Corvallis market pickup', 'corvallis-farmers-market'),
	pickup(gtf, 'Beaverton market pickup', 'beaverton-farmers-market'),
	pickup(gtf, 'Newport market pickup', 'newport-farmers-market'),
	pickup(gtf, 'Hillsdale market pickup', 'hillsdale-farmers-market'),
	pickup(gtf, 'CSA pickup: NW Hills Community Church', 'csa-nw-hills-community-church'),
	pickup(gtf, 'CSA pickup: Newport Wednesday', 'csa-newport'),
	pickup(gtf, 'CSA pickup: Spring Garden Park', 'csa-spring-garden-park'),
	pickup(gtf, 'CSA pickup: NE Hassalo St', 'csa-ne-hassalo'),
	pickup(gtf, 'CSA pickup: Sellwood Community House', 'csa-sellwood-community-house'),
	pickup(gtf, 'CSA pickup: SE 25th Ave', 'csa-se-25th'),
	pickup(gtf, 'CSA pickup: Irvington', 'csa-irvington'),
	pickup(gtf, 'CSA pickup: G-Love', 'g-love'),
	delivery(gtf, 'Portland delivery (Wed)'),
	delivery(gtf, 'Corvallis delivery (Tue)'),
	delivery(gtf, 'Corvallis delivery (Thu)'),

	// Neighboring farms
	pickup('groundwork-organics', 'PSU market pickup', 'psu-farmers-market'),
	pickup('groundwork-organics', 'Shemanski market pickup', 'shemanski-farmers-market'),
	pickup('groundwork-organics', 'King market pickup', 'king-farmers-market'),
	delivery('groundwork-organics', 'Portland delivery'),
	delivery('groundwork-organics', 'Eugene delivery'),

	pickup('deck-family-farm', 'Farm pickup', 'deck-family-farm'),
	pickup('deck-family-farm', 'PSU market pickup', 'psu-farmers-market'),
	pickup('deck-family-farm', 'King market pickup', 'king-farmers-market'),
	delivery('deck-family-farm', 'Portland delivery'),
	delivery('deck-family-farm', 'Eugene delivery'),
	delivery('deck-family-farm', 'Corvallis delivery'),

	pickup('sunrise-organic-farm', 'PSU market pickup', 'psu-farmers-market'),
	pickup('sunrise-organic-farm', 'Shemanski market pickup', 'shemanski-farmers-market'),
	delivery('sunrise-organic-farm', 'Portland delivery'),

	pickup('berkeys-blueberries', 'U-pick and farm pickup', 'berkeys-blueberries'),
	pickup('berkeys-blueberries', 'Corvallis market pickup', 'corvallis-farmers-market'),
	pickup('berkeys-blueberries', 'Albany market pickup', 'albany-farmers-market'),

	pickup('anchor-ranch-farm', 'Farm pickup', 'anchor-ranch-farm'),
	pickup('anchor-ranch-farm', 'Albany market pickup', 'albany-farmers-market'),

	pickup('fraga-farmstead-creamery', 'PSU market pickup', 'psu-farmers-market'),
	delivery('fraga-farmstead-creamery', 'Portland delivery'),

	pickup('lady-lane-farm', 'Farm stand', 'lady-lane-farm'),
	pickup('lady-lane-farm', 'PSU market pickup', 'psu-farmers-market'),

	pickup('kiyokawa-family-orchards', 'Farm stand', 'kiyokawa-family-orchards'),
	pickup('kiyokawa-family-orchards', 'PSU market pickup', 'psu-farmers-market'),
	pickup('kiyokawa-family-orchards', 'King market pickup', 'king-farmers-market'),
	delivery('kiyokawa-family-orchards', 'Portland delivery'),

	pickup('helvetia-creamery', 'PSU market pickup', 'psu-farmers-market'),

	pickup('winters-farms', 'PSU market pickup', 'psu-farmers-market'),
	pickup('winters-farms', 'King market pickup', 'king-farmers-market'),

	pickup('totum-farm', 'PSU market pickup', 'psu-farmers-market'),
	delivery('totum-farm', 'Portland delivery'),

	pickup('midway-farms', 'Farm stand', 'midway-farms'),
	pickup('midway-farms', 'Corvallis market pickup', 'corvallis-farmers-market'),

	pickup('westwind-gardens', 'PSU market pickup', 'psu-farmers-market'),

	pickup('our-table', 'Farm store', 'our-table'),
	delivery('our-table', 'Portland delivery'),

	// Distributors
	delivery('organically-grown-company', 'Portland delivery'),
	delivery('organically-grown-company', 'Willamette Valley delivery'),
	delivery('gorge-farmer-collective', 'Portland delivery'),
	delivery('gorge-farmer-collective', 'Hood River delivery')
];

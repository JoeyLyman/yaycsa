import { demoBusinesses } from './businesses.ts';
import type { DemoOffer } from './types.ts';

/** How many photos each made-up offer carries, at most. */
const PHOTOS_PER_OFFER = 2;

/** How many photos each seller's offers have taken so far, while the list below is built. */
const photosTakenSoFar = new Map<string, number>();

/**
 * Shorthand for an offer and the ways to get it (the seller's fulfillment options, by name,
 * fulfillment-options.ts). Its photos are made up: until offers have their own, each takes up
 * to two of the photos found on the business's website, from the end of its list. A photo
 * belongs to one place only, the business or one offer (Joe, 2026-12-20), so the business
 * keeps the rest (photos.ts): offers take at most a third, never its cover (the first). A
 * seller with few photos leaves its later offers without any.
 */
function offer(sellerSlug: string, name: string, optionNames: string[]): DemoOffer {
	const all = demoBusinesses.find((business) => business.slug === sellerSlug)?.photos ?? [];
	const taken = photosTakenSoFar.get(sellerSlug) ?? 0;
	const mayTake = Math.floor(all.length / 3);
	const count = Math.max(0, Math.min(PHOTOS_PER_OFFER, mayTake - taken));
	photosTakenSoFar.set(sellerSlug, taken + count);
	// From the end: the last `taken` photos are earlier offers'; this one takes the next ones in.
	const photos = all.slice(all.length - taken - count, all.length - taken);
	return { sellerSlug, name, optionNames, photos };
}

const gtf = 'gathering-together-farm';

/**
 * Every seller's offers (Joe, 2026-12-16): an offer is one list of items with its prices and
 * amounts, and it can be had in several ways, each fulfillment option with its own days and
 * order deadline. So options that share a list sit on one offer, and the buyer picks one when
 * ordering.
 *
 * Made up for the demo, around what each seller's options suggest: wholesale buyers order from
 * a fresh sheet for delivery or a market pickup, CSA members pick up a share, and a farm stand
 * or market booth is on-site only (come by and buy). The names are plain, so they say nothing
 * untrue about the real businesses. The items aren't in the demo yet.
 */
export const demoOffers: DemoOffer[] = [
	// Gathering Together Farm
	offer(gtf, 'Wholesale fresh sheet', [
		'Portland delivery (Wed)',
		'Corvallis delivery (Tue)',
		'Corvallis delivery (Thu)',
		'PSU market pickup',
		'Corvallis market pickup',
		'Beaverton market pickup'
	]),
	offer(gtf, 'CSA share', [
		'CSA pickup: NW Hills Community Church',
		'CSA pickup: Newport Wednesday',
		'CSA pickup: Spring Garden Park',
		'CSA pickup: NE Hassalo St',
		'CSA pickup: Sellwood Community House',
		'CSA pickup: SE 25th Ave',
		'CSA pickup: Irvington',
		'CSA pickup: G-Love'
	]),
	offer(gtf, 'Farm stand and market booths', [
		'Farm pickup',
		'Newport market pickup',
		'Hillsdale market pickup'
	]),

	// Neighboring farms
	offer('groundwork-organics', 'Fresh sheet', [
		'Portland delivery',
		'Eugene delivery',
		'PSU market pickup',
		'Shemanski market pickup',
		'King market pickup'
	]),

	offer('deck-family-farm', 'Fresh sheet', [
		'Portland delivery',
		'Eugene delivery',
		'Corvallis delivery',
		'PSU market pickup',
		'King market pickup'
	]),
	offer('deck-family-farm', 'Farm store', ['Farm pickup']),

	offer('sunrise-organic-farm', 'Fresh sheet', [
		'Portland delivery',
		'PSU market pickup',
		'Shemanski market pickup'
	]),

	offer('berkeys-blueberries', 'Market pre-orders', ['Corvallis market pickup']),
	offer('berkeys-blueberries', 'U-pick and market booth', [
		'U-pick and farm pickup',
		'Albany market pickup'
	]),

	offer('anchor-ranch-farm', 'Fresh sheet', ['Albany market pickup', 'Farm pickup']),

	offer('fraga-farmstead-creamery', 'Fresh sheet', ['Portland delivery', 'PSU market pickup']),

	offer('lady-lane-farm', 'Fresh sheet', ['PSU market pickup', 'Farm stand']),

	offer('kiyokawa-family-orchards', 'Fresh sheet', [
		'Portland delivery',
		'PSU market pickup',
		'Farm stand',
		'King market pickup'
	]),

	offer('helvetia-creamery', 'Market booth', ['PSU market pickup']),

	offer('winters-farms', 'Fresh sheet', ['PSU market pickup', 'King market pickup']),

	offer('totum-farm', 'Fresh sheet', ['Portland delivery', 'PSU market pickup']),

	offer('midway-farms', 'Market pre-orders', ['Corvallis market pickup']),
	offer('midway-farms', 'Farm stand', ['Farm stand']),

	offer('westwind-gardens', 'Market pre-orders', ['PSU market pickup']),

	offer('our-table', 'Wholesale fresh sheet', ['Portland delivery']),
	offer('our-table', 'Farm store', ['Farm store']),

	// Distributors
	offer('organically-grown-company', 'Wholesale availability', [
		'Portland delivery',
		'Willamette Valley delivery'
	]),
	offer('gorge-farmer-collective', 'Weekly availability', [
		'Portland delivery',
		'Hood River delivery'
	])
];

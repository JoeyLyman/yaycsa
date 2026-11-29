import type { DemoSale } from './types.ts';

/**
 * Every buyer of one seller, all with the same latest order date (ISO, UTC), and optionally
 * only some of the seller's products.
 */
function soldTo(
	sellerSlug: string,
	lastSoldAt: string,
	buyerSlugs: string[],
	products?: string[]
): DemoSale[] {
	return buyerSlugs.map((buyerSlug) => ({ sellerSlug, buyerSlug, lastSoldAt, products }));
}

const gtf = 'gathering-together-farm';

/**
 * Who has bought from whom: the stand-in for orders.
 *
 * GTF's buyers are real (Joe's list and the partner logos on gatheringtogetherfarm.com,
 * 2026-11-22). Everyone else's are made up, for the demo only.
 */
export const demoSales: DemoSale[] = [
	// Gathering Together Farm: Corvallis and Newport
	...soldTo('gathering-together-farm', '2026-11-19T16:00:00Z', [
		'del-alma',
		'tacovino',
		'squirrels-tavern',
		'first-alternative-coop',
		'market-of-choice',
		'oceana-coop'
	]),
	// Gathering Together Farm: Portland, Wednesday delivery
	...soldTo('gathering-together-farm', '2026-11-18T18:00:00Z', [
		'tacovore',
		'coquine',
		'rubinette',
		'tastebud',
		'higgins',
		'red-sauce-pizza',
		'lovelys-fifty-fifty',
		'coopers-hall',
		'g-love',
		'shalom-yall',
		'yalla',
		'kens-artisan-pizza',
		'harlow',
		'baker-and-spice',
		'grand-central-bakery',
		'obon',
		'multnomah-whiskey-library',
		'peoples-food-coop',
		'alberta-coop'
	]),
	// Gathering Together Farm: distributors
	...soldTo('gathering-together-farm', '2026-11-12T15:00:00Z', [
		'organically-grown-company',
		'gorge-farmer-collective',
		'our-table'
	]),

	// Gathering Together Farm buying (made up, Joe 2026-11-28): meat from neighboring farms for
	// its restaurant, and fruit it doesn't grow from Organically Grown Company.
	...soldTo(
		'deck-family-farm',
		'2026-11-17T17:00:00Z',
		[gtf],
		['beef', 'pork', 'sausage', 'bacon']
	),
	...soldTo('anchor-ranch-farm', '2026-11-13T17:00:00Z', [gtf], ['pork', 'lamb', 'chicken']),
	...soldTo('totum-farm', '2026-11-11T17:00:00Z', [gtf], ['chicken', 'turkey']),
	...soldTo('organically-grown-company', '2026-11-18T14:00:00Z', [gtf], ['apples', 'pears']),

	// Neighboring farms (made up)
	...soldTo('groundwork-organics', '2026-11-14T17:00:00Z', [
		'coquine',
		'higgins',
		'peoples-food-coop',
		'alberta-coop',
		'organically-grown-company'
	]),
	...soldTo('deck-family-farm', '2026-11-10T17:00:00Z', [
		'higgins',
		'tastebud',
		'multnomah-whiskey-library'
	]),
	...soldTo('sunrise-organic-farm', '2026-11-06T17:00:00Z', [
		'first-alternative-coop',
		'market-of-choice'
	]),
	...soldTo('berkeys-blueberries', '2026-08-20T17:00:00Z', [
		'first-alternative-coop',
		'market-of-choice',
		'grand-central-bakery'
	]),
	...soldTo('anchor-ranch-farm', '2026-10-30T17:00:00Z', ['del-alma']),
	...soldTo('fraga-farmstead-creamery', '2026-11-13T17:00:00Z', [
		'alberta-coop',
		'peoples-food-coop',
		'oceana-coop'
	]),
	...soldTo('lady-lane-farm', '2026-11-05T17:00:00Z', ['coopers-hall', 'rubinette']),
	...soldTo('kiyokawa-family-orchards', '2026-11-11T17:00:00Z', [
		'gorge-farmer-collective',
		'organically-grown-company',
		'grand-central-bakery',
		'baker-and-spice'
	]),
	...soldTo('helvetia-creamery', '2026-10-28T17:00:00Z', ['harlow']),
	...soldTo('winters-farms', '2026-10-21T17:00:00Z', ['kens-artisan-pizza', 'red-sauce-pizza']),
	...soldTo('totum-farm', '2026-11-04T17:00:00Z', ['obon', 'yalla']),
	...soldTo('midway-farms', '2026-11-08T17:00:00Z', ['del-alma', 'first-alternative-coop']),
	...soldTo('westwind-gardens', '2026-10-15T17:00:00Z', ['tacovore', 'lovelys-fifty-fifty']),
	...soldTo('our-table', '2026-11-09T17:00:00Z', ['g-love']),

	// Distributors (made up)
	...soldTo('organically-grown-company', '2026-11-20T14:00:00Z', [
		'peoples-food-coop',
		'alberta-coop',
		'market-of-choice',
		'first-alternative-coop',
		'oceana-coop'
	]),
	...soldTo('gorge-farmer-collective', '2026-11-16T14:00:00Z', ['coopers-hall', 'higgins'])
];

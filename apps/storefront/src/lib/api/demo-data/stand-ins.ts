import type { DemoStandIns } from './types.ts';

/** What's in season in late November: most of what a vegetable farm has. */
const lateFallVegetables = [
	'leeks',
	'kale',
	'chard',
	'carrots',
	'beets',
	'cabbage',
	'squash',
	'potatoes',
	'onions',
	'garlic',
	'fennel',
	'radishes',
	'turnips',
	'arugula',
	'lettuce',
	'spinach',
	'celery'
];

/** A co-op or grocery store's shelves: produce, plus dairy, eggs and meat. */
const groceryShelves = [
	...lateFallVegetables,
	'apples',
	'pears',
	'eggs',
	'milk',
	'butter',
	'cheese',
	'yogurt',
	'beef',
	'pork',
	'chicken',
	'honey'
];

/** A business's stand-ins before its review count is added (see demoStandIns). */
type WithoutReviews = Omit<DemoStandIns, 'reviewCount'>;

/** A business that buys but sells nothing on YAYCSA: no sales, nothing available. */
function buyerOnly(rating: number, averagePercentToYaycsa: number): WithoutReviews {
	return { rating, salesCount: 0, averagePercentToYaycsa, availableBitCodes: [] };
}

/** Made-up numbers for every demo business, keyed by slug (review counts added below). */
const standIns: Record<string, WithoutReviews> = {
	'gathering-together-farm': {
		rating: 4.9,
		salesCount: 2140,
		averagePercentToYaycsa: 3,
		availableBitCodes: [...lateFallVegetables, 'peppers']
	},

	// Restaurants
	'del-alma': buyerOnly(4.7, 1),
	tacovino: buyerOnly(4.6, 2),
	'squirrels-tavern': buyerOnly(4.4, 0),
	tacovore: buyerOnly(4.5, 1),
	coquine: buyerOnly(4.8, 2),
	rubinette: buyerOnly(4.7, 1),
	tastebud: buyerOnly(4.6, 1),
	higgins: buyerOnly(4.7, 3),
	'red-sauce-pizza': buyerOnly(4.6, 0),
	'lovelys-fifty-fifty': buyerOnly(4.7, 2),
	'coopers-hall': buyerOnly(4.5, 1),
	'g-love': buyerOnly(4.6, 2),
	'shalom-yall': buyerOnly(4.5, 1),
	yalla: buyerOnly(4.6, 0),
	'kens-artisan-pizza': buyerOnly(4.7, 1),
	harlow: buyerOnly(4.5, 1),
	'baker-and-spice': buyerOnly(4.6, 0),
	'grand-central-bakery': buyerOnly(4.4, 1),
	obon: buyerOnly(4.6, 1),
	'multnomah-whiskey-library': buyerOnly(4.7, 2),

	// Stores
	'first-alternative-coop': {
		rating: 4.6,
		salesCount: 0,
		averagePercentToYaycsa: 2,
		availableBitCodes: groceryShelves
	},
	'market-of-choice': {
		rating: 4.4,
		salesCount: 0,
		averagePercentToYaycsa: 1,
		availableBitCodes: groceryShelves
	},
	'peoples-food-coop': {
		rating: 4.7,
		salesCount: 0,
		averagePercentToYaycsa: 2,
		availableBitCodes: groceryShelves
	},
	'alberta-coop': {
		rating: 4.6,
		salesCount: 0,
		averagePercentToYaycsa: 2,
		availableBitCodes: groceryShelves
	},
	'oceana-coop': {
		rating: 4.5,
		salesCount: 0,
		averagePercentToYaycsa: 1,
		availableBitCodes: groceryShelves
	},

	// Distributors
	'organically-grown-company': {
		rating: 4.3,
		salesCount: 5810,
		averagePercentToYaycsa: 1,
		availableBitCodes: [...lateFallVegetables, 'apples', 'pears']
	},
	'gorge-farmer-collective': {
		rating: 4.6,
		salesCount: 640,
		averagePercentToYaycsa: 2,
		availableBitCodes: ['apples', 'pears', 'squash', 'potatoes', 'onions']
	},
	'our-table': {
		rating: 4.7,
		salesCount: 520,
		averagePercentToYaycsa: 3,
		availableBitCodes: ['kale', 'chard', 'carrots', 'squash', 'eggs']
	},

	// Neighboring farms
	'groundwork-organics': {
		rating: 4.8,
		salesCount: 1320,
		averagePercentToYaycsa: 2,
		availableBitCodes: [
			'leeks',
			'kale',
			'carrots',
			'beets',
			'cabbage',
			'squash',
			'potatoes',
			'chard',
			'fennel',
			'radishes'
		]
	},
	'deck-family-farm': {
		rating: 4.7,
		salesCount: 980,
		averagePercentToYaycsa: 1,
		availableBitCodes: ['beef', 'pork', 'chicken', 'lamb', 'eggs', 'sausage', 'bacon', 'honey']
	},
	'sunrise-organic-farm': {
		rating: 4.6,
		salesCount: 435,
		averagePercentToYaycsa: 3,
		availableBitCodes: ['kale', 'chard', 'squash', 'carrots', 'garlic', 'onions']
	},
	'berkeys-blueberries': {
		rating: 4.9,
		salesCount: 310,
		averagePercentToYaycsa: 5,
		availableBitCodes: ['blueberries']
	},
	'anchor-ranch-farm': {
		rating: 4.5,
		salesCount: 120,
		averagePercentToYaycsa: 0,
		availableBitCodes: ['pork', 'lamb', 'chicken', 'eggs']
	},
	'fraga-farmstead-creamery': {
		rating: 4.8,
		salesCount: 760,
		averagePercentToYaycsa: 2,
		availableBitCodes: ['cheese', 'milk']
	},
	'lady-lane-farm': {
		rating: 4.6,
		salesCount: 280,
		averagePercentToYaycsa: 1,
		availableBitCodes: ['cheese', 'butter', 'milk', 'beef', 'pork']
	},
	'kiyokawa-family-orchards': {
		rating: 4.9,
		salesCount: 1540,
		averagePercentToYaycsa: 2,
		availableBitCodes: ['apples', 'pears']
	},
	'helvetia-creamery': {
		rating: 4.7,
		salesCount: 190,
		averagePercentToYaycsa: 1,
		availableBitCodes: ['cheese']
	},
	'winters-farms': {
		rating: 4.5,
		salesCount: 370,
		averagePercentToYaycsa: 1,
		availableBitCodes: ['honey', 'eggs', 'squash', 'potatoes']
	},
	'totum-farm': {
		rating: 4.8,
		salesCount: 410,
		averagePercentToYaycsa: 4,
		availableBitCodes: ['chicken', 'pork', 'turkey', 'beef']
	},
	'midway-farms': {
		rating: 4.6,
		salesCount: 520,
		averagePercentToYaycsa: 2,
		availableBitCodes: ['squash', 'apples', 'pears', 'garlic', 'onions']
	},
	'westwind-gardens': {
		rating: 4.7,
		salesCount: 230,
		averagePercentToYaycsa: 1,
		availableBitCodes: ['peppers']
	}
};

/**
 * A made-up review count, the same on every run: about one review per 8 sales for a business
 * that sells, and 10 to 69 (from its slug) for one that only buys.
 */
function madeUpReviewCount(slug: string, salesCount: number): number {
	if (salesCount > 0) return Math.max(3, Math.round(salesCount / 8));
	let hash = 0;
	for (const letter of slug) hash = (hash * 31 + letter.charCodeAt(0)) >>> 0;
	return 10 + (hash % 60);
}

/**
 * Made-up numbers for every demo business, keyed by slug. The app will count these from
 * ratings, reviews, orders and live offers once they exist; the seed script won't store
 * them. Available items use the taxonomy's bit codes (server/src/seed-taxonomy.ts).
 */
export const demoStandIns: Record<string, DemoStandIns> = Object.fromEntries(
	Object.entries(standIns).map(([slug, numbers]) => [
		slug,
		{ ...numbers, reviewCount: madeUpReviewCount(slug, numbers.salesCount) }
	])
);

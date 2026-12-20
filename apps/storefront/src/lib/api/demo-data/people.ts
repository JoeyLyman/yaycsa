/**
 * People who bought from a business, or sold to one, and the reviews they left (Joe,
 * 2026-12-16: "people" in a business page's Sales and Purchases, like Yelp or Google
 * reviews, with their photos). Made up for the demo, the same on every run:
 * - buyers: 3 to 6 people for every business that sells to the public (farms at their
 *   stands, markets and CSA pickups; restaurants; stores), each reviewing it as a seller;
 * - sellers: 1 or 2 foragers and gardeners for each restaurant, each reviewing it as a buyer.
 * The words are plain and general, so they say nothing untrue about the real businesses.
 * Photos come from the business's website photos, from a share no offer and not the
 * business itself has (photos.ts). People never get a pin: a person's home stays private.
 */
import { demoBusinesses } from './businesses.ts';
import { demoReviewPhotoPool } from './photos.ts';
import type { DemoBusiness, DemoPersonReview } from './types.ts';

const firstNames = [
	'Deborah',
	'Marcus',
	'Priya',
	'Tom',
	'Elena',
	'Sam',
	'Rosa',
	'Jamal',
	'Hannah',
	'Luis',
	'Grace',
	'Owen',
	'Mei',
	'Ruth',
	'Diego',
	'Nora',
	'Ben',
	'Ayla',
	'Carl',
	'June'
];
const lastInitials = 'ABCDEFGHJKLMNPRSTVWY';

/** What people say about a farm they bought from. */
const farmWords = [
	'We get a CSA box every week. Everything is fresh and keeps well.',
	'Friendly people at the market booth, and they always have something new.',
	'The best carrots we have had in years. The kids eat them like candy.',
	'Lovely farm stand. Easy to stop by on the way home.',
	'Picked up a big order for a family dinner. All of it was beautiful.',
	'Great greens all fall. We will be back next season.'
];

/** What people say about a restaurant. */
const restaurantWords = [
	'Lovely dinner and friendly service. You can taste how fresh it is.',
	'Came for lunch and stayed for dessert. Will be back.',
	'Nice to see local farms on the menu.',
	'Warm place, good food, fair prices.',
	'Our go-to spot for a night out.'
];

/** What people say about a store. */
const storeWords = [
	'Good selection of local food, and the staff know where it comes from.',
	'Easy to find what we need, and lots from nearby farms.',
	'Friendly staff and great produce.'
];

/** What foragers and gardeners say about a restaurant that bought from them. */
const sellerWords = [
	'They bought our chanterelles this fall. Fair price and paid right away.',
	'Sold them figs from our backyard tree. Easy to work with.',
	'They took our extra tomatoes in August. Friendly and quick to pay.'
];

/** A number from some text, the same on every run, to vary the made-up reviews. */
function hashOf(text: string): number {
	let hash = 0;
	for (const letter of text) hash = (hash * 31 + letter.charCodeAt(0)) >>> 0;
	return hash;
}

/**
 * A well-stirred number from a hash and a salt, so each part of a review (name, stars,
 * words…) varies on its own even when two reviews' hashes differ by only a little (MurmurHash3's
 * last step).
 */
function stir(hash: number, salt: number): number {
	let mixed = (hash + Math.imul(salt, 0x9e3779b9)) >>> 0;
	mixed = Math.imul(mixed ^ (mixed >>> 16), 0x85ebca6b);
	mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35);
	return (mixed ^ (mixed >>> 16)) >>> 0;
}

/** The words for a business people buy from, by its first kind; none for a distributor. */
function wordsFor(business: DemoBusiness): string[] {
	if (business.businessKinds.includes('farm')) return farmWords;
	if (business.businessKinds.includes('restaurant')) return restaurantWords;
	if (business.businessKinds.includes('store')) return storeWords;
	return [];
}

/** One made-up review: the seed varies everything (name, stars, words, date, photos). */
function review(
	business: DemoBusiness,
	side: DemoPersonReview['side'],
	words: string[],
	seed: number
): DemoPersonReview {
	const hash = hashOf(`${business.slug}:${side}:${seed}`);
	/** A number for one part of the review (each its own salt), from 0 to `count` - 1. */
	const pick = (salt: number, count: number) => stir(hash, salt) % Math.max(1, count);
	// Their photos come from the business's website photos left for reviews (photos.ts).
	const pool = demoReviewPhotoPool(business.slug);
	const photoCount = pool.length > 0 ? pick(1, 3) : 0;
	const firstPhoto = pick(2, pool.length);
	// Days back from 2026-12-10, up to about 10 weeks, at an afternoon hour (UTC).
	const reviewedAt = new Date(Date.UTC(2026, 11, 10 - pick(3, 70), 20)).toISOString();
	return {
		businessSlug: business.slug,
		side,
		name: `${firstNames[pick(4, firstNames.length)]} ${lastInitials[pick(5, lastInitials.length)]}.`,
		// Mostly 4 and 5 stars, now and then a 3.
		stars: [5, 5, 4, 5, 4, 3, 5][pick(6, 7)] ?? 5,
		text: words[pick(7, words.length)] ?? '',
		reviewedAt,
		// Each photo once: a business with fewer photos than the count would repeat one.
		photos: [
			...new Set(
				Array.from(
					{ length: photoCount },
					(_, index) => pool[(firstPhoto + index) % pool.length] ?? ''
				).filter(Boolean)
			)
		],
		orders: 1 + pick(8, 12)
	};
}

/** Every made-up person review, buyers then sellers, newest first within each business. */
export const demoPeopleReviews: DemoPersonReview[] = demoBusinesses.flatMap((business) => {
	const words = wordsFor(business);
	const buyers =
		words.length === 0
			? []
			: Array.from({ length: 3 + (hashOf(business.slug) % 4) }, (_, seed) =>
					review(business, 'sales', words, seed)
				);
	const sellers = business.businessKinds.includes('restaurant')
		? Array.from({ length: 1 + (hashOf(`${business.slug}:sellers`) % 2) }, (_, seed) =>
				review(business, 'purchases', sellerWords, seed)
			)
		: [];
	return [...buyers, ...sellers].toSorted(
		(a, b) => a.side.localeCompare(b.side) || b.reviewedAt.localeCompare(a.reviewedAt)
	);
});

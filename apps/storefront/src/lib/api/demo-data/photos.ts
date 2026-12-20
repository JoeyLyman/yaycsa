/**
 * Who each demo photo belongs to. The demo only has the photos found on each business's
 * website, and a photo belongs to one place only (Joe, 2026-12-20: a business's upload, an
 * offer's or a review's, never two), so they're dealt out:
 * - its offers take up to two each from the end of the list, a third of them at most
 *   (offers.ts);
 * - of the rest, the business keeps the first half, its cover (the first photo) included
 *   (`demoOwnPhotos`);
 * - people's made-up reviews of it pick theirs from what's left (`demoReviewPhotoPool`), so a
 *   business with few photos has reviews without any.
 */
import { demoBusinesses } from './businesses.ts';
import { demoOffers } from './offers.ts';

/** A business's website photos that none of its offers took, in their order. */
function photosLeftByOffers(slug: string): string[] {
	const all = demoBusinesses.find((business) => business.slug === slug)?.photos ?? [];
	const offers = new Set(
		demoOffers.filter((offer) => offer.sellerSlug === slug).flatMap((offer) => offer.photos)
	);
	return all.filter((photo) => !offers.has(photo));
}

/** How many of the photos left by its offers the business keeps: the first half, rounded up. */
function ownCount(left: string[]): number {
	return Math.ceil(left.length / 2);
}

/** A business's own photos (by slug), its cover first: no offer or review has them. */
export function demoOwnPhotos(slug: string): string[] {
	const left = photosLeftByOffers(slug);
	return left.slice(0, ownCount(left));
}

/** The photos people's made-up reviews of a business pick from (by slug); maybe none. */
export function demoReviewPhotoPool(slug: string): string[] {
	const left = photosLeftByOffers(slug);
	return left.slice(ownCount(left));
}

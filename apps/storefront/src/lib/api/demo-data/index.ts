/**
 * Explore's demo data (design/explore.md, "Demo data"): real businesses around the
 * Willamette Valley and Portland, in the location plugin's shapes. Explore reads it now;
 * later the same records feed a seed script that loads them through the Admin API.
 */
export { demoBusinesses } from './businesses.ts';
export { demoFulfillmentOptions } from './fulfillment-options.ts';
export { demoLocations } from './locations.ts';
export { demoOffers } from './offers.ts';
export { demoOwnPhotos, demoReviewPhotoPool } from './photos.ts';
export { demoOrders } from './orders.ts';
export { demoPeopleReviews } from './people.ts';
export { demoSales } from './sales.ts';
export { demoGroupRating, demoStandIns } from './stand-ins.ts';
export type * from './types.ts';

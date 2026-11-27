import * as v from 'valibot';
import { getRequestEvent, query } from '$app/server';
import { graphql } from '../../../graphql.js';
import {
	businessDetail,
	businessMatches,
	cardExtras,
	locationDetail,
	suggestionsFor
} from './explore-data.server.ts';
import type {
	ExploreBusiness,
	ExploreBusinessDetail,
	ExploreLocationDetail,
	ExploreSuggestion,
	ExploreSuggestionSections
} from './explore-types.ts';

/**
 * Explore's data (design/explore.md). The page reads everything through these functions, so
 * it doesn't care where the data comes from: businesses and their main locations come from
 * the database (the location plugin), the rest from the demo data file for now
 * (explore-data.server.ts).
 */

/** A point on the map, [longitude, latitude]. */
const pointSchema = v.tuple([v.number(), v.number()]);

/** The kinds of business Explore can show (the API's BusinessKind). */
const kindSchema = v.picklist(['farm', 'store', 'restaurant', 'distributor']);

const EXPLORE_BUSINESSES_QUERY = graphql(`
	query ExploreBusinesses(
		$near: GeoPointInput!
		$kinds: [BusinessKind!]
		$inBounds: GeoBoundsInput
		$take: Int
	) {
		nearbySellers(near: $near, kinds: $kinds, inBounds: $inBounds, take: $take) {
			distanceMeters
			seller {
				id
				name
				slug
				businessKinds
			}
			location {
				id
				point {
					type
					coordinates
				}
				city
				region
			}
		}
	}
`);

/** The most businesses one map view loads (the API's limit). */
const MAX_BUSINESSES = 200;

/**
 * Explore's list and pins: the businesses whose main location is inside the map's area, of
 * the kinds shown, closest to the map's center first. A search (`q`) narrows them to the ones
 * whose name, available products or pickup places match.
 */
export const exploreBusinesses = query(
	v.object({
		/** The map's area: edges in degrees. */
		bounds: v.object({
			west: v.number(),
			south: v.number(),
			east: v.number(),
			north: v.number()
		}),
		/** The map's center: distances are measured from here. */
		center: pointSchema,
		/** Only businesses that are any of these kinds. */
		kinds: v.array(kindSchema),
		/** The search in the address (?q=), '' for none. */
		q: v.optional(v.pipe(v.string(), v.maxLength(200)), '')
	}),
	async ({ bounds, center, kinds, q }): Promise<ExploreBusiness[]> => {
		const { locals } = getRequestEvent();
		const data = await locals.vendure.query(EXPLORE_BUSINESSES_QUERY, {
			near: { type: 'Point', coordinates: center },
			kinds,
			inBounds: bounds,
			take: MAX_BUSINESSES
		});
		return data.nearbySellers.flatMap(({ seller, location, distanceMeters }) => {
			const slug = seller.slug ?? '';
			if (!slug || !businessMatches(slug, seller.name, q)) return [];
			const [longitude = 0, latitude = 0] = location.point.coordinates;
			return [
				{
					slug,
					name: seller.name,
					businessKinds: seller.businessKinds,
					city: location.city ?? null,
					region: location.region ?? null,
					point: [longitude, latitude],
					distanceMeters,
					...cardExtras(slug)
				}
			];
		});
	}
);

const EXPLORE_SELLER_QUERY = graphql(`
	query ExploreSeller($slug: String!) {
		sellerBySlug(slug: $slug) {
			name
			slug
			businessKinds
			locations {
				isMainLocationOfBusiness
				point {
					coordinates
				}
				city
				region
			}
		}
	}
`);

/** A business's sheet (`/@slug`), or null if there's no such business. */
export const exploreBusiness = query(
	v.pipe(v.string(), v.minLength(1), v.maxLength(200)),
	async (slug): Promise<ExploreBusinessDetail | null> => {
		const { locals } = getRequestEvent();
		const data = await locals.vendure.query(EXPLORE_SELLER_QUERY, { slug });
		const seller = data.sellerBySlug;
		if (!seller?.slug) return null;
		const main = seller.locations.find((location) => location.isMainLocationOfBusiness);
		const [longitude, latitude] = main?.point.coordinates ?? [];
		return businessDetail({
			slug: seller.slug,
			name: seller.name,
			businessKinds: seller.businessKinds,
			main:
				main && longitude !== undefined && latitude !== undefined
					? { city: main.city ?? null, region: main.region ?? null, point: [longitude, latitude] }
					: null
		});
	}
);

/** A market's or pickup spot's sheet, by its key, or null if there's no such place. */
export const exploreLocation = query(
	v.pipe(v.string(), v.minLength(1), v.maxLength(200)),
	async (key): Promise<ExploreLocationDetail | null> => locationDetail(key)
);

/** What's typed in the search box, and the map's center to rank suggestions by. */
const suggestionInput = v.object({
	text: v.pipe(v.string(), v.maxLength(200)),
	center: pointSchema
});

/** YAYCSA's own suggestions: businesses, markets and pickup spots, products. */
export const exploreSuggestions = query(
	suggestionInput,
	async ({ text, center }): Promise<ExploreSuggestionSections> => suggestionsFor(text, center)
);

const LOOKUP_ADDRESS_QUERY = graphql(`
	query LookupAddress($text: String!, $near: GeoPointInput) {
		lookupAddress(text: $text, near: $near) {
			label
			detail
			kind
			point {
				coordinates
			}
			bounds {
				west
				south
				east
				north
			}
		}
	}
`);

/** What each sort of place from the address lookup (its result_type) is called in a suggestion. */
const placeKindWords: Record<string, string> = {
	city: 'City',
	county: 'County',
	state: 'State',
	country: 'Country',
	postcode: 'ZIP code',
	suburb: 'Neighborhood',
	district: 'Neighborhood',
	street: 'Street',
	building: 'Address',
	amenity: 'Place'
};

/**
 * Towns and addresses from the address lookup (Geoapify, on the Vendure server), closest to
 * the map's center first. Empty if the lookup isn't available: the search box just shows
 * YAYCSA's own suggestions then.
 */
export const explorePlaces = query(
	suggestionInput,
	async ({ text, center }): Promise<ExploreSuggestion[]> => {
		if (text.trim().length < 3) return [];
		const { locals } = getRequestEvent();
		try {
			const data = await locals.vendure.query(LOOKUP_ADDRESS_QUERY, {
				text,
				near: { type: 'Point', coordinates: center }
			});
			return data.lookupAddress.flatMap((place) => {
				const [longitude, latitude] = place.point.coordinates;
				if (longitude === undefined || latitude === undefined) return [];
				return [
					{
						kind: 'place',
						label: place.label,
						// "City · Oregon", "Address · Corvallis, OR", like Apple Maps (Joe,
						// 2026-11-27). The lookup's second line is a name, so it goes in `town`.
						detail: placeKindWords[place.kind] ?? 'Place',
						town: place.detail,
						placeKind: place.kind,
						point: [longitude, latitude],
						bounds: place.bounds ?? null
					}
				];
			});
		} catch (error) {
			console.error('Address lookup failed:', error);
			return [];
		}
	}
);

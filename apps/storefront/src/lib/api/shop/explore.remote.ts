import * as v from 'valibot';
import { getRequestEvent, query } from '$app/server';
import { graphql } from '../../../graphql.js';

/**
 * Explore's businesses (design/explore.md): the ones whose main location is inside the map's
 * area, of the kinds shown, closest to the map's center first. The one function Explore
 * reads businesses through.
 */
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

export const exploreBusinesses = query(
	v.object({
		/** The map's area: edges in degrees. */
		bounds: v.object({
			west: v.number(),
			south: v.number(),
			east: v.number(),
			north: v.number()
		}),
		/** The map's center, [longitude, latitude]: distances are measured from here. */
		center: v.tuple([v.number(), v.number()]),
		/** Only businesses that are any of these kinds. */
		kinds: v.array(v.picklist(['farm', 'store', 'restaurant', 'distributor']))
	}),
	async ({ bounds, center, kinds }) => {
		const { locals } = getRequestEvent();
		const data = await locals.vendure.query(EXPLORE_BUSINESSES_QUERY, {
			near: { type: 'Point', coordinates: center },
			kinds,
			inBounds: bounds,
			take: MAX_BUSINESSES
		});
		return data.nearbySellers;
	}
);

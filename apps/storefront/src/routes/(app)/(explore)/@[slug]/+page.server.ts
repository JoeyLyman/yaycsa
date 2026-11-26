import { error } from '@sveltejs/kit';
import { graphql } from '../../../../graphql.js';
import type { PageServerLoad } from './$types';

const BUSINESS_NAME_QUERY = graphql(`
	query BusinessName($slug: String!) {
		sellerBySlug(slug: $slug) {
			name
		}
	}
`);

/**
 * A business's page (/@slug): its sheet opens over Explore (the layout loads what it shows).
 * This only checks the business exists, for a 404, and gives the tab its name.
 */
export const load: PageServerLoad = async ({ params, locals }) => {
	const data = await locals.vendure.query(BUSINESS_NAME_QUERY, { slug: params.slug });
	if (!data.sellerBySlug) error(404, 'No business has this address');
	return { businessName: data.sellerBySlug.name };
};

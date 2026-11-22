import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/**
 * /sell on its own has no page: go to Sell mode's first tab.
 * A plain absolute path, because `resolve()` can return a relative one on the server.
 */
export const load: PageServerLoad = () => {
	redirect(307, '/sell/products');
};

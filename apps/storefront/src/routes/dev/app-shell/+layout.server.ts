import { SIDEBAR_COOKIE_NAME } from '#lib/components/bits-shadcn/sidebar/constants.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies }) => ({
	/**
	 * Whether the primary sidebar is expanded. shadcn's Sidebar writes this cookie each
	 * time it's toggled; reading it here lets the server render the same state, so a
	 * reload doesn't flash open-then-collapsed. No cookie yet = expanded.
	 */
	sidebarOpen: cookies.get(SIDEBAR_COOKIE_NAME) !== 'false'
});

import { SIDEBAR_COOKIE_NAME } from '#lib/components/bits-shadcn/sidebar/constants.ts';
// Straight from app-nav-mode.ts, not the bundle's index, so the server load doesn't pull
// in the nav's components and icons.
import { MODE_COOKIE_NAME, type AppMode } from '#lib/components/bundles/app-nav/app-nav-mode.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies }) => {
	/**
	 * The last mode used (the nav writes this cookie). Only matters on pages shared by both
	 * modes (Account), where the address can't tell: a reload there keeps the same tabs.
	 */
	const mode: AppMode = cookies.get(MODE_COOKIE_NAME) === 'sell' ? 'sell' : 'buy';

	return {
		/**
		 * Whether the primary sidebar is expanded. shadcn's Sidebar writes this cookie each
		 * time it's toggled; reading it here lets the server render the same state, so a
		 * reload doesn't flash open-then-collapsed. No cookie yet = expanded.
		 */
		sidebarOpen: cookies.get(SIDEBAR_COOKIE_NAME) !== 'false',
		mode
	};
};

/**
 * Buy vs Sell mode, worked out from the address. Kept free of components and icons so
 * server code (the (app) layout load) can import it cheaply.
 */

/** The app's two modes. Sell-mode pages live under /sell/…; most others are Buy mode. */
export type AppMode = 'buy' | 'sell';

/** Cookie remembering the last mode, so a reload of a shared page (Account) keeps it. */
export const MODE_COOKIE_NAME = 'app_mode';

/** Pages shared by both modes: visiting one keeps the mode you were in. */
const sharedPages = ['/account'];

/**
 * Which mode a page belongs to, from its pathname: /sell and anything under it is Sell,
 * shared pages (Account) are null (keep the current mode), everything else is Buy.
 * "The address decides the mode" (sitemap, 2026-11-21), so a shared link opens in the
 * right one. Assumes no base path (the app has none).
 */
export function modeOf(pathname: string): AppMode | null {
	if (pathname === '/sell' || pathname.startsWith('/sell/')) return 'sell';
	if (sharedPages.some((shared) => pathname === shared || pathname.startsWith(`${shared}/`))) {
		return null;
	}
	return 'buy';
}

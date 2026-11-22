import { afterNavigate } from '$app/navigation';
import { page } from '$app/state';
import type { Path } from '$app/types';
import type { SidebarNavItem } from '#lib/components/blocks/sidebar-nav/index.ts';
import { MODE_COOKIE_NAME, modeOf, type AppMode } from './app-nav-mode.ts';
import { modeHome, modeSwitchLook, modeTabs } from './app-nav-tabs.ts';

/** How long the mode cookie lasts: a year, in seconds. */
const MODE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * What the app's nav shows: the current mode's tabs and the Buy/Sell switch. It's worked
 * out from the address (plus the mode cookie for shared pages like Account), so it's
 * right on the server too and after a reload.
 *
 * Create one in the (app) layout and hand it to both AppNav placements (sidebar and
 * bottom bar), so they share the switch's memory of where you were. It must be created
 * while a component is starting up (it registers an `afterNavigate` callback).
 */
export class AppNavState {
	/**
	 * The mode of the last page you visited in this tab that belongs to a mode. null until
	 * you've been on one (e.g. you opened /account directly).
	 */
	#lastMode: AppMode | null = $state(null);

	/**
	 * The last page you were on in each mode, as an app path (no leading slash), so the
	 * Buy/Sell switch takes you back there (sitemap: "the Buy/Sell button returns to the
	 * last page used in that mode"). Starts at each mode's first page. Shared pages aren't
	 * remembered (the switch must land on a page of the other mode). Kept in memory only: a
	 * reload, or the server render, starts over.
	 */
	#lastPage: Record<AppMode, Path> = $state({ ...modeHome });

	/**
	 * 'sell' on /sell/… pages, 'buy' on Buy pages. On shared pages (Account) it stays in
	 * the last mode: from this tab's history, else from the cookie.
	 */
	readonly mode: AppMode;

	/** The tabs for the current mode. */
	readonly tabs: SidebarNavItem[];

	/**
	 * The Buy/Sell switch: in Buy mode it's "Sell", in Sell mode it's "Buy". It carries the
	 * `hasPanel` of the page it goes to, so landing on a panel page opens the panel the same
	 * way a tab would.
	 */
	readonly modeSwitch: SidebarNavItem;

	/**
	 * `cookieMode` returns the mode cookie's value, as read by the server load. (The derived
	 * values are set up here rather than as field initializers because `mode` needs it.)
	 */
	constructor(cookieMode: () => AppMode) {
		this.mode = $derived(modeOf(page.url.pathname) ?? this.#lastMode ?? cookieMode());

		this.tabs = $derived(modeTabs[this.mode]);

		this.modeSwitch = $derived.by(() => {
			const otherMode: AppMode = this.mode === 'sell' ? 'buy' : 'sell';
			const href = this.#lastPage[otherMode];
			const hasPanel = modeTabs[otherMode].find((tab) => tab.href === href)?.hasPanel;
			return { ...modeSwitchLook[otherMode], href, hasPanel };
		});

		// Note each page as you get to it (including the first one), and save the mode in a
		// cookie for the server. This only runs in the browser, so the server always links
		// the switch to the other mode's first page.
		afterNavigate(({ to }) => {
			if (!to) return;
			const mode = modeOf(to.url.pathname);
			if (!mode) return;
			this.#lastMode = mode;
			this.#lastPage[mode] = to.url.pathname.slice(1) as Path;
			document.cookie = `${MODE_COOKIE_NAME}=${mode}; path=/; max-age=${MODE_COOKIE_MAX_AGE}; samesite=lax`;
		});
	}
}

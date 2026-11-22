import { afterNavigate } from '$app/navigation';
import { page } from '$app/state';
import type { Path } from '$app/types';
import type { SidebarNavItem } from '#lib/components/blocks/sidebar-nav/index.ts';
import {
	buyTabs,
	modeHome,
	modeOf,
	modeSwitchLook,
	sellTabs,
	type AppMode
} from './app-nav-tabs.ts';

/**
 * What the app's nav shows: the current mode's tabs and the Buy/Sell switch. All of it is
 * worked out from the address, so it's right on the server too and after a reload.
 *
 * Create one in the (app) layout and hand it to both AppNav placements (sidebar and
 * bottom bar), so they share the switch's memory of where you were. It must be created
 * while a component is starting up (it registers an `afterNavigate` callback).
 */
export class AppNavState {
	/** 'sell' on /sell/… pages, 'buy' everywhere else. */
	readonly mode: AppMode = $derived(modeOf(page.url.pathname));

	/** The tabs for the current mode. */
	readonly tabs: SidebarNavItem[] = $derived(this.mode === 'sell' ? sellTabs : buyTabs);

	/**
	 * The last page you were on in each mode, as an app path (no leading slash), so the
	 * Buy/Sell switch takes you back there (sitemap: "the Buy/Sell button returns to the
	 * last page used in that mode"). Starts at each mode's first page. Kept in memory only:
	 * a reload, or the server render, starts over.
	 */
	#lastPage: Record<AppMode, Path> = $state({ ...modeHome });

	/** The Buy/Sell switch: in Buy mode it's "Sell", in Sell mode it's "Buy". */
	readonly modeSwitch: SidebarNavItem = $derived.by(() => {
		const otherMode: AppMode = this.mode === 'sell' ? 'buy' : 'sell';
		return { ...modeSwitchLook[otherMode], href: this.#lastPage[otherMode] };
	});

	constructor() {
		// Note each page as you get to it (including the first one). This only runs in the
		// browser, so the server always links the switch to the other mode's first page.
		afterNavigate(({ to }) => {
			if (!to) return;
			this.#lastPage[modeOf(to.url.pathname)] = to.url.pathname.slice(1) as Path;
		});
	}
}

import { resolve } from '$app/paths';
import type { Path, ResolvedPathname } from '$app/types';
import type { SidebarNavItem } from './sidebar-nav-types.ts';

/**
 * `resolve()` for a nav item's href, which is held in a variable rather than written out.
 *
 * SvelteKit's types for `resolve()` check each literal path. Given a variable typed `Path`
 * (the union of every page), TypeScript gives up once the app has more than 25 pages
 * (its limit for checking unions), even though it works fine at runtime. This states the
 * plain signature once, so callers don't each need a cast. The result is a
 * `ResolvedPathname`, which the `svelte/no-navigation-without-resolve` lint rule accepts.
 */
export function resolveNavHref(href: Path): ResolvedPathname {
	return (resolve as (pathname: Path) => ResolvedPathname)(href);
}

/**
 * True when a nav link points at the page you're on, or a page under it, so a tab stays
 * highlighted inside its own section (e.g. "Offers" stays active on /sell/offers/123).
 * Shared by SidebarNav (wide) and BottomNav (narrow) so both highlight the same tab.
 *
 * - `url` is the current page's URL (`page.url` from `$app/state`).
 * - During server rendering `resolve()` returns a relative link ("../../sell/offers"), so
 *   it's made absolute against the current URL before comparing; otherwise no tab would be
 *   highlighted until the page hydrates.
 * - The root link ("/", e.g. Explore) only matches the root itself; otherwise every page
 *   would count as "under" it. An item can name other pages it stays current on
 *   (`alsoCurrentOn`, e.g. Explore on /@slug).
 */
export function isCurrentNavItem(
	item: Pick<SidebarNavItem, 'href' | 'alsoCurrentOn'>,
	url: { href: string; pathname: string }
): boolean {
	const linkPath = new URL(resolveNavHref(item.href), url.href).pathname;
	if (url.pathname === linkPath) return true;
	if (item.alsoCurrentOn?.(url.pathname)) return true;
	return !linkPath.endsWith('/') && url.pathname.startsWith(`${linkPath}/`);
}

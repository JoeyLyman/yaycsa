import BasketIcon from 'phosphor-svelte/lib/BasketIcon';
import CalendarCheckIcon from 'phosphor-svelte/lib/CalendarCheckIcon';
import CashRegisterIcon from 'phosphor-svelte/lib/CashRegisterIcon';
import CompassIcon from 'phosphor-svelte/lib/CompassIcon';
import MegaphoneIcon from 'phosphor-svelte/lib/MegaphoneIcon';
import PackageIcon from 'phosphor-svelte/lib/PackageIcon';
import ReceiptIcon from 'phosphor-svelte/lib/ReceiptIcon';
import ShoppingCartIcon from 'phosphor-svelte/lib/ShoppingCartIcon';
import StorefrontIcon from 'phosphor-svelte/lib/StorefrontIcon';
import UserCircleIcon from 'phosphor-svelte/lib/UserCircleIcon';
import type { Path } from '$app/types';
import type { SidebarNavItem } from '#lib/components/blocks/sidebar-nav/index.ts';
import { ExploreFilters } from '#lib/components/bundles/explore-filters/index.ts';
import type { AppMode } from './app-nav-mode.ts';

/**
 * Account: one page for both modes (Joe, 2026-11-22). It's in both tab lists, and the
 * nav stays in whichever mode you came from (see modeOf in app-nav-mode.ts).
 */
const accountTab: SidebarNavItem = { label: 'Account', href: 'account', icon: UserCircleIcon };

/**
 * Buy-mode tabs (Joe, 2026-11-21). Explore is the home page, "/".
 * `hasPanel` must match the page: true only where the page renders a SidePanel.
 * Explore's filters expand under it in the sidebar while its panel is open (Joe, 2026-11-22).
 * Explore stays the current tab on a business's page (/@slug), which opens over its list.
 */
export const buyTabs: SidebarNavItem[] = [
	{
		label: 'Explore',
		href: '',
		icon: CompassIcon,
		hasPanel: true,
		panelMenu: ExploreFilters,
		alsoCurrentOn: (pathname) => pathname.startsWith('/@')
	},
	{ label: 'Cart', href: 'cart', icon: ShoppingCartIcon },
	{ label: 'Orders', href: 'orders', icon: ReceiptIcon },
	accountTab
];

/** Sell-mode tabs (Joe, 2026-11-21). */
export const sellTabs: SidebarNavItem[] = [
	{ label: 'Products', href: 'sell/products', icon: PackageIcon },
	{ label: 'Availability', href: 'sell/availability', icon: CalendarCheckIcon },
	{ label: 'Offers', href: 'sell/offers', icon: MegaphoneIcon },
	{ label: 'Sales', href: 'sell/sales', icon: CashRegisterIcon },
	accountTab
];

/** Each mode's tabs. */
export const modeTabs: Record<AppMode, SidebarNavItem[]> = { buy: buyTabs, sell: sellTabs };

/** Each mode's first page: where the Buy/Sell switch goes before you've used that mode. */
export const modeHome: Record<AppMode, Path> = { buy: '', sell: 'sell/products' };

/** Label and icon of the switch that takes you *to* each mode. */
export const modeSwitchLook: Record<AppMode, Pick<SidebarNavItem, 'label' | 'icon'>> = {
	buy: { label: 'Buy', icon: BasketIcon },
	sell: { label: 'Sell', icon: StorefrontIcon }
};

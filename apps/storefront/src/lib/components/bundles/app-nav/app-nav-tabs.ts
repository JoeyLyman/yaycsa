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

/** The app's two modes. Sell-mode pages live under /sell/…; everything else is Buy mode. */
export type AppMode = 'buy' | 'sell';

/** Buy-mode tabs (Joe, 2026-11-21). Explore is the home page, "/". */
export const buyTabs: SidebarNavItem[] = [
	{ label: 'Explore', href: '', icon: CompassIcon },
	{ label: 'Cart', href: 'cart', icon: ShoppingCartIcon },
	{ label: 'Orders', href: 'orders', icon: ReceiptIcon },
	{ label: 'Account', href: 'account', icon: UserCircleIcon }
];

/** Sell-mode tabs (Joe, 2026-11-21). */
export const sellTabs: SidebarNavItem[] = [
	{ label: 'Products', href: 'sell/products', icon: PackageIcon },
	{ label: 'Availability', href: 'sell/availability', icon: CalendarCheckIcon },
	{ label: 'Offers', href: 'sell/offers', icon: MegaphoneIcon },
	{ label: 'Sales', href: 'sell/sales', icon: CashRegisterIcon },
	{ label: 'Account', href: 'sell/account', icon: UserCircleIcon }
];

/** Each mode's first page: where the Buy/Sell switch goes before you've used that mode. */
export const modeHome: Record<AppMode, Path> = { buy: '', sell: 'sell/products' };

/** Label and icon of the switch that takes you *to* each mode. */
export const modeSwitchLook: Record<AppMode, Omit<SidebarNavItem, 'href'>> = {
	buy: { label: 'Buy', icon: BasketIcon },
	sell: { label: 'Sell', icon: StorefrontIcon }
};

/**
 * Which mode a page belongs to, from its pathname: /sell and anything under it is Sell,
 * everything else is Buy. "The address decides the mode" (sitemap, 2026-11-21), so a shared
 * link always opens in the right one. Assumes no base path (the app has none).
 */
export function modeOf(pathname: string): AppMode {
	return pathname === '/sell' || pathname.startsWith('/sell/') ? 'sell' : 'buy';
}

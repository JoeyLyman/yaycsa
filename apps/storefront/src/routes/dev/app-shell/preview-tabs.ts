import BasketIcon from 'phosphor-svelte/lib/BasketIcon';
import DotsThreeIcon from 'phosphor-svelte/lib/DotsThreeIcon';
import ListChecksIcon from 'phosphor-svelte/lib/ListChecksIcon';
import MegaphoneIcon from 'phosphor-svelte/lib/MegaphoneIcon';
import PackageIcon from 'phosphor-svelte/lib/PackageIcon';
import ReceiptIcon from 'phosphor-svelte/lib/ReceiptIcon';
import type { SidebarNavItem } from '#lib/components/blocks/sidebar-nav/index.ts';

/**
 * Sample nav for the app-shell preview: the Sell-mode tabs (sitemap Q2), pointing at
 * placeholder pages inside this preview instead of the real /sell/… routes.
 */
export const previewTabs: SidebarNavItem[] = [
	{ label: 'To do', href: 'dev/app-shell/todo', icon: ListChecksIcon },
	{ label: 'Offers', href: 'dev/app-shell/offers', icon: MegaphoneIcon },
	{ label: 'Sales', href: 'dev/app-shell/sales', icon: ReceiptIcon },
	{ label: 'Products', href: 'dev/app-shell/products', icon: PackageIcon },
	{ label: 'More', href: 'dev/app-shell/more', icon: DotsThreeIcon },
	{ label: 'Buy', href: 'dev/app-shell/buy', icon: BasketIcon }
];

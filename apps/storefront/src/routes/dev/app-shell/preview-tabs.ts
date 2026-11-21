import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
import ListChecksIcon from '@lucide/svelte/icons/list-checks';
import MegaphoneIcon from '@lucide/svelte/icons/megaphone';
import PackageIcon from '@lucide/svelte/icons/package';
import ReceiptIcon from '@lucide/svelte/icons/receipt';
import ShoppingBasketIcon from '@lucide/svelte/icons/shopping-basket';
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
	{ label: 'More', href: 'dev/app-shell/more', icon: EllipsisIcon },
	{ label: 'Buy', href: 'dev/app-shell/buy', icon: ShoppingBasketIcon }
];

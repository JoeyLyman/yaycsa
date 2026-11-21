import type { LucideIcon } from '@lucide/svelte';
import type { Path } from '$app/types';

/** One link in a SidebarNav: shown as icon + label, or just the icon when the sidebar is collapsed. */
export type SidebarNavItem = {
	/** Short label, e.g. "Offers". Also the tooltip when the sidebar is collapsed to icons. */
	label: string;
	/**
	 * Where the link goes, as an app path without the base path (SvelteKit's `Path`, e.g.
	 * "sell/offers"); SidebarNav resolves it. The item is highlighted on this page and on
	 * any page under it.
	 */
	href: Path;
	/** A Lucide icon component, e.g. `MegaphoneIcon` from `@lucide/svelte/icons/megaphone`. */
	icon: LucideIcon;
};

import type { Component } from 'svelte';
import type { IconComponentProps } from 'phosphor-svelte';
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
	/** A Phosphor icon component, e.g. `MegaphoneIcon` from `phosphor-svelte/lib/MegaphoneIcon`. */
	icon: Component<IconComponentProps>;
	/**
	 * Other pages this item is also highlighted on, by pathname (e.g. Explore stays current
	 * on a business's page, /@slug, which opens over its list).
	 */
	alsoCurrentOn?: (pathname: string) => boolean;
	/**
	 * True when this item's page has a secondary panel (e.g. Explore). While it's the
	 * current page, SidebarNav shows a chevron on it that opens/closes the panel. Must match
	 * the page: true only if the page renders a SidePanel.
	 */
	hasPanel?: boolean;
	/**
	 * Optional menu that expands under this item while it's the current page and its panel
	 * is open (e.g. Explore's filters), and folds away when the panel closes. SidebarNav
	 * renders it inside a Sidebar.MenuSub, so it should render Sidebar.MenuSubItem rows.
	 * Hidden when the sidebar is collapsed to icons. Only used with `hasPanel`.
	 */
	panelMenu?: Component;
};

<!--
	SidebarNav: a list of nav links inside the shadcn Sidebar, each an icon + label.

	- When the sidebar is collapsed to icons, only the icons show; hovering one shows its
	  label in a tooltip (shadcn's MenuButton does this).
	- The link for the current page (or a page under it) is highlighted, its icon turns
	  the theme color, and it's marked aria-current="page".

	Must be rendered inside a Sidebar.Root (e.g. AppShell's `nav` slot).
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Sidebar from '#lib/components/bits-shadcn/sidebar/index.ts';
	import type { SidebarNavItem } from './sidebar-nav-types.ts';

	let {
		items,
		label
	}: {
		/** The links, in order. */
		items: SidebarNavItem[];
		/** Optional small heading above the links (e.g. "Recents"). Hidden when collapsed. */
		label?: string;
	} = $props();

	/**
	 * True when `href` is the current page or a page under it, so a tab stays highlighted
	 * inside its own section (e.g. "Offers" stays active on /sell/offers/123).
	 *
	 * During server rendering `resolve()` returns a relative link ("../../sell/offers"),
	 * so it's made absolute against the current URL before comparing; otherwise no tab
	 * would be highlighted until the page hydrates.
	 */
	function isCurrent(href: SidebarNavItem['href']): boolean {
		const linkPath = new URL(resolve(href), page.url.href).pathname;
		const currentPath = page.url.pathname;
		return currentPath === linkPath || currentPath.startsWith(`${linkPath}/`);
	}
</script>

<Sidebar.Group>
	{#if label}
		<Sidebar.GroupLabel>{label}</Sidebar.GroupLabel>
	{/if}
	<Sidebar.Menu>
		{#each items as item (item.href)}
			{@const current = isCurrent(item.href)}
			<Sidebar.MenuItem>
				<Sidebar.MenuButton isActive={current} tooltipContent={item.label}>
					{#snippet child({ props })}
						<!--
							data-active comes after the spread on purpose: the stock MenuButton sets
							data-active="false" on inactive items, but its styles match the attribute
							being present at all, so every item looked active. Leave it off instead.
						-->
						<a
							href={resolve(item.href)}
							aria-current={current ? 'page' : undefined}
							{...props}
							data-active={current || undefined}
						>
							<!-- The current tab's icon takes the theme color (sidebar-primary). -->
							<item.icon class={current ? 'text-sidebar-primary' : undefined} />
							<span>{item.label}</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		{/each}
	</Sidebar.Menu>
</Sidebar.Group>

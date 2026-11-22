<!--
	SidebarNav: a list of nav links inside the shadcn Sidebar, each an icon + label.

	- When the sidebar is collapsed to icons, only the icons show; hovering one shows its
	  label in a tooltip (shadcn's MenuButton does this).
	- The link for the current page (or a page under it) is highlighted, its icon turns
	  the theme color, and it's marked aria-current="page".
	- If the current page has a secondary panel (`hasPanel`), a chevron at the right of its
	  link opens and closes it: › when the panel is closed (click to open), ‹ when it's open
	  (click to close). Hidden when the sidebar is collapsed to icons.
	- If that item also has a `panelMenu` (e.g. Explore's filters), the menu expands under
	  it while the panel is open and folds away when it closes, like an expanding menu.
	- An optional `action` link sits below the others, set apart by a line (e.g. the
	  Buy/Sell switch). It's never highlighted.
	- `onselect` runs on every click, so the caller can do more than navigate (e.g. clicking
	  the current tab toggles the secondary panel).

	Must be rendered inside a Sidebar.Root (e.g. AppShell's `nav` slot).
-->
<script lang="ts">
	import { page } from '$app/state';
	import CaretLeftIcon from 'phosphor-svelte/lib/CaretLeftIcon';
	import CaretRightIcon from 'phosphor-svelte/lib/CaretRightIcon';
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';
	import * as Sidebar from '#lib/components/bits-shadcn/sidebar/index.ts';
	import { isCurrentNavItem, resolveNavHref } from './sidebar-nav-links.ts';
	import type { SidebarNavItem } from './sidebar-nav-types.ts';

	let {
		items,
		action,
		label,
		panelOpen = false,
		onselect,
		onpaneltoggle
	}: {
		/** The links, in order. */
		items: SidebarNavItem[];
		/** Optional extra link after the others, set apart by a line, never highlighted. */
		action?: SidebarNavItem;
		/** Optional small heading above the links (e.g. "Recents"). Hidden when collapsed. */
		label?: string;
		/** Whether the secondary panel is open: decides which way the chevron points. */
		panelOpen?: boolean;
		/**
		 * Called when a link is clicked, before the browser follows it. `current` is true when
		 * it's the link for the page you're on (or a page under it). Call
		 * `event.preventDefault()` to stay on the page.
		 */
		onselect?: (event: MouseEvent, item: SidebarNavItem, current: boolean) => void;
		/** Called when the chevron on the current item is clicked. */
		onpaneltoggle?: (item: SidebarNavItem) => void;
	} = $props();
</script>

{#snippet link(item: SidebarNavItem, current: boolean)}
	<Sidebar.MenuItem>
		<Sidebar.MenuButton
			isActive={current}
			tooltipContent={item.label}
			onclick={(event) => onselect?.(event, item, current)}
		>
			{#snippet child({ props })}
				<!--
					data-active comes after the spread on purpose: the stock MenuButton sets
					data-active="false" on inactive items, but its styles match the attribute
					being present at all, so every item looked active. Leave it off instead.
				-->
				<!--
					The href is resolved, by resolveNavHref() (resolve() with a wider type, see
					sidebar-nav-links.ts); the lint rule only recognizes resolve() by name.
				-->
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href={resolveNavHref(item.href)}
					aria-current={current ? 'page' : undefined}
					{...props}
					data-active={current || undefined}
				>
					<!-- The current tab's icon takes the theme color (sidebar-primary). -->
					<item.icon class={current ? 'text-sidebar-primary' : undefined} />
					<span>{item.label}</span>
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/snippet}
		</Sidebar.MenuButton>
		{#if current && item.hasPanel}
			<Sidebar.MenuAction
				aria-label="{panelOpen ? 'Close' : 'Open'} {item.label} panel"
				aria-expanded={panelOpen}
				onclick={() => onpaneltoggle?.(item)}
			>
				{#if panelOpen}
					<CaretLeftIcon />
				{:else}
					<CaretRightIcon />
				{/if}
			</Sidebar.MenuAction>
			<!--
				The item's menu, under it while the panel is open. It slides open and closed
				with the panel (200ms, like the panel), or just appears for "reduce motion".
			-->
			{#if panelOpen && item.panelMenu}
				<div transition:slide={{ duration: prefersReducedMotion.current ? 0 : 200 }}>
					<Sidebar.MenuSub class="pt-1">
						<item.panelMenu />
					</Sidebar.MenuSub>
				</div>
			{/if}
		{/if}
	</Sidebar.MenuItem>
{/snippet}

<!--
	pt-[5px] (not the stock 8px): under the 48px header, the first link's center then sits
	69px from the top, 1px below the center of a side panel's 40px search bar under its own
	48px header (68px, e.g. Explore's search). Exactly level looked a touch high, 2px below
	a touch low.
-->
<Sidebar.Group class="pt-[5px]">
	{#if label}
		<Sidebar.GroupLabel>{label}</Sidebar.GroupLabel>
	{/if}
	<Sidebar.Menu>
		{#each items as item (item.href)}
			{@render link(item, isCurrentNavItem(item.href, page.url))}
		{/each}
	</Sidebar.Menu>
	{#if action}
		<!--
			data-horizontal:w-auto: the stock Separator's data-horizontal:w-full beats the
			sidebar separator's w-auto, so with its side margin the line overflowed the sidebar.
		-->
		<Sidebar.Separator class="my-2 data-horizontal:w-auto" />
		<Sidebar.Menu>
			{@render link(action, false)}
		</Sidebar.Menu>
	{/if}
</Sidebar.Group>

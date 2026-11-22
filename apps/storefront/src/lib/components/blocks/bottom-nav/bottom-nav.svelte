<!--
	BottomNav: the phone's nav, a floating pill of buttons, each an icon over a small label.
	The same links as the wide screen's SidebarNav.

	- The current page's link (or the link for a section you're inside) is highlighted with
	  a rounded background, its icon turns the theme color, and it's marked
	  aria-current="page", same as SidebarNav.
	- An optional `action` link floats just after the pill as its own round button (e.g.
	  the Buy/Sell switch). It's never highlighted.
	- `onselect` runs on every click, so the caller can do more than navigate (e.g. clicking
	  the current tab toggles the secondary panel).
	- It fills the width it's given and the tabs share it equally, so it grows on bigger
	  phones; AppShell caps the width and decides where it floats (its `bottomNav` slot).
-->
<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import {
		isCurrentNavItem,
		resolveNavHref,
		type SidebarNavItem
	} from '#lib/components/blocks/sidebar-nav/index.ts';

	let {
		items,
		action,
		label = 'Main',
		onselect
	}: {
		/** The links, in order. Same shape as SidebarNav's, so both navs can share one list. */
		items: SidebarNavItem[];
		/** Optional extra link after the pill, as its own round button, never highlighted. */
		action?: SidebarNavItem;
		/** Accessible name of the nav landmark (screen readers announce "Main navigation"). */
		label?: string;
		/**
		 * Called when a link is clicked, before the browser follows it. `current` is true when
		 * it's the link for the page you're on (or a page under it). Call
		 * `event.preventDefault()` to stay on the page.
		 */
		onselect?: (event: MouseEvent, item: SidebarNavItem, current: boolean) => void;
	} = $props();

	/**
	 * Look of each pill (the tabs, and the switch): a white (dark: popover) rounded bar with
	 * a hairline border and a shadow, so it reads as floating over the page. The buttons
	 * inside have no borders of their own, so there are no lines between them.
	 */
	const pillClass = 'flex rounded-full border bg-background p-1 shadow-lg dark:bg-popover';
</script>

{#snippet link(item: SidebarNavItem, current: boolean, className: string)}
	<!--
		56px tall. The 10px label is the size of iOS tab bar labels; thin side padding and
		slightly tight letter spacing let the longest label, "availability", fit at 390px.
	-->
	<Button
		href={resolveNavHref(item.href)}
		variant="ghost"
		aria-current={current ? 'page' : undefined}
		data-active={current || undefined}
		class="h-14 flex-col gap-1 rounded-full px-0.5 text-[0.625rem] font-normal tracking-tight data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground [&_svg:not([class*='size-'])]:size-5 {className}"
		onclick={(event: MouseEvent) => onselect?.(event, item, current)}
	>
		<!-- The current tab's icon takes the theme color, like SidebarNav's. -->
		<item.icon class={current ? 'text-sidebar-primary' : undefined} />
		<span class="max-w-full truncate">{item.label}</span>
	</Button>
{/snippet}

<nav aria-label={label} class="flex w-full items-center gap-2">
	<div class="{pillClass} min-w-0 flex-1">
		{#each items as item (item.href)}
			<!-- min-w-0 + flex-1: the tabs split the pill's width equally. -->
			{@render link(item, isCurrentNavItem(item.href, page.url), 'min-w-0 flex-1')}
		{/each}
	</div>
	{#if action}
		<div class="{pillClass} shrink-0">
			{@render link(action, false, 'w-14')}
		</div>
	{/if}
</nav>

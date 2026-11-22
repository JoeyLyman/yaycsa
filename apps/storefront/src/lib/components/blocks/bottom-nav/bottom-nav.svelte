<!--
	BottomNav: the phone's nav, a floating row of joined buttons (shadcn's ButtonGroup),
	each an icon over a small label. The same links as the wide screen's SidebarNav.

	- The current page's link (or the link for a section you're inside) is highlighted, its
	  icon turns the theme color, and it's marked aria-current="page", same as SidebarNav.
	- An optional `action` link floats just after the group as its own button (e.g. the
	  Buy/Sell switch). It's never highlighted.
	- `onselect` runs on every click, so the caller can do more than navigate (e.g. clicking
	  the current tab toggles the secondary panel).

	This only draws the bar; AppShell decides where it floats (its `bottomNav` slot).
-->
<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import * as ButtonGroup from '#lib/components/bits-shadcn/button-group/index.ts';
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
		/** Optional extra link after the group, as its own floating button, never highlighted. */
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
</script>

{#snippet link(item: SidebarNavItem, current: boolean)}
	<!--
		56px square: five tabs plus the switch fit a 390px phone with 16px gutters.
		The 10px label is the size of iOS tab bar labels. Thin side padding and slightly tight
		letter spacing let the longest label, "availability", fit with a few px to spare.
		Outline buttons are see-through in dark mode, which a bar floating over the page
		can't be, so dark mode gets the opaque popover color.
	-->
	<Button
		href={resolveNavHref(item.href)}
		variant="outline"
		aria-current={current ? 'page' : undefined}
		data-active={current || undefined}
		class="size-14 flex-col gap-1 px-0.5 text-[0.625rem] font-normal tracking-tight dark:bg-popover data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground [&_svg:not([class*='size-'])]:size-5"
		onclick={(event: MouseEvent) => onselect?.(event, item, current)}
	>
		<!-- The current tab's icon takes the theme color, like SidebarNav's. -->
		<item.icon class={current ? 'text-sidebar-primary' : undefined} />
		<span class="max-w-full truncate">{item.label}</span>
	</Button>
{/snippet}

<nav aria-label={label}>
	<!-- A group of groups: ButtonGroup puts a small gap between the tabs and the switch. -->
	<ButtonGroup.Root>
		<ButtonGroup.Root class="rounded-lg shadow-lg">
			{#each items as item (item.href)}
				{@render link(item, isCurrentNavItem(item.href, page.url))}
			{/each}
		</ButtonGroup.Root>
		{#if action}
			<ButtonGroup.Root class="rounded-lg shadow-lg">
				{@render link(action, false)}
			</ButtonGroup.Root>
		{/if}
	</ButtonGroup.Root>
</nav>

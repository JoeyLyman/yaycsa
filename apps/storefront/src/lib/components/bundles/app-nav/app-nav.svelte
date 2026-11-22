<!--
	AppNav: the app's tabs for the current mode plus the Buy/Sell switch, drawn either in the
	wide screen's sidebar or as the phone's floating bottom bar.

	Clicking works like Apple Maps' sidebar:
	- the tab you're on opens or closes the secondary panel (no page load);
	- any other tab, or the Buy/Sell switch, goes to that page with the panel open. If the
	  panel was closed, it slides open once the new page is showing.

	Must be rendered inside AppShell (it uses the shell's panel state).
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { BottomNav } from '#lib/components/blocks/bottom-nav/index.ts';
	import {
		resolveNavHref,
		SidebarNav,
		type SidebarNavItem
	} from '#lib/components/blocks/sidebar-nav/index.ts';
	import { usePanel } from '#lib/components/layouts/app-shell/index.ts';
	import type { AppNavState } from './app-nav-state.svelte.ts';

	let {
		nav,
		placement
	}: {
		/** The shared nav state (tabs, Buy/Sell switch), created once in the (app) layout. */
		nav: AppNavState;
		/** Where this copy of the nav is drawn: the wide sidebar or the narrow bottom bar. */
		placement: 'sidebar' | 'bottom';
	} = $props();

	/** The shell's secondary panel, which the tabs open and close. */
	const panel = usePanel();

	function select(event: MouseEvent, item: SidebarNavItem, current: boolean) {
		// Leave Cmd/Ctrl/Shift/Alt-clicks and middle-clicks (new tab or window) to the browser.
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return;
		}
		if (current) {
			event.preventDefault();
			panel.toggle();
		} else if (!panel.open) {
			// Open the panel only after the new page is up. Opening it first would let the
			// new page's panel appear already open, with no slide.
			event.preventDefault();
			// resolveNavHref() is resolve() with a wider type (see sidebar-nav-links.ts); the
			// lint rule only recognizes resolve() by name.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			goto(resolveNavHref(item.href)).then(() => panel.show());
		}
		// Otherwise the panel is already open: the link just goes to the other page.
	}
</script>

{#if placement === 'sidebar'}
	<SidebarNav items={nav.tabs} action={nav.modeSwitch} onselect={select} />
{:else}
	<BottomNav items={nav.tabs} action={nav.modeSwitch} onselect={select} />
{/if}

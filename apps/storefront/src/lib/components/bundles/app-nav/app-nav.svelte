<!--
	AppNav: the app's tabs for the current mode plus the Buy/Sell switch, drawn either in the
	wide screen's sidebar or as the phone's floating bottom bar.

	Tabs whose page has a secondary panel (`hasPanel`, e.g. Explore) work like Apple Maps'
	sidebar:
	- in the sidebar (wide): clicking the tab you're on, or the chevron on it, opens or
	  closes the side panel (no page load). Clicking it from another page goes there with
	  the panel open; if the panel was closed, it slides open once the page is showing.
	- in the bottom bar (narrow): tapping the tab you're on pulls the bottom sheet up or
	  lets it drop to its peek. Arriving from another page leaves the sheet as it was (it
	  starts peeking, so the map shows first).
	Tabs without a panel are plain links.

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
		// A page without a panel: just a link.
		if (!item.hasPanel) return;

		if (placement === 'bottom') {
			if (current) {
				event.preventDefault();
				panel.toggleSheet();
			}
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
		// Otherwise the panel is already open: the link just goes to the page.
	}
</script>

{#if placement === 'sidebar'}
	<SidebarNav
		items={nav.tabs}
		action={nav.modeSwitch}
		panelOpen={panel.open}
		onselect={select}
		onpaneltoggle={() => panel.toggle()}
	/>
{:else}
	<BottomNav items={nav.tabs} action={nav.modeSwitch} onselect={select} />
{/if}

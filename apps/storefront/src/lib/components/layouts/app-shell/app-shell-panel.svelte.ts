import { createContext } from 'svelte';

/**
 * The secondary panel's state, shared through context: the nav opens and closes it (like
 * Apple Maps' sidebar items) and every page's SidePanel shows it. There are two separate
 * states, because the panel is a different thing on each screen size:
 * - wide screens: a side panel, open or closed (`open`);
 * - narrow screens: a bottom sheet, pulled up or peeking (`sheetExpanded`).
 * Each starts the way that screen should first look, and resizing across the breakpoint
 * keeps both as they were.
 *
 * AppShell creates one and keeps it for as long as you stay inside the shell, so the panel
 * stays the way you left it as you move between pages. Read it with `usePanel()` anywhere
 * inside AppShell. Same idea as shadcn's `useSidebar()` for the primary sidebar.
 */
export class PanelState {
	/**
	 * Wide screens: true while the side panel is showing. Starts open (like Apple Maps); a
	 * full page reload opens it again, since this lives in memory only.
	 */
	open = $state(true);

	/**
	 * True while a page's SidePanel has sheets open (its `layers`, e.g. a business opened
	 * from Explore). Wide screens: the sheets cover the primary sidebar and the panel (Joe,
	 * 2026-12-19), so AppShell hides the sidebar under them. The panel's own open or closed
	 * state doesn't change. SidePanel sets it; false on pages without sheets.
	 */
	sheetsOpen = $state(false);

	/**
	 * Narrow screens: true while the bottom sheet is pulled up to full height, false while
	 * it only peeks above the nav. Starts peeking, so the page (Explore's map) shows first.
	 */
	sheetExpanded = $state(false);

	/** Open the side panel (no-op if it's already open). */
	show() {
		this.open = true;
	}

	/** Close the side panel. */
	close() {
		this.open = false;
	}

	/** Close the side panel if it's open, open it if closed: clicking the current tab or its chevron. */
	toggle() {
		this.open = !this.open;
	}

	/** Pull the bottom sheet up to full height. */
	expandSheet() {
		this.sheetExpanded = true;
	}

	/** Let the bottom sheet drop back to peeking. */
	collapseSheet() {
		this.sheetExpanded = false;
	}

	/** Switch the bottom sheet between full height and peeking: tapping the current tab or the handle. */
	toggleSheet() {
		this.sheetExpanded = !this.sheetExpanded;
	}
}

/**
 * `usePanel()` returns the shell's PanelState; `setPanel()` is for AppShell only.
 * Throws if called outside AppShell.
 */
export const [usePanel, setPanel] = createContext<PanelState>();

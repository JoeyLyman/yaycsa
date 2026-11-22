import { createContext } from 'svelte';

/**
 * Whether the secondary panel (SidePanel) is open, shared through context: the nav opens,
 * closes or toggles it (like Apple Maps' sidebar items) and every page's SidePanel shows it.
 *
 * AppShell creates one and keeps it for as long as you stay inside the shell, so the panel
 * stays the way you left it as you move between pages. Read it with `usePanel()` anywhere
 * inside AppShell. Same idea as shadcn's `useSidebar()` for the primary sidebar.
 */
export class PanelState {
	/**
	 * True while the panel is showing. Starts open (like Apple Maps); a full page reload
	 * opens it again, since this lives in memory only.
	 */
	open = $state(true);

	/** Open the panel (no-op if it's already open). */
	show() {
		this.open = true;
	}

	/** Close the panel. */
	close() {
		this.open = false;
	}

	/** Close it if it's open, open it if it's closed: what clicking the current nav item does. */
	toggle() {
		this.open = !this.open;
	}
}

/**
 * `usePanel()` returns the shell's PanelState; `setPanel()` is for AppShell only.
 * Throws if called outside AppShell.
 */
export const [usePanel, setPanel] = createContext<PanelState>();

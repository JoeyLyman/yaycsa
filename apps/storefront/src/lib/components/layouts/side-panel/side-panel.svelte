<!--
	SidePanel: the secondary sidebar that opens and closes, like Apple Maps' "Search" panel.
	It sits at the left edge of the page area (right of the primary sidebar), with a title,
	a ✕ close button, and a body that scrolls on its own. The page content goes beside it.

	Open/closed comes from the shell (`usePanel()`), not from the page: the nav toggles it
	(click the current tab) and it stays as you left it when you move to another page.
	Must be rendered inside AppShell.

	Wide (md and up): a fixed-width, full-height column; the page fills the rest. Opening
	and closing slide it out from behind the primary sidebar, with the same 200ms
	width animation the primary sidebar uses to collapse.
	Narrow: for now the open panel covers the screen (the floating nav stays on top), closed
	with ✕. The phone version hasn't been sketched yet, so this is a placeholder.

	Slots:
	- panel:    what's inside the panel
	- children: the page content beside it
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import XIcon from 'phosphor-svelte/lib/XIcon';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';
	import { usePanel } from '#lib/components/layouts/app-shell/index.ts';

	let {
		title,
		panel,
		children
	}: {
		/** Heading at the top of the panel, e.g. "Explore". Also its accessible name. */
		title: string;
		panel: Snippet;
		children: Snippet;
	} = $props();

	/** The shell's shared open/closed state for the panel. */
	const panelState = usePanel();

	/** The wrapper whose width animates (set once it's on the page). */
	let wrapper = $state<HTMLDivElement>();

	/**
	 * Just before the panel opens, measure the wrapper. That makes the browser lay out the
	 * closed state first, so it animates the change. Without it, a panel that opens on a
	 * page that has only just appeared (the nav opens it right after moving to a new tab)
	 * would pop open with no slide, because the browser never saw it closed.
	 */
	$effect.pre(() => {
		const opening = panelState.open;
		if (opening && wrapper) wrapper.getBoundingClientRect();
	});
</script>

<!-- 28rem: the panel's width when open (the first version's 26rem, made a bit wider). -->
<div class="flex min-h-svh" style="--panel-width: 28rem;">
	<!--
		The panel stays mounted when closed, so it can animate and keeps its scroll position.
		Wide: this wrapper's width animates between 0 and the panel width, clipping the panel,
		which is pinned to the wrapper's right edge: so the panel's right edge appears first
		and it seems to slide out from behind the primary sidebar. No animation for people who
		turn on "reduce motion" (motion-safe).
		Closed, it's `inert`: hidden from screen readers and out of the tab order.
	-->
	<div
		bind:this={wrapper}
		data-slot="side-panel"
		data-state={panelState.open ? 'open' : 'closed'}
		inert={!panelState.open}
		class="max-md:fixed max-md:inset-0 max-md:z-40 max-md:data-[state=closed]:hidden md:sticky md:top-0 md:flex md:h-svh md:w-0 md:shrink-0 md:justify-end md:self-start md:overflow-hidden md:duration-200 md:ease-linear md:data-[state=open]:w-(--panel-width) md:motion-safe:transition-[width]"
	>
		<aside
			aria-label={title}
			class="flex h-full w-full flex-col bg-sidebar text-sidebar-foreground md:w-(--panel-width) md:shrink-0 md:border-e"
		>
			<PaneHeader>
				<h2 class="truncate">{title}</h2>
				{#snippet actions()}
					<Button
						variant="ghost"
						size="icon"
						class="size-8"
						aria-label="Close {title}"
						onclick={() => panelState.close()}
					>
						<XIcon />
					</Button>
				{/snippet}
			</PaneHeader>
			<!-- Narrow: room at the bottom so the floating nav doesn't cover the end of the list. -->
			<div class="min-h-0 flex-1 overflow-y-auto px-4 pb-4 text-sm max-md:pb-24">
				{@render panel()}
			</div>
		</aside>
	</div>
	<div class="min-w-0 flex-1">
		{@render children()}
	</div>
</div>

<!--
	FullScreenOverlay: a screen that covers everything, nav included, for a quick task on
	top of the current page (e.g. Explore's search screen on phones). It fades in and out.
	A bar at the top comes from the `top` slot (e.g. a SearchField with a back arrow in it);
	the body goes below it.

	Built on shadcn's Sheet (a dialog: it keeps focus inside, closes on Escape, and stops
	the page behind from scrolling), stretched to full screen, without its ✕ button and
	without its slide. When it opens, the first text box inside gets the focus, so a phone
	shows its keyboard.

	Open/closed is the caller's: pass `open`, and close it in `onclose` (Escape calls it;
	the caller's own back button should too). Pair it with shallow routing so the phone's
	back button closes it as well.

	Slots:
	- top:      the bar at the top
	- children: the body
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Sheet from '#lib/components/bits-shadcn/sheet/index.ts';

	let {
		open,
		title,
		onclose,
		top,
		children
	}: {
		/** Whether the overlay is showing. */
		open: boolean;
		/** Its name for screen readers, e.g. "Search" (not shown). */
		title: string;
		/** Called on Escape: the caller closes the overlay. */
		onclose: () => void;
		top: Snippet;
		children: Snippet;
	} = $props();

	/** The overlay's element, once it's open (used to find the text box to focus). */
	let content = $state<HTMLElement | null>(null);
</script>

<!-- The Sheet asks to close (Escape) through the setter; the caller decides. -->
<Sheet.Root
	bind:open={
		() => open,
		(next) => {
			if (!next) onclose();
		}
	}
>
	<!--
		Full screen on the page's own background (near-black in dark mode). The Sheet slides
		in from the side by setting --tw-enter/exit-translate-x; zeroing them (with ! to beat
		its more specific selectors) leaves just the fade.
	-->
	<Sheet.Content
		bind:ref={content}
		side="right"
		showCloseButton={false}
		class="w-full gap-0 border-0 bg-background p-0 data-[side=right]:w-full data-[side=right]:border-l-0 data-[side=right]:sm:max-w-none data-open:[--tw-enter-translate-x:0px]! data-closed:[--tw-exit-translate-x:0px]!"
		onOpenAutoFocus={(event) => {
			event.preventDefault();
			content?.querySelector('input')?.focus();
		}}
	>
		<Sheet.Title class="sr-only">{title}</Sheet.Title>
		<!--
			The top bar sits exactly where a page's floating top bar does (16px from the top
			and sides, or 8px below the notch), so a search bar seems to stay put as the
			screen fades in around it.
		-->
		<div class="shrink-0 px-4 pt-[max(1rem,calc(env(safe-area-inset-top)+0.5rem))]">
			{@render top()}
		</div>
		<div class="min-h-0 flex-1 overflow-y-auto p-4 text-sm">
			{@render children()}
		</div>
	</Sheet.Content>
</Sheet.Root>

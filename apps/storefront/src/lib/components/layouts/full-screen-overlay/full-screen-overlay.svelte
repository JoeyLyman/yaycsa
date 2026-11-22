<!--
	FullScreenOverlay: a screen that covers everything, nav included, for a quick task on
	top of the current page (e.g. Explore's search screen on phones). A ‹ back arrow sits at
	the top left; the rest of the top row comes from the `top` slot, the body below it.

	Built on shadcn's Sheet (a dialog: it keeps focus inside, closes on Escape, and stops
	the page behind from scrolling), stretched to full screen, without its ✕ button. When it
	opens, the first text box inside gets the focus, so a phone shows its keyboard.

	Open/closed is the caller's: pass `open`, and close it in `onback` (called by the back
	arrow and Escape). Pair it with shallow routing so the phone's back button closes it too.

	Slots:
	- top:      the top row's content right of the back arrow (e.g. a SearchField)
	- children: the body
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import CaretLeftIcon from 'phosphor-svelte/lib/CaretLeftIcon';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import * as Sheet from '#lib/components/bits-shadcn/sheet/index.ts';

	let {
		open,
		title,
		onback,
		top,
		children
	}: {
		/** Whether the overlay is showing. */
		open: boolean;
		/** Its name for screen readers, e.g. "Search" (not shown). */
		title: string;
		/** Called by the back arrow and Escape: the caller closes the overlay. */
		onback: () => void;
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
			if (!next) onback();
		}
	}
>
	<Sheet.Content
		bind:ref={content}
		side="right"
		showCloseButton={false}
		class="w-full gap-0 border-0 p-0 data-[side=right]:w-full data-[side=right]:border-l-0 data-[side=right]:sm:max-w-none"
		onOpenAutoFocus={(event) => {
			event.preventDefault();
			content?.querySelector('input')?.focus();
		}}
	>
		<Sheet.Title class="sr-only">{title}</Sheet.Title>
		<!--
			The top row: back arrow + `top`, below the notch if there is one. 16px on the right,
			like the gutters elsewhere; 8px on the left, where the arrow's round button sits.
		-->
		<div
			class="flex shrink-0 items-center gap-1 ps-2 pe-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2"
		>
			<Button
				variant="ghost"
				size="icon"
				class="size-10 shrink-0 rounded-full [&_svg:not([class*='size-'])]:size-5"
				aria-label="Back"
				onclick={onback}
			>
				<CaretLeftIcon />
			</Button>
			<div class="min-w-0 flex-1">
				{@render top()}
			</div>
		</div>
		<div class="min-h-0 flex-1 overflow-y-auto px-4 pb-4 text-sm">
			{@render children()}
		</div>
	</Sheet.Content>
</Sheet.Root>

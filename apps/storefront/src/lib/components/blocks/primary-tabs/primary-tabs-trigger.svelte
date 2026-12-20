<!--
	PrimaryTabsTrigger: shadcn's Tabs.Trigger as a card that stands out (Joe, 2026-12-16), in
	the look of shadcn's choice cards (a radio group in a Field label):
	- the tab showing: an amber edge on an amber tint, its words in full color. Light, a solid
	  light amber (14% amber in the page color), since a see-through tint over a gray sheet
	  turns taupe; dark, a see-through amber tint (primary/15), like shadcn's;
	- the others: like Explore's cards (Joe, 2026-12-16: they didn't stand out), the cards'
	  darker see-through fill and thin edge (--sidebar-tint, --card-edge), their words dimmer;
	- pointed at: a light gray fill (the tab showing keeps its amber edge).
	The heading font, semibold, 15px on a phone and 16px wide, keeping its capitals (Joe,
	2026-12-16: a little smaller and less bold than the first 16 / 18px bold, which looked
	cramped in its card). Each tab is as wide as its word plus an equal share of the room left
	(flex-auto), so a long word ("Purchases") gets the same space around it as a short one.
	With a `count`, the count sits under the word, smaller and dimmer, at every width (Joe,
	2026-12-20: "Offers" over "3"), inside the same 48px.
	Use inside PrimaryTabsList.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import * as Tabs from '#lib/components/bits-shadcn/tabs/index.ts';
	import { cn } from '#lib/components/utils.ts';

	let {
		class: className,
		count,
		children,
		...rest
	}: ComponentProps<typeof Tabs.Trigger> & {
		/** How many things the tab holds, shown under its word; none shown when undefined. */
		count?: number;
	} = $props();
</script>

<Tabs.Trigger
	class={cn(
		'h-full flex-auto rounded-xl border-card-edge bg-sidebar-tint px-2 font-heading text-[15px] font-semibold text-muted-foreground normal-case md:text-base',
		'hover:bg-muted hover:text-foreground',
		'data-active:border-primary/60 data-active:bg-[color-mix(in_srgb,var(--primary)_14%,var(--background))] data-active:text-foreground data-active:hover:bg-muted',
		'group-data-[variant=default]/tabs-list:data-active:shadow-none',
		'dark:data-active:border-primary/60 dark:data-active:bg-primary/15 dark:data-active:hover:bg-muted',
		className
	)}
	{...rest}
>
	{#if count === undefined}
		{@render children?.()}
	{:else}
		<!-- The word, then its count under it in the body font, 12px, with even-width digits. -->
		<span class="flex flex-col items-center leading-tight">
			<span>{@render children?.()}</span>
			<span
				data-slot="primary-tabs-count"
				class="font-sans text-xs font-medium text-muted-foreground tabular-nums"
			>
				{count}
			</span>
		</span>
	{/if}
</Tabs.Trigger>

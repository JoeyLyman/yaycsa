<!--
	PrimaryTabsTrigger: shadcn's Tabs.Trigger as a card that stands out (Joe, 2026-12-16), in
	the look of shadcn's choice cards (a radio group in a Field label):
	- the tab showing: an amber edge on an amber tint, its words in full color. Light, a solid
	  light amber (14% amber in the page color), since a see-through tint over a gray sheet
	  turns taupe; dark, a see-through amber tint (primary/15), like shadcn's;
	- the others: like Explore's cards (Joe, 2026-12-16: they didn't stand out), the cards'
	  darker see-through fill and thin edge (--sidebar-tint, --card-edge), their words dimmer;
	- pointed at: a light gray fill (the tab showing keeps its amber edge).
	The heading font, bold, bigger (16px on a phone, 18px wide), keeping its capitals.
	Use inside PrimaryTabsList.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import * as Tabs from '#lib/components/bits-shadcn/tabs/index.ts';
	import { cn } from '#lib/components/utils.ts';

	let { class: className, children, ...rest }: ComponentProps<typeof Tabs.Trigger> = $props();
</script>

<Tabs.Trigger
	class={cn(
		'h-full rounded-xl border-card-edge bg-sidebar-tint font-heading text-base font-bold text-muted-foreground normal-case md:text-lg',
		'hover:bg-muted hover:text-foreground',
		'data-active:border-primary/60 data-active:bg-[color-mix(in_srgb,var(--primary)_14%,var(--background))] data-active:text-foreground data-active:hover:bg-muted',
		'group-data-[variant=default]/tabs-list:data-active:shadow-none',
		'dark:data-active:border-primary/60 dark:data-active:bg-primary/15 dark:data-active:hover:bg-muted',
		className
	)}
	{...rest}
>
	{@render children?.()}
</Tabs.Trigger>

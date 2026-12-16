<!--
	PrimaryTabsList: shadcn's Tabs.List for a page's main tabs, its navigation (e.g. a
	business page's Offers, Sales, Purchases, Joe 2026-12-16). No gray track: each tab
	(PrimaryTabsTrigger) is its own bordered card, 6px apart, 48px tall. Use inside shadcn's
	Tabs.Root, with Tabs.Content as usual.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import * as Tabs from '#lib/components/bits-shadcn/tabs/index.ts';
	import { cn } from '#lib/components/utils.ts';

	let { class: className, children, ...rest }: ComponentProps<typeof Tabs.List> = $props();
</script>

<Tabs.List
	data-look="primary"
	class={cn('w-full gap-1.5 bg-transparent p-0 group-data-horizontal/tabs:h-12', className)}
	{...rest}
>
	{@render children?.()}
</Tabs.List>

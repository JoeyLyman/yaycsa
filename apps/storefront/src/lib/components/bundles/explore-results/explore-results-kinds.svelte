<!--
	A business's kinds ("Farm · Restaurant · Store") with a small icon before each word (Joe,
	2026-11-26): wheat for a farm, a bowl of food for a restaurant, a storefront for a store, a
	truck for a distributor. With `iconsOnly`, just the icons (Joe, 2026-11-28: when the words
	don't fit beside the name); the words stay for screen readers and as a tooltip. Nothing
	when the business hasn't said what it is.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import type { IconComponentProps } from 'phosphor-svelte';
	import BowlFoodIcon from 'phosphor-svelte/lib/BowlFoodIcon';
	import GrainsIcon from 'phosphor-svelte/lib/GrainsIcon';
	import StorefrontIcon from 'phosphor-svelte/lib/StorefrontIcon';
	import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
	import type { BusinessKind } from '#lib/api/shop/explore-types.ts';
	import { cn } from '#lib/components/utils.ts';

	let {
		kinds,
		iconsOnly = false,
		class: className
	}: {
		/** What the business is, in the order it gave them. */
		kinds: BusinessKind[];
		/** True: icons only, the words hidden from sight (not from screen readers). */
		iconsOnly?: boolean;
		/** Extra classes, e.g. to place it. */
		class?: string;
	} = $props();

	/** Each kind's word and icon. */
	const looks: Record<BusinessKind, { label: string; icon: Component<IconComponentProps> }> = {
		farm: { label: 'Farm', icon: GrainsIcon },
		restaurant: { label: 'Restaurant', icon: BowlFoodIcon },
		store: { label: 'Store', icon: StorefrontIcon },
		distributor: { label: 'Distributor', icon: TruckIcon }
	};
</script>

{#if kinds.length > 0}
	<p
		data-slot="explore-results-kinds"
		data-icons-only={iconsOnly || undefined}
		title={iconsOnly ? kinds.map((kind) => looks[kind].label).join(' · ') : undefined}
		class={cn('flex flex-wrap items-center gap-x-1', iconsOnly && 'gap-x-1.5', className)}
	>
		{#each kinds as kind, index (kind)}
			{@const look = looks[kind]}
			{#if index > 0 && !iconsOnly}<span aria-hidden="true">·</span>{/if}
			<span class="inline-flex items-center gap-1">
				<look.icon aria-hidden="true" class={iconsOnly ? 'size-4 shrink-0' : 'size-3.5 shrink-0'} />
				<span class={iconsOnly ? 'sr-only' : undefined}>{look.label}</span>
			</span>
		{/each}
	</p>
{/if}

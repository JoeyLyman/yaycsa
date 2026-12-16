<!--
	A business's kinds ("Farm · Restaurant · Store") with a small icon before each word (Joe,
	2026-11-26): wheat for a farm, a bowl of food for a restaurant, a storefront for a store, a
	truck for a distributor; then where it is, when given: "Albany, OR · 2.5 mi" (Joe,
	2026-11-28: the town shares the kinds' row). With `iconsOnly`, the kinds are just their
	icons (when the words don't fit beside the name); the words stay for screen readers and as
	a tooltip.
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
		town = '',
		distance = '',
		class: className
	}: {
		/** What the business is, in the order it gave them. */
		kinds: BusinessKind[];
		/** True: icons only, the words hidden from sight (not from screen readers). */
		iconsOnly?: boolean;
		/** Its town after the kinds, e.g. "Albany, OR" (as written: a name). '' for none. */
		town?: string;
		/** How far away, after the town, e.g. "2.5 mi". '' for none. */
		distance?: string;
		/** Extra classes, e.g. to place it. */
		class?: string;
	} = $props();

	/**
	 * Each kind's word, its icon, and the icon's color: the kind's own, the same as its pin
	 * (Joe, 2026-12-16; layout.css, --kind-…), so a farm's wheat is emerald here and on the map.
	 */
	const looks: Record<
		BusinessKind,
		{ label: string; icon: Component<IconComponentProps>; color: string }
	> = {
		farm: { label: 'Farm', icon: GrainsIcon, color: 'text-kind-farm' },
		restaurant: { label: 'Restaurant', icon: BowlFoodIcon, color: 'text-kind-restaurant' },
		store: { label: 'Store', icon: StorefrontIcon, color: 'text-kind-store' },
		distributor: { label: 'Distributor', icon: TruckIcon, color: 'text-kind-distributor' }
	};
</script>

{#if kinds.length > 0 || town || distance}
	<p
		data-slot="explore-results-kinds"
		data-icons-only={iconsOnly || undefined}
		class={cn('flex flex-wrap items-center gap-x-1', className)}
	>
		<!-- The kinds; with icons only, their words are a tooltip and read by screen readers. -->
		<span
			class={['inline-flex items-center', iconsOnly ? 'gap-x-1.5' : 'gap-x-1']}
			title={iconsOnly ? kinds.map((kind) => looks[kind].label).join(' · ') : undefined}
		>
			{#each kinds as kind, index (kind)}
				{@const look = looks[kind]}
				{#if index > 0 && !iconsOnly}<span aria-hidden="true">·</span>{/if}
				<span class="inline-flex items-center gap-1">
					<look.icon
						aria-hidden="true"
						class={[iconsOnly ? 'size-4 shrink-0' : 'size-3.5 shrink-0', look.color]}
					/>
					<span class={iconsOnly ? 'sr-only' : undefined}>{look.label}</span>
				</span>
			{/each}
		</span>
		{#if town}
			{#if kinds.length > 0}<span aria-hidden="true">·</span>{/if}
			<span class="normal-case">{town}</span>
		{/if}
		{#if distance}
			{#if kinds.length > 0 || town}<span aria-hidden="true">·</span>{/if}
			<span>{distance}</span>
		{/if}
	</p>
{/if}

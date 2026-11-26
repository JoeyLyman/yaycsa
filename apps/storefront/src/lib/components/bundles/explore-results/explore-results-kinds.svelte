<!--
	A business's kinds line ("Farm · Restaurant · Store") with a small icon before each word
	(Joe, 2026-11-26): wheat for a farm, a bowl of food for a restaurant, a storefront for a
	store, a truck for a distributor. Nothing when the business hasn't said what it is.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import type { IconComponentProps } from 'phosphor-svelte';
	import BowlFoodIcon from 'phosphor-svelte/lib/BowlFoodIcon';
	import GrainsIcon from 'phosphor-svelte/lib/GrainsIcon';
	import StorefrontIcon from 'phosphor-svelte/lib/StorefrontIcon';
	import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
	import type { BusinessKind } from '#lib/api/shop/explore-types.ts';

	let {
		kinds
	}: {
		/** What the business is, in the order it gave them. */
		kinds: BusinessKind[];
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
	<p data-slot="explore-results-kinds" class="flex flex-wrap items-center gap-x-1">
		{#each kinds as kind, index (kind)}
			{@const look = looks[kind]}
			{#if index > 0}<span aria-hidden="true">·</span>{/if}
			<span class="inline-flex items-center gap-1">
				<look.icon aria-hidden="true" class="size-3.5 shrink-0" />{look.label}
			</span>
		{/each}
	</p>
{/if}

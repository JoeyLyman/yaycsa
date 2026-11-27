<!--
	A market's or pickup spot's sheet on Explore, simple for now (Joe, 2026-11-26): what it
	is, its address, who added it, and the sellers with a pickup there and when each is open
	(each opens its sheet).
	Later: every offer picked up there, its past activity, photos (design/explore.md,
	"Business page ideas").
-->
<script lang="ts">
	import type { ExploreLocationDetail, LocationKind } from '#lib/api/shop/explore-types.ts';
	import ExploreSheetsRow from './explore-sheets-row.svelte';
	import ExploreSheetsSection from './explore-sheets-section.svelte';
	import { businessPinKey } from './explore-sheets-pins.ts';
	import { scheduleText } from './explore-sheets-text.ts';

	let {
		detail,
		highlightedKey = null,
		onopenbusiness,
		onhover
	}: {
		/** The place; undefined while it loads, null if there's no such place. */
		detail: ExploreLocationDetail | null | undefined;
		/** The pin pointed at on the map: its row lights up. */
		highlightedKey?: string | null;
		/** A seller was clicked: open its sheet on top. */
		onopenbusiness: (slug: string) => void;
		/** The mouse moved onto a row (its pin's key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();

	/** What each kind of place is called. */
	const kindNames: Record<LocationKind, string> = {
		farm: 'Farm',
		restaurant: 'Restaurant',
		store: 'Store',
		distributor: 'Distributor',
		farmers_market: 'Farmers market',
		farmstand: 'Farmstand',
		pickup_spot: 'Pickup spot'
	};
</script>

{#if detail === undefined}
	<p class="py-4 text-muted-foreground">Loading…</p>
{:else if detail === null}
	<p class="py-4 text-muted-foreground">This place isn't on the map anymore.</p>
{:else}
	{@const address = [
		detail.addressLine1,
		[detail.city, [detail.region, detail.postalCode].filter(Boolean).join(' ')]
			.filter(Boolean)
			.join(', ')
	]
		.filter(Boolean)
		.join(', ')}
	<div data-slot="explore-sheets-place" class="flex flex-col gap-5 pt-1">
		<div class="flex flex-col gap-0.5 text-muted-foreground">
			<p>{kindNames[detail.locationKind]}</p>
			<!-- Addresses and names show as written (proper nouns keep their capitals). -->
			{#if address}<p class="normal-case">{address}</p>{/if}
			{#if detail.addedBy}
				{@const addedBy = detail.addedBy}
				<p>
					Added by
					<button
						type="button"
						class="text-primary normal-case underline-offset-4 hover:underline"
						onclick={() => onopenbusiness(addedBy.slug)}
					>
						{addedBy.name}
					</button>
				</p>
			{/if}
		</div>

		{#if detail.sellersHere.length > 0}
			<ExploreSheetsSection title="Sellers here" tone="seller">
				{#each detail.sellersHere as seller (seller.slug)}
					<ExploreSheetsRow
						label={seller.name}
						detail={seller.optionName}
						note={seller.schedule ? scheduleText(seller.schedule) : ''}
						pinKey={businessPinKey(seller.slug)}
						highlighted={highlightedKey === businessPinKey(seller.slug)}
						onclick={() => onopenbusiness(seller.slug)}
						{onhover}
					/>
				{/each}
			</ExploreSheetsSection>
		{/if}
	</div>
{/if}

<!--
	A market's or pickup spot's sheet on Explore, simple for now (Joe, 2026-11-26): what it
	is, its address, who added it, its photos (when it has some), and the sellers with a pickup
	there, each as its full card saying what it calls the pickup and when it's open (Joe,
	2026-11-28; each opens its sheet).
	Later: every offer picked up there, its past activity (design/explore.md, "Business page
	ideas").
-->
<script lang="ts">
	import type { ExploreLocationDetail, LocationKind } from '#lib/api/shop/explore-types.ts';
	import {
		ExploreResultsCard,
		ExploreResultsPhotos
	} from '#lib/components/bundles/explore-results/index.ts';
	import ExploreSheetsSection from './explore-sheets-section.svelte';
	import { businessPinKey } from './explore-sheets-pins.ts';
	import { scheduleText } from './explore-sheets-text.ts';

	let {
		detail,
		highlightedKey = null,
		hrefFor,
		onopenbusiness,
		onhover
	}: {
		/** The place; undefined while it loads, null if there's no such place. */
		detail: ExploreLocationDetail | null | undefined;
		/** The pin pointed at on the map: its card lights up. */
		highlightedKey?: string | null;
		/** A business's page (resolved), for its card's link. */
		hrefFor: (slug: string) => string;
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

		{#if detail.photos.length > 0}
			<ExploreResultsPhotos photos={detail.photos} size="large" />
		{/if}

		{#if detail.sellersHere.length > 0}
			<ExploreSheetsSection title="Sellers here" tone="seller">
				{#each detail.sellersHere as seller (seller.slug)}
					<!-- Which of its pickups is here, and when: names and days keep their capitals. -->
					{#snippet pickupHere()}
						<p class="text-sidebar-foreground/85 normal-case">
							{seller.optionName}{#if seller.schedule}: {scheduleText(seller.schedule)}{/if}
						</p>
					{/snippet}
					<ExploreResultsCard
						business={seller}
						href={hrefFor(seller.slug)}
						highlighted={highlightedKey === businessPinKey(seller.slug)}
						extra={pickupHere}
						onopen={onopenbusiness}
						onhover={(slug) => onhover?.(slug ? businessPinKey(slug) : null)}
					/>
				{/each}
			</ExploreSheetsSection>
		{/if}
	</div>
{/if}

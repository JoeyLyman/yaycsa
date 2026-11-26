<!--
	A business's sheet on Explore (/@slug), a rough draft (Joe, 2026-11-26), top to bottom:
	- a cover photo (its first photo);
	- the card's lines: kinds, rating and town, how to get its food, who it buys from,
	  % to YAYCSA; its website;
	- the rest of its photos;
	- Pick up: its farmstand, markets and CSA spots (each opens that place's sheet);
	- Delivery: its delivery options;
	- Find its food at: the businesses that buy from it, by kind (each opens its sheet);
	- Buys from: the businesses it buys from, by kind.
	Each list's title has a dot in the color of its pins on the map. Ideas for later (tabs,
	reviews) are in design/explore.md, "Business page ideas".
-->
<script lang="ts">
	import type { ExploreBusinessDetail, ExploreBusinessRef } from '#lib/api/shop/explore-types.ts';
	import {
		buysLine,
		ExploreResultsPhotos,
		ExploreResultsRating,
		inCountOrder,
		kindHeading,
		kindsLine,
		percentLine,
		sellsLine
	} from '#lib/components/bundles/explore-results/index.ts';
	import ExploreSheetsRow from './explore-sheets-row.svelte';
	import ExploreSheetsSection from './explore-sheets-section.svelte';
	import { businessPinKey, locationPinKey } from './explore-sheets-pins.ts';

	let {
		detail,
		highlightedKey = null,
		onopenbusiness,
		onopenplace,
		onhover
	}: {
		/** The business; undefined while it loads, null if there's no such business. */
		detail: ExploreBusinessDetail | null | undefined;
		/** The pin pointed at on the map (e.g. "business:coquine"): its row lights up. */
		highlightedKey?: string | null;
		/** A buyer or seller was clicked: open its sheet on top. */
		onopenbusiness: (slug: string) => void;
		/** A pickup spot was clicked: open its sheet on top. */
		onopenplace: (key: string) => void;
		/** The mouse moved onto a row (its pin's key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();

	/** "Philomath, OR" from a town and state, or ''. */
	function town(city: string | null, region: string | null) {
		return [city, region].filter(Boolean).join(', ');
	}

	/** Businesses grouped by the kind they're listed under, in the card's order. */
	function grouped(businesses: ExploreBusinessRef[]) {
		const kinds = [...new Set(businesses.map((business) => business.groupKind))];
		return inCountOrder(
			kinds.map((kind) => ({
				kind,
				businesses: businesses.filter((business) => business.groupKind === kind)
			}))
		);
	}

	/** Its website's address without "https://www." (e.g. "gatheringtogetherfarm.com"). */
	function websiteLabel(website: string) {
		try {
			return new URL(website).hostname.replace(/^www\./, '');
		} catch {
			return website;
		}
	}
</script>

{#snippet businessList(businesses: ExploreBusinessRef[])}
	{#each grouped(businesses) as group (group.kind)}
		<p class="pt-1 text-xs font-semibold text-muted-foreground">
			{kindHeading(group.kind)} ({group.businesses.length})
		</p>
		{#each group.businesses as business (business.slug)}
			<ExploreSheetsRow
				label={business.name}
				detail={town(business.city, business.region)}
				pinKey={businessPinKey(business.slug)}
				highlighted={highlightedKey === businessPinKey(business.slug)}
				onclick={() => onopenbusiness(business.slug)}
				{onhover}
			/>
		{/each}
	{/each}
{/snippet}

{#if detail === undefined}
	<p class="py-4 text-muted-foreground">Loading…</p>
{:else if detail === null}
	<p class="py-4 text-muted-foreground">This business isn't on yaycsa.</p>
{:else}
	{@const kinds = kindsLine(detail.businessKinds)}
	{@const sells = sellsLine(detail.sells)}
	{@const buys = buysLine(detail.buys)}
	{@const percent = percentLine(detail.averagePercentToYaycsa)}
	<div data-slot="explore-sheets-business" class="flex flex-col gap-5 pt-1">
		{#if detail.photos[0]}
			<img
				src={detail.photos[0]}
				alt=""
				referrerpolicy="no-referrer"
				onerror={(event) => ((event.currentTarget as HTMLImageElement).hidden = true)}
				class="aspect-[5/2] w-full rounded-xl bg-muted object-cover"
			/>
		{/if}

		<div class="flex flex-col gap-0.5 text-muted-foreground">
			{#if kinds}<p>{kinds}</p>{/if}
			<ExploreResultsRating business={detail} />
			{#if sells}<p class="text-sidebar-foreground/85">{sells}</p>{/if}
			{#if buys}<p class="text-sidebar-foreground/85">{buys}</p>{/if}
			{#if percent}<p class="text-xs">{percent}</p>{/if}
			{#if detail.website}
				<!-- Its own website, outside the app, so resolve() doesn't apply. -->
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href={detail.website}
					target="_blank"
					rel="noopener"
					class="mt-1 w-fit text-primary underline-offset-4 hover:underline"
				>
					{websiteLabel(detail.website)}
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/if}
		</div>

		{#if detail.photos.length > 1}
			<ExploreResultsPhotos photos={detail.photos.slice(1)} size="large" />
		{/if}

		{#if detail.pickups.length > 0}
			<ExploreSheetsSection title="Pick up" tone="pickup">
				{#each detail.pickups as pickup (pickup.optionName)}
					<ExploreSheetsRow
						label={pickup.optionName}
						detail={[pickup.name, town(pickup.city, pickup.region)].join(' · ')}
						pinKey={locationPinKey(pickup.key)}
						highlighted={highlightedKey === locationPinKey(pickup.key)}
						onclick={() => onopenplace(pickup.key)}
						{onhover}
					/>
				{/each}
			</ExploreSheetsSection>
		{/if}

		{#if detail.deliveries.length > 0}
			<ExploreSheetsSection title="Delivery">
				{#each detail.deliveries as delivery (delivery)}
					<ExploreSheetsRow label={delivery} />
				{/each}
			</ExploreSheetsSection>
		{/if}

		{#if detail.buyers.length > 0}
			<ExploreSheetsSection title="Find its food at" tone="buyer">
				{@render businessList(detail.buyers)}
			</ExploreSheetsSection>
		{/if}

		{#if detail.sellers.length > 0}
			<ExploreSheetsSection title="Buys from" tone="seller">
				{@render businessList(detail.sellers)}
			</ExploreSheetsSection>
		{/if}
	</div>
{/if}

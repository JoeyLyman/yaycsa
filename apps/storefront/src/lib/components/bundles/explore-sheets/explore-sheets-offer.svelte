<!--
	One of a business's offers as its own sheet, on top of the business's (Joe, 2026-12-01: an
	offer card or its button opens it; for a pickup the map moves to the place). Its title is
	the offer's name. A stand-in for now, top to bottom:
	- who offers it ("from Gathering Together Farm") and its lines, as on its card;
	- a pickup's place ("at PSU Farmers Market · Portland, OR"; the name opens the place's
	  sheet), or the area a delivery covers ("to Portland");
	- where the order sheet (design/flows.md, 3b) or, for a menu-only offer, the menu will go.
-->
<script lang="ts">
	import type { ExploreBusinessDetail } from '#lib/api/shop/explore-types.ts';
	import ExploreSheetsOfferLines from './explore-sheets-offer-lines.svelte';
	import { findOffer } from './explore-sheets-offers.ts';

	let {
		detail,
		offerKey,
		onopenplace
	}: {
		/** The business offering it; undefined while it loads, null if there's no such business. */
		detail: ExploreBusinessDetail | null | undefined;
		/** Which of its offers ("pickup:PSU market pickup", see explore-sheets-offers.ts). */
		offerKey: string;
		/** The pickup's place was clicked: open its sheet on top. */
		onopenplace: (key: string) => void;
	} = $props();

	/** The offer, once the business has loaded; undefined while it loads or if it's gone. */
	const offer = $derived(detail ? findOffer(detail, offerKey) : undefined);
</script>

{#if detail === undefined}
	<p class="py-4 text-muted-foreground">Loading…</p>
{:else if detail === null || !offer}
	<p class="py-4 text-muted-foreground">This offer isn't on yaycsa anymore.</p>
{:else}
	<div data-slot="explore-sheets-offer" class="flex flex-col gap-6 pt-1">
		<div class="flex flex-col gap-0.5 text-muted-foreground">
			<!-- Business, place and area names keep their capitals. -->
			<p>From <span class="normal-case">{detail.name}</span></p>
			<ExploreSheetsOfferLines {offer} />
			{#if offer.kind === 'pickup'}
				{@const pickup = offer.pickup}
				{@const town = [pickup.city, pickup.region].filter(Boolean).join(', ')}
				<p>
					At
					<button
						type="button"
						class="text-link normal-case underline-offset-4 hover:underline"
						onclick={() => onopenplace(pickup.key)}
					>
						{pickup.name}
					</button>
					{#if town}<span class="normal-case">· {town}</span>{/if}
				</p>
			{:else if offer.delivery.area}
				<p>To <span class="normal-case">{offer.delivery.area}</span></p>
			{/if}
		</div>

		<!-- Stand-in until the order sheet and menus are built. -->
		<div
			data-slot="explore-sheets-offer-coming"
			class="flex flex-col gap-1 rounded-2xl border border-dashed border-muted-foreground/30 p-4 text-muted-foreground"
		>
			{#if offer.ordersOnline}
				<p class="font-semibold text-sidebar-foreground">The order sheet goes here</p>
				<p>Pick a day, type how much of each you want, and see the total. Coming soon.</p>
			{:else}
				<p class="font-semibold text-sidebar-foreground">The menu goes here</p>
				<!-- Menu-only offers are on-site only (Joe, 2026-12-14). -->
				<p>
					What <span class="normal-case">{detail.name}</span> usually has. It's on-site only: come by
					and buy it in person.
				</p>
			{/if}
		</div>
	</div>
{/if}

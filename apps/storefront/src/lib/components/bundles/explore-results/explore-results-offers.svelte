<!--
	A business's Offers on its card (Joe, 2026-11-28), like its Sales and Purchases rows: the
	counted line as the title ("Offers: delivery 1 · pickup 2 · on-site menu 1"), then a row of
	mini cards that scrolls sideways, one per offer (Joe, 2026-12-16: an offer is one list of
	items, and it can be had several ways): its name ("Wholesale fresh sheet"), then a line for
	each kind of way to get it, with how many: "delivery 3" (a truck), "pickup 3" (a pin),
	"on-site menu 1" (a basket; menu-only, bought in person). Delivery first, then pickup, then
	on-site, like a business page's checkboxes. Names keep their capitals. Nothing when it
	offers nothing.
-->
<script lang="ts">
	import BasketIcon from 'phosphor-svelte/lib/BasketIcon';
	import MapPinIcon from 'phosphor-svelte/lib/MapPinIcon';
	import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
	import type { ExploreOffer } from '#lib/api/shop/explore-types.ts';
	import { exploreMiniCardClass, exploreRowClass } from './explore-results-card-style.ts';
	import ExploreResultsLabeledLine from './explore-results-labeled-line.svelte';
	import type { LabeledLine } from './explore-results-lines.ts';

	let {
		offers,
		line,
		label
	}: {
		/** Its offers, each with how many ways there are to get it. */
		offers: ExploreOffer[];
		/** The title: its Offers line (null when it has none). */
		line: LabeledLine;
		/** What the row is, for screen readers, e.g. "Offers: Gathering Together Farm". */
		label: string;
	} = $props();

	/**
	 * An offer's lines under its name: each kind of way to get it that it has, with its icon
	 * and how many, delivery first. Each icon in its kind's color, as on the business page
	 * (Joe, 2026-12-19; explore-sheets-filters' offerBoxLooks): gold, the primary amber, brown.
	 */
	function waysOf(offer: ExploreOffer) {
		return [
			{ word: 'Delivery', count: offer.delivery, icon: TruckIcon, color: 'text-delivery' },
			{ word: 'Pickup', count: offer.pickup, icon: MapPinIcon, color: 'text-primary' },
			{ word: 'On-site menu', count: offer.onSite, icon: BasketIcon, color: 'text-on-site-icon' }
		].filter((way) => way.count > 0);
	}
</script>

{#if line || offers.length > 0}
	<div data-slot="explore-results-offers" class="mt-2 flex flex-col gap-1.5">
		{#if line}<ExploreResultsLabeledLine {line} />{/if}
		{#if offers.length > 0}
			<ul aria-label={label} class={exploreRowClass}>
				{#each offers as offer (offer.name)}
					<li class={exploreMiniCardClass}>
						<p class="font-semibold whitespace-nowrap text-sidebar-foreground normal-case">
							{offer.name}
						</p>
						{#each waysOf(offer) as way (way.word)}
							<p class="flex items-center gap-1 whitespace-nowrap text-sidebar-foreground/85">
								<way.icon class={['size-3 shrink-0', way.color]} aria-hidden="true" />
								{way.word}
								{way.count}
							</p>
						{/each}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}

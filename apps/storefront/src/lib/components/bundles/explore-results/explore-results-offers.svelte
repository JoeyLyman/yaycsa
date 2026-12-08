<!--
	A business's Offers on its card (Joe, 2026-11-28), like its Sales and Purchases rows: the
	counted line as the title ("Offers: 14 pickup · 3 delivery"), then a row of mini cards that
	scrolls sideways, one per way to get its food:
	- a pickup: "Pickup" with a pin, its name ("PSU market pickup"), its days and hours
	  ("Saturdays 8:30am – 2pm"), and its season if it has one ("Jun 13 – Nov 21 ’26");
	- a delivery: "Delivery" with a truck, its name, its days and window, and its order deadline
	  ("order by Mon 5pm").
	Names, days and months keep their capitals. Nothing when it offers nothing.
-->
<script lang="ts">
	import MapPinIcon from 'phosphor-svelte/lib/MapPinIcon';
	import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
	import type { ExploreOffer } from '#lib/api/shop/explore-types.ts';
	import { exploreMiniCardClass, exploreRowClass } from './explore-results-card-style.ts';
	import ExploreResultsLabeledLine from './explore-results-labeled-line.svelte';
	import type { LabeledLine } from './explore-results-lines.ts';
	import { deliveryWhenText, orderByText, scheduleParts } from './explore-results-schedules.ts';

	let {
		offers,
		line,
		label
	}: {
		/** Its pickups and deliveries. */
		offers: ExploreOffer[];
		/** The title: its Offers line (null when it has none). */
		line: LabeledLine;
		/** What the row is, for screen readers, e.g. "Offers: Gathering Together Farm". */
		label: string;
	} = $props();

	/** An offer's lines under its name: when, then its season or order deadline. */
	function detailsOf(offer: ExploreOffer): string[] {
		if (offer.kind === 'delivery') return [deliveryWhenText(offer), orderByText(offer)];
		if (!offer.schedule) return [offer.placeName];
		const { when, season } = scheduleParts(offer.schedule);
		return [when, season];
	}
</script>

{#if line || offers.length > 0}
	<div data-slot="explore-results-offers" class="mt-2 flex flex-col gap-1.5">
		{#if line}<ExploreResultsLabeledLine {line} />{/if}
		{#if offers.length > 0}
			<ul aria-label={label} class={exploreRowClass}>
				{#each offers as offer (`${offer.kind}:${offer.name}`)}
					{@const Icon = offer.kind === 'pickup' ? MapPinIcon : TruckIcon}
					<li class={exploreMiniCardClass}>
						<p class="flex items-center gap-1 text-muted-foreground">
							<Icon class="size-3 shrink-0" aria-hidden="true" />
							{offer.kind === 'pickup' ? 'Pickup' : 'Delivery'}
						</p>
						<p class="font-semibold whitespace-nowrap text-sidebar-foreground normal-case">
							{offer.name}
						</p>
						{#each detailsOf(offer).filter(Boolean) as detail (detail)}
							<p class="whitespace-nowrap text-sidebar-foreground/85 normal-case">{detail}</p>
						{/each}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}

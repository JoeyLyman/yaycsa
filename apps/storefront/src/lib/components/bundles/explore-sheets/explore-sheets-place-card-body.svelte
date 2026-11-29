<!--
	What's inside a place card (Joe, 2026-11-28: pickups and markets look like the business
	cards), top to bottom:
	- its title: a pickup's name as the seller wrote it ("Beaverton market pickup"), or the
	  place's own name;
	- what sort of place it is, with an icon: "Farmers market";
	- where: the place's name (when the title is a pickup's), town, and distance if known;
	- when the pickup is open: "Saturdays 9am – 3pm · Jun 13 – Nov 21";
	- how many sellers pick up there, when it's more than one;
	- its photos, when it has some.
	Names, towns and the schedule keep their capitals; the rest is lowercase like the app.
-->
<script lang="ts">
	import BowlFoodIcon from 'phosphor-svelte/lib/BowlFoodIcon';
	import GrainsIcon from 'phosphor-svelte/lib/GrainsIcon';
	import MapPinIcon from 'phosphor-svelte/lib/MapPinIcon';
	import StorefrontIcon from 'phosphor-svelte/lib/StorefrontIcon';
	import TentIcon from 'phosphor-svelte/lib/TentIcon';
	import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
	import type { Component } from 'svelte';
	import type {
		ExplorePlaceCard,
		LocationKind,
		PickupSchedule
	} from '#lib/api/shop/explore-types.ts';
	import {
		distanceText,
		ExploreResultsPhotos
	} from '#lib/components/bundles/explore-results/index.ts';
	import { scheduleText } from './explore-sheets-text.ts';

	let {
		place,
		title,
		schedule = null
	}: {
		place: ExplorePlaceCard;
		/** A pickup's name, shown first; the place's own name when left out. */
		title?: string;
		/** When the pickup is open, if known. */
		schedule?: PickupSchedule | null;
	} = $props();

	/** Each sort of place's name and icon. */
	const kinds: Record<LocationKind, { label: string; icon: Component }> = {
		farmers_market: { label: 'Farmers market', icon: TentIcon },
		pickup_spot: { label: 'Pickup spot', icon: MapPinIcon },
		farmstand: { label: 'Farmstand', icon: StorefrontIcon },
		farm: { label: 'Farm', icon: GrainsIcon },
		restaurant: { label: 'Restaurant', icon: BowlFoodIcon },
		store: { label: 'Store', icon: StorefrontIcon },
		distributor: { label: 'Distributor', icon: TruckIcon }
	};

	/** This place's sort. */
	const kind = $derived(kinds[place.locationKind]);

	/** The "where" line's parts: names (as written) and the distance (lowercase). */
	const whereParts = $derived(
		[
			{ text: title && title !== place.name ? place.name : '', isName: true },
			{ text: [place.city, place.region].filter(Boolean).join(', '), isName: true },
			{
				text: place.distanceMeters === null ? '' : distanceText(place.distanceMeters),
				isName: false
			}
		].filter((part) => part.text)
	);
</script>

<h3 class="font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case">
	{title ?? place.name}
</h3>
<p class="flex items-center gap-1">
	<kind.icon class="size-3.5 shrink-0" aria-hidden="true" />
	{kind.label}
</p>
{#if whereParts.length > 0}
	<!-- A wrapping row with an even gap, so the spacing around each "·" doesn't depend on whitespace. -->
	<p class="flex flex-wrap gap-x-1">
		{#each whereParts as part, index (part.text)}
			{#if index > 0}<span aria-hidden="true">·</span>{/if}
			<span class={part.isName ? 'normal-case' : undefined}>{part.text}</span>
		{/each}
	</p>
{/if}
{#if schedule}
	<p class="text-sidebar-foreground/85 normal-case">{scheduleText(schedule)}</p>
{/if}
{#if place.sellerCount > 1}<p>{place.sellerCount} sellers pick up here</p>{/if}
{#if place.photos.length > 0}
	<div class="mt-2">
		<ExploreResultsPhotos photos={place.photos} />
	</div>
{/if}

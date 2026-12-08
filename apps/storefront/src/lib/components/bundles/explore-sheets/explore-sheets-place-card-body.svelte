<!--
	What's inside a place card (Joe, 2026-11-28: pickups and markets look like the business
	cards), top to bottom:
	- one row (Joe, 2026-11-28: no repeating the place's name and kind): its title on the left,
	  a pickup's name as the seller wrote it ("PSU market pickup") or the place's own name; on
	  the right an icon (a pin for a pickup, otherwise the sort of place, e.g. a tent for a
	  farmers market), its town and how far away it is ("Portland, OR · 68 mi");
	- when the pickup is open: "Saturdays 8:30am – 2pm";
	- how many sellers offer pickup there, when it's more than one ("11 sellers offer pickup
	  here", Joe 2026-12-01);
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
	import { metersBetween } from '#lib/api/shop/explore-geo.ts';
	import type {
		ExplorePlaceCard,
		LocationKind,
		PickupSchedule
	} from '#lib/api/shop/explore-types.ts';
	import {
		distanceText,
		ExploreResultsPhotos,
		scheduleText
	} from '#lib/components/bundles/explore-results/index.ts';

	let {
		place,
		title,
		schedule = null,
		from = null
	}: {
		place: ExplorePlaceCard;
		/** A pickup's name, shown first (with a pin); the place's own name when left out. */
		title?: string;
		/** When the pickup is open, if known. */
		schedule?: PickupSchedule | null;
		/**
		 * Where its distance is measured from (the map's center), when the place doesn't come
		 * with one (a business's sheet). null for none.
		 */
		from?: [number, number] | null;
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

	/** The icon and its words (for a tooltip and screen readers): a pickup, or the place's sort. */
	const sort = $derived(title ? { label: 'Pickup', icon: MapPinIcon } : kinds[place.locationKind]);

	/** How far away: "68 mi", or '' when there's nothing to measure from. */
	const distance = $derived.by(() => {
		const meters = place.distanceMeters ?? (from ? metersBetween(from, place.point) : null);
		return meters === null ? '' : distanceText(meters);
	});

	/** "Portland, OR", or ''. */
	const town = $derived([place.city, place.region].filter(Boolean).join(', '));
</script>

<div class="flex items-start justify-between gap-3">
	<h3
		class="min-w-0 font-heading text-base leading-snug font-bold text-sidebar-foreground normal-case"
	>
		{title ?? place.name}
	</h3>
	<p class="flex shrink-0 items-center gap-x-1 pt-0.5">
		<span class="inline-flex items-center" title={sort.label}>
			<sort.icon class="size-4 shrink-0" aria-hidden="true" />
			<span class="sr-only">{sort.label}</span>
		</span>
		{#if town}<span class="normal-case">{town}</span>{/if}
		{#if town && distance}<span aria-hidden="true">·</span>{/if}
		{#if distance}<span>{distance}</span>{/if}
	</p>
</div>
{#if schedule}
	<p class="text-sidebar-foreground/85 normal-case">{scheduleText(schedule)}</p>
{/if}
{#if place.sellerCount > 1}<p>{place.sellerCount} sellers offer pickup here</p>{/if}
{#if place.photos.length > 0}
	<div class="mt-2">
		<ExploreResultsPhotos photos={place.photos} />
	</div>
{/if}

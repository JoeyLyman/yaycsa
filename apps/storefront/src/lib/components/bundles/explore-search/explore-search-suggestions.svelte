<!--
	Explore's search suggestions (design/explore.md, "Search"), in sections: Businesses,
	Markets & pickup spots, Products, then Places from the address lookup, with the one-line
	credit Geoapify's free plan requires under them.

	Looks like Apple Maps (Joe, 2026-11-27/28): each business, market and pickup spot is its own
	full card, the same as in the list and the sheets; Products and Places are one shared card
	each, a row per suggestion with an icon in front and two lines (its name, then what it is
	and where: "City · Oregon"). Places shows its title and a spinner while the address lookup
	works.

	The search box stays focused while you pick (a press on a suggestion doesn't take the
	focus), so the box is a combobox: give it `aria-controls={listId}` and
	`aria-activedescendant` = `${listId}-${search.active}`. The highlighted suggestion (the one
	Enter picks) grows a little, like a card the mouse is over, or gets a tint in a shared card.
-->
<script lang="ts">
	import BasketIcon from 'phosphor-svelte/lib/BasketIcon';
	import BuildingsIcon from 'phosphor-svelte/lib/BuildingsIcon';
	import MapPinIcon from 'phosphor-svelte/lib/MapPinIcon';
	import MapTrifoldIcon from 'phosphor-svelte/lib/MapTrifoldIcon';
	import RoadHorizonIcon from 'phosphor-svelte/lib/RoadHorizonIcon';
	import type { Component } from 'svelte';
	import type { ExploreSuggestion } from '#lib/api/shop/explore-types.ts';
	import { Spinner } from '#lib/components/bits/spinner/index.ts';
	import {
		ExploreResultsCardBody,
		exploreCardClass
	} from '#lib/components/bundles/explore-results/index.ts';
	import { ExploreSheetsPlaceCardBody } from '#lib/components/bundles/explore-sheets/index.ts';
	import type { ExploreSearchState } from './explore-search-state.svelte.ts';

	let {
		search,
		listId,
		onpick
	}: {
		/** The suggestions and which one is highlighted. */
		search: ExploreSearchState;
		/** The list's id; each suggestion's id is `${listId}-${index}`. */
		listId: string;
		/** A suggestion was clicked or tapped. */
		onpick: (suggestion: ExploreSuggestion) => void;
	} = $props();

	/**
	 * The sections in order, each with where its first item sits in `search.items`, whether
	 * its items are full cards, and whether it's still loading (only Places can be).
	 */
	const sections = $derived.by(() => {
		const list = [
			{ title: 'Businesses', items: search.sections.businesses, cards: true, loading: false },
			{
				title: 'Markets & pickup spots',
				items: search.sections.locations,
				cards: true,
				loading: false
			},
			{ title: 'Products', items: search.sections.products, cards: false, loading: false },
			{ title: 'Places', items: search.places, cards: false, loading: search.placesLoading }
		];
		let start = 0;
		return list.map((section) => {
			const withStart = { ...section, start };
			start += section.items.length;
			return withStart;
		});
	});

	/** True once there's nothing to suggest and nothing still coming. */
	const nothingFound = $derived(
		search.items.length === 0 && !search.placesLoading && search.shownFor !== ''
	);

	/** Icons for the sorts of place the address lookup finds (Geoapify's result_type). */
	const placeIcons: Record<string, Component> = {
		city: BuildingsIcon,
		suburb: BuildingsIcon,
		district: BuildingsIcon,
		county: MapTrifoldIcon,
		state: MapTrifoldIcon,
		country: MapTrifoldIcon,
		postcode: MapTrifoldIcon,
		street: RoadHorizonIcon
	};

	/** The icon in front of a row (products and places): what sort of thing it is. */
	function iconFor(suggestion: ExploreSuggestion): Component {
		if (suggestion.kind === 'product') return BasketIcon;
		if (suggestion.kind === 'place') return placeIcons[suggestion.placeKind] ?? MapPinIcon;
		return MapPinIcon;
	}

	/** Pointing at a suggestion with a mouse highlights it, so Enter would pick it too. */
	function pointedAt(event: PointerEvent, position: number) {
		if (event.pointerType === 'mouse') search.active = position;
	}
</script>

<div id={listId} role="listbox" aria-label="Search suggestions" class="flex flex-col gap-4">
	{#each sections as section, sectionIndex (section.title)}
		{#if section.items.length > 0 || section.loading}
			<div role="group" aria-labelledby="{listId}-section-{sectionIndex}" class="flex flex-col">
				<p
					id="{listId}-section-{sectionIndex}"
					class="flex items-center gap-2 px-1 pb-1.5 text-xs font-semibold text-muted-foreground"
				>
					{section.title}
					<!-- Older places stay while new ones load: the spinner sits by the title. -->
					{#if section.loading && section.items.length > 0}<Spinner class="size-3.5" />{/if}
				</p>

				{#if section.cards}
					<!-- 16px apart, like the list's cards (Joe, 2026-12-01). -->
					<div class="flex flex-col gap-4">
						{#each section.items as suggestion, index (index)}
							{@const position = section.start + index}
							<!-- The box keeps the focus and handles the keys (aria-activedescendant). -->
							<!-- svelte-ignore a11y_click_events_have_key_events -->
							<div
								id="{listId}-{position}"
								role="option"
								tabindex="-1"
								aria-selected={position === search.active}
								data-slot="explore-search-suggestion"
								data-kind={suggestion.kind}
								data-highlighted={position === search.active || undefined}
								onpointerdown={(event) => event.preventDefault()}
								onpointerenter={(event) => pointedAt(event, position)}
								onclick={() => onpick(suggestion)}
								class={exploreCardClass}
							>
								{#if suggestion.kind === 'business'}
									<ExploreResultsCardBody business={suggestion.card} />
								{:else if suggestion.kind === 'location'}
									<ExploreSheetsPlaceCardBody place={suggestion.card} />
								{/if}
							</div>
						{/each}
					</div>
				{:else if section.items.length > 0}
					<div
						class="flex flex-col divide-y divide-sidebar-foreground/10 overflow-hidden rounded-2xl bg-sidebar-tint"
					>
						{#each section.items as suggestion, index (index)}
							{@const position = section.start + index}
							{@const Icon = iconFor(suggestion)}
							<button
								type="button"
								id="{listId}-{position}"
								role="option"
								aria-selected={position === search.active}
								data-slot="explore-search-suggestion"
								data-kind={suggestion.kind}
								tabindex="-1"
								onpointerdown={(event) => event.preventDefault()}
								onpointerenter={(event) => pointedAt(event, position)}
								onclick={() => onpick(suggestion)}
								class="flex items-center gap-3 px-3 py-2.5 text-start aria-selected:bg-sidebar-foreground/8"
							>
								<span
									aria-hidden="true"
									class="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-foreground/10 text-sidebar-foreground"
								>
									<Icon class="size-4" />
								</span>
								<span class="flex min-w-0 flex-1 flex-col">
									<!-- Names keep their capitals; products go lowercase like the app. -->
									<span
										class={[
											'truncate text-sidebar-foreground',
											suggestion.kind !== 'product' && 'normal-case'
										]}
									>
										{suggestion.label}
									</span>
									{#if suggestion.detail || suggestion.town}
										<!-- What it is, then where (a name, as written); the town is cut short if too long. -->
										<span class="flex min-w-0 gap-x-1 text-sm text-muted-foreground">
											{#if suggestion.detail}<span class="shrink-0">{suggestion.detail}</span>{/if}
											{#if suggestion.detail && suggestion.town}<span aria-hidden="true">
													·
												</span>{/if}
											{#if suggestion.town}<span class="truncate normal-case">
													{suggestion.town}
												</span>{/if}
										</span>
									{/if}
								</span>
							</button>
						{/each}
					</div>
				{/if}

				{#if section.loading && section.items.length === 0}
					<div class="flex justify-center py-3 text-muted-foreground">
						<Spinner class="size-5" />
					</div>
				{/if}
			</div>
		{/if}
	{/each}
	{#if search.places.length > 0}
		<!-- Required by the address lookup's free plan; the wording stays as written. -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<p class="-mt-2 px-1 text-xs text-muted-foreground normal-case">
			Powered by <a
				href="https://www.geoapify.com/"
				target="_blank"
				rel="noopener"
				class="underline underline-offset-2"
			>
				Geoapify
			</a>
			· ©
			<a
				href="https://www.openstreetmap.org/copyright"
				target="_blank"
				rel="noopener"
				class="underline underline-offset-2"
			>
				OpenStreetMap
			</a> contributors
		</p>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{/if}
	{#if nothingFound}
		<p class="px-1 text-muted-foreground">
			No suggestions for “<span class="normal-case">{search.shownFor}</span>”. Press Enter to search
			the list.
		</p>
	{/if}
</div>

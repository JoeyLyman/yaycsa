<!--
	ExploreFilters: which kinds of business Explore shows (Farms, Stores, Restaurants,
	Distributors), as checkboxes. All are on to start. More filters come later.

	Two places, one choice (Joe, 2026-11-22):
	- placement "sidebar" (the default): the Explore tab's `panelMenu`. SidebarNav shows it
	  under Explore while the panel is open (wide screens), so its rows are
	  Sidebar.MenuSubItems.
	- placement "search": on the phone's search screen, right under the search bar.

	The choice lives in the address (?show=…), so it can be shared and reloaded, both places
	always agree, and the map and list can read it from there.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Checkbox } from '#lib/components/bits-shadcn/checkbox/index.ts';
	import * as Sidebar from '#lib/components/bits-shadcn/sidebar/index.ts';
	import {
		exploreKinds,
		queryWithShownKinds,
		shownKinds,
		type ExploreKind
	} from './explore-filters-kinds.ts';

	let {
		placement = 'sidebar'
	}: {
		/**
		 * Where the filters are drawn: under Explore in the wide sidebar (as sidebar sub-items),
		 * or on the phone's search screen (a plain row of checkboxes).
		 */
		placement?: 'sidebar' | 'search';
	} = $props();

	/** The kinds Explore shows right now, read from the address. */
	const shown = $derived(shownKinds(page.url));

	/**
	 * Show or hide one kind. Changes the address in place: no new step in the history (so
	 * Back doesn't step through every tick), the page keeps its scroll and focus, and the
	 * page state is kept, so the phone's search screen (and any open sheets) stay open.
	 * It stays on the page showing now: the list ("/") or a business's page ("/@slug").
	 */
	function setShown(kind: ExploreKind, show: boolean) {
		const next = show ? [...shown, kind] : shown.filter((other) => other !== kind);
		const query = queryWithShownKinds(page.url, next);
		// The page showing now (already resolved, base path included), with the new filters.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(`${page.url.pathname}${query ? `?${query}` : ''}`, {
			replace: true,
			reset: false,
			state: page.state
		});
	}
</script>

<!-- One kind's checkbox, ticked while that kind is shown. -->
{#snippet box(kind: ExploreKind)}
	<Checkbox bind:checked={() => shown.includes(kind), (show) => setShown(kind, show)} />
{/snippet}

{#if placement === 'sidebar'}
	{#each exploreKinds as kind (kind.value)}
		<Sidebar.MenuSubItem>
			<Sidebar.MenuSubButton>
				{#snippet child({ props })}
					<!--
						A label, so clicking the name ticks the box too. data-active comes after the
						spread: the stock sub-button sets data-active="false", and its styles match the
						attribute being there at all (same fix as SidebarNav's links).
					-->
					<label {...props} data-active={undefined}>
						{@render box(kind.value)}
						<span>{kind.label}</span>
					</label>
				{/snippet}
			</Sidebar.MenuSubButton>
		</Sidebar.MenuSubItem>
	{/each}
{:else}
	<!-- A row that wraps on a narrow phone; each label ticks its box. -->
	<fieldset data-slot="explore-filters" class="flex flex-wrap gap-x-5 gap-y-3">
		<legend class="sr-only">Show</legend>
		{#each exploreKinds as kind (kind.value)}
			<label class="flex items-center gap-2">
				{@render box(kind.value)}
				<span>{kind.label}</span>
			</label>
		{/each}
	</fieldset>
{/if}

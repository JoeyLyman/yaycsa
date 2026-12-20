<!--
	ExploreFilters: which kinds of business Explore shows (Farms, Stores, Restaurants,
	Distributors), as checkboxes, after an "All" box (CheckboxAll, Joe 2026-12-20) that unticks
	them all when all are ticked and otherwise ticks them all. All are on to start. More
	filters come later.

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
	import { CheckboxAll } from '#lib/components/blocks/checkbox-all/index.ts';
	import {
		exploreKinds,
		kindBoxClass,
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
		showOnly(show ? [...shown, kind] : shown.filter((other) => other !== kind));
	}

	/** The "All" box: show every kind (true) or none (false). */
	function setAll(show: boolean) {
		showOnly(show ? exploreKinds.map((kind) => kind.value) : []);
	}

	/** Show just these kinds, changing the address in place (see setShown). */
	function showOnly(next: ExploreKind[]) {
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

<!--
	One kind's checkbox, ticked while that kind is shown, in its kind's color like its pins
	(Joe, 2026-12-20). The "All" box keeps the theme's amber.
-->
{#snippet box(kind: (typeof exploreKinds)[number])}
	<Checkbox
		class={kindBoxClass[kind.businessKind]}
		bind:checked={() => shown.includes(kind.value), (show) => setShown(kind.value, show)}
	/>
{/snippet}

<!-- The "All" box: ticked when every kind shows, a dash when some do. -->
{#snippet allBox()}
	<CheckboxAll ticked={shown.length} of={exploreKinds.length} onchange={setAll} />
{/snippet}

{#if placement === 'sidebar'}
	<Sidebar.MenuSubItem>
		<Sidebar.MenuSubButton>
			{#snippet child({ props })}
				<!-- Like the kinds' rows below (see there for data-active). -->
				<label {...props} data-active={undefined}>
					{@render allBox()}
					<span>All</span>
				</label>
			{/snippet}
		</Sidebar.MenuSubButton>
	</Sidebar.MenuSubItem>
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
						{@render box(kind)}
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
		<label class="flex items-center gap-2">
			{@render allBox()}
			<span>All</span>
		</label>
		{#each exploreKinds as kind (kind.value)}
			<label class="flex items-center gap-2">
				{@render box(kind)}
				<span>{kind.label}</span>
			</label>
		{/each}
	</fieldset>
{/if}

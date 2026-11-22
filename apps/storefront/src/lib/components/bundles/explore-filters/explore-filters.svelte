<!--
	ExploreFilters: which kinds of business Explore shows (Farms, Stores, Restaurants,
	Distributors), as checkboxes. All are on to start. More filters come later.

	It's the Explore tab's `panelMenu`: SidebarNav shows it under Explore while the panel is
	open, so its rows are Sidebar.MenuSubItems. The choice lives in the address (?show=…),
	so it can be shared and reloaded, and the map and list can read it from there.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Checkbox } from '#lib/components/bits-shadcn/checkbox/index.ts';
	import * as Sidebar from '#lib/components/bits-shadcn/sidebar/index.ts';
	import {
		exploreKinds,
		queryWithShownKinds,
		shownKinds,
		type ExploreKind
	} from './explore-filters-kinds.ts';

	/** The kinds Explore shows right now, read from the address. */
	const shown = $derived(shownKinds(page.url));

	/**
	 * Show or hide one kind. Changes the address in place: no new step in the history (so
	 * Back doesn't step through every tick), and the page keeps its scroll and focus.
	 */
	function setShown(kind: ExploreKind, show: boolean) {
		const next = show ? [...shown, kind] : shown.filter((other) => other !== kind);
		const query = queryWithShownKinds(page.url, next);
		goto(query ? resolve(`?${query}`) : resolve(''), { replace: true, reset: false });
	}
</script>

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
					<Checkbox
						bind:checked={() => shown.includes(kind.value), (show) => setShown(kind.value, show)}
					/>
					<span>{kind.label}</span>
				</label>
			{/snippet}
		</Sidebar.MenuSubButton>
	</Sidebar.MenuSubItem>
{/each}

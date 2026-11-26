<!--
	Explore's search suggestions (design/explore.md, "Search"), in sections: Businesses,
	Markets & pickup spots, Products, then Places from the address lookup, with the one-line
	credit Geoapify's free plan requires under them.

	The search box stays focused while you pick (a press on a suggestion doesn't take the
	focus), so the box is a combobox: give it `aria-controls={listId}` and
	`aria-activedescendant` = `${listId}-${search.active}`.
-->
<script lang="ts">
	import type { ExploreSuggestion } from '#lib/api/shop/explore-types.ts';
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

	/** The sections in order, each with where its first item sits in `search.items`. */
	const sections = $derived.by(() => {
		const list = [
			{ title: 'Businesses', items: search.sections.businesses },
			{ title: 'Markets & pickup spots', items: search.sections.locations },
			{ title: 'Products', items: search.sections.products },
			{ title: 'Places', items: search.places }
		];
		let start = 0;
		return list.map((section) => {
			const withStart = { ...section, start };
			start += section.items.length;
			return withStart;
		});
	});
</script>

<div id={listId} role="listbox" aria-label="Search suggestions" class="flex flex-col gap-3">
	{#each sections as section, sectionIndex (section.title)}
		{#if section.items.length > 0}
			<div role="group" aria-labelledby="{listId}-section-{sectionIndex}" class="flex flex-col">
				<p
					id="{listId}-section-{sectionIndex}"
					class="px-2 pb-1 text-xs font-semibold text-muted-foreground"
				>
					{section.title}
				</p>
				{#each section.items as suggestion, index (index)}
					{@const position = section.start + index}
					<button
						type="button"
						id="{listId}-{position}"
						role="option"
						aria-selected={position === search.active}
						data-slot="explore-search-suggestion"
						data-kind={suggestion.kind}
						tabindex="-1"
						onpointerdown={(event) => event.preventDefault()}
						onpointerenter={(event) => {
							if (event.pointerType === 'mouse') search.active = position;
						}}
						onclick={() => onpick(suggestion)}
						class="flex flex-col rounded-lg px-2 py-1.5 text-start aria-selected:bg-foreground/5"
					>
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
							<!-- A row with an even gap around the "·"; the town is cut short if too long. -->
							<span class="flex min-w-0 gap-x-1 text-muted-foreground">
								{#if suggestion.detail}<span class="shrink-0">{suggestion.detail}</span>{/if}
								{#if suggestion.detail && suggestion.town}<span aria-hidden="true">·</span>{/if}
								{#if suggestion.town}<span class="truncate normal-case">
										{suggestion.town}
									</span>{/if}
							</span>
						{/if}
					</button>
				{/each}
			</div>
		{/if}
	{/each}
	{#if search.places.length > 0}
		<!-- Required by the address lookup's free plan; the wording stays as written. -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<p class="px-2 text-xs text-muted-foreground normal-case">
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
	{#if search.items.length === 0 && search.shownFor}
		<p class="px-2 text-muted-foreground">
			No suggestions for “<span class="normal-case">{search.shownFor}</span>”. Press Enter to search
			the list.
		</p>
	{/if}
</div>

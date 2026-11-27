<!--
	SearchFieldTrigger: a bar that looks like a SearchField, for screens where tapping the
	search bar opens a separate search screen instead of typing in place (e.g. the phone's
	Explore map). Shows the current search, or the placeholder when there's none.

	- Tapping the bar calls `onopen`.
	- While there's a search, a ✕ at the right end calls `onclear`.
	- A plain magnifying-glass icon (not a button) sits on the left, in the spot the search
	  screen's ‹ back button takes. The text starts where the search screen's text does, so
	  it doesn't move when the screen fades in over the bar.

	Looks: 'solid' (default) is opaque, like SearchField's outline look; 'tinted' lets what's
	behind show through, blurred, and matches SearchField's tinted look on a sidebar: the
	sidebar's see-through background with the darker tint on top (Joe, 2026-11-27: the bar
	floating over Explore's map, as dark as the wide search box).
-->
<script lang="ts">
	import MagnifyingGlassIcon from 'phosphor-svelte/lib/MagnifyingGlassIcon';
	import XIcon from 'phosphor-svelte/lib/XIcon';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';

	let {
		value = '',
		placeholder = 'Search',
		label = 'Search',
		look = 'solid',
		onopen,
		onclear
	}: {
		/** 'solid': opaque. 'tinted': a sidebar's see-through background, darker, blurred. */
		look?: 'solid' | 'tinted';
		/** The current search, shown in the bar. '' for none. */
		value?: string;
		/** Shown when there's no search. */
		placeholder?: string;
		/** Accessible name of the bar. */
		label?: string;
		/** Opens the search screen. */
		onopen: () => void;
		/** Drops the current search (the ✕). */
		onclear: () => void;
	} = $props();
</script>

<!--
	The whole bar is one button that opens the search screen. The ✕ can't sit inside it (a
	button can't hold another button), so it's laid over the bar's right end, 5px in like
	SearchField's buttons; the bar keeps that end clear (pe-10) while there's a search.
-->
<div class="relative h-10 w-full">
	<!--
		Same height, shape and border as SearchField's outline look, but always opaque (it
		floats over the page).
		Left side, mirroring SearchField's back button: 1px border + 4px (ps-1), then the icon
		centered in a 32px slot, then 6px (ps-1.5): the text starts 43px in, like the screen's.
		The search text keeps its case (normal-case), like text typed in a box; the
		placeholder goes lowercase like the rest.
	-->
	<button
		type="button"
		aria-label={value ? `${label}: ${value}` : label}
		aria-haspopup="dialog"
		class={[
			'flex size-full items-center rounded-full border ps-1 text-start text-base shadow-md outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm',
			look === 'solid'
				? 'border-input bg-background'
				: 'border-sidebar-border bg-sidebar-tinted text-sidebar-foreground backdrop-blur-xl',
			value ? 'pe-10' : 'pe-4'
		]}
		onclick={onopen}
	>
		<span
			aria-hidden="true"
			data-slot="search-field-trigger-icon"
			class="flex size-8 shrink-0 items-center justify-center text-muted-foreground"
		>
			<MagnifyingGlassIcon class="size-4" />
		</span>
		<span
			class={['min-w-0 flex-1 truncate ps-1.5', value ? 'normal-case' : 'text-muted-foreground']}
		>
			{value || placeholder}
		</span>
	</button>
	{#if value}
		<Button
			variant="ghost"
			size="icon"
			class="absolute end-[5px] top-1 rounded-full text-muted-foreground"
			aria-label="Clear search"
			onclick={onclear}
		>
			<XIcon />
		</Button>
	{/if}
</div>

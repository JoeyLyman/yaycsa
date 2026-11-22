<!--
	SearchFieldTrigger: a bar that looks like a SearchField, for screens where tapping the
	search bar opens a separate search screen instead of typing in place (e.g. the phone's
	Explore map). Shows the current search, or the placeholder when there's none.

	- Tapping the bar calls `onopen`.
	- While there's a search, a ✕ at the right end calls `onclear`.
	- No magnifying glass: that only appears on the search screen, where it submits.
	- The text starts where the search screen's text does (after its ‹ back button), so it
	  doesn't move when the screen fades in over the bar.
-->
<script lang="ts">
	import XIcon from 'phosphor-svelte/lib/XIcon';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';

	let {
		value = '',
		placeholder = 'Search',
		label = 'Search',
		onopen,
		onclear
	}: {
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
		ps-[2.625rem]: 1px border + 42px = 43px to the text, where SearchField's text starts
		after its back button (5px to the button + 32px button + 6px).
		The search text keeps its case (normal-case), like text typed in a box; the
		placeholder goes lowercase like the rest.
	-->
	<button
		type="button"
		aria-label={value ? `${label}: ${value}` : label}
		aria-haspopup="dialog"
		class={[
			'flex size-full items-center rounded-full border border-input bg-background ps-[2.625rem] text-start text-base shadow-md outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm',
			value ? 'pe-10' : 'pe-4'
		]}
		onclick={onopen}
	>
		<span class={['min-w-0 flex-1 truncate', value ? 'normal-case' : 'text-muted-foreground']}>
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

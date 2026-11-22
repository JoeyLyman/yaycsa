<!--
	SearchFieldTrigger: a button that looks like a SearchField, for screens where tapping
	the search bar opens a separate search screen instead of typing in place (e.g. the
	phone's Explore top bar). Shows the current search, or the placeholder when there's none.
-->
<script lang="ts">
	import MagnifyingGlassIcon from 'phosphor-svelte/lib/MagnifyingGlassIcon';

	let {
		value = '',
		placeholder = 'Search',
		label = 'Search',
		onclick
	}: {
		/** The current search, shown in the bar. '' for none. */
		value?: string;
		/** Shown when there's no search. */
		placeholder?: string;
		/** Accessible name of the button. */
		label?: string;
		/** Opens the search screen. */
		onclick: () => void;
	} = $props();
</script>

<!--
	Same height, shape and colors as SearchField's box. The search text keeps its case
	(normal-case), like text typed in a box; the placeholder goes lowercase like the rest.
-->
<button
	type="button"
	aria-label={value ? `${label}: ${value}` : label}
	aria-haspopup="dialog"
	class="flex h-10 w-full items-center rounded-full border border-input bg-background ps-4 pe-1 text-start text-base shadow-md outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
	{onclick}
>
	<span class={['min-w-0 flex-1 truncate', value ? 'normal-case' : 'text-muted-foreground']}>
		{value || placeholder}
	</span>
	<span aria-hidden="true" class="flex size-8 items-center justify-center">
		<MagnifyingGlassIcon class="size-4" />
	</span>
</button>

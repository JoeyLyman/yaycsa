<!--
	SearchField: a rounded search box with a magnifying-glass button on the right that
	submits it (Enter does too). Starts with `value` (the current search) and calls
	`onsearch` with the trimmed text on submit; what to do with it is up to the caller.
-->
<script lang="ts">
	import MagnifyingGlassIcon from 'phosphor-svelte/lib/MagnifyingGlassIcon';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import { Input } from '#lib/components/bits-shadcn/input/index.ts';
	import { cn } from '#lib/components/utils.ts';

	let {
		value = '',
		placeholder = 'Search',
		label = 'Search',
		class: className,
		onsearch
	}: {
		/** The current search, shown in the box (e.g. from the address). '' for none. */
		value?: string;
		/** Hint shown in the empty box. */
		placeholder?: string;
		/** Accessible name of the box. */
		label?: string;
		/** Extra classes for the form, e.g. its width. */
		class?: string;
		/** Called with the trimmed text when the search is submitted ('' to clear it). */
		onsearch: (text: string) => void;
	} = $props();

	/**
	 * What's typed in the box. Starts as `value` and resets to it whenever `value` changes
	 * (e.g. once a search goes through); typing changes it in between.
	 */
	let draft = $derived(value);
</script>

<form
	role="search"
	class={cn('relative w-full', className)}
	onsubmit={(event) => {
		event.preventDefault();
		onsearch(draft.trim());
	}}
>
	<!--
		enterkeyhint: phone keyboards label their Enter key "search".
		pe-10 keeps the text clear of the button inside the box.
	-->
	<Input
		type="search"
		name="q"
		bind:value={draft}
		{placeholder}
		aria-label={label}
		autocomplete="off"
		enterkeyhint="search"
		class="h-9 rounded-full bg-background ps-4 pe-10"
	/>
	<Button
		type="submit"
		variant="ghost"
		size="icon"
		aria-label="Submit search"
		class="absolute end-0.5 top-1/2 -translate-y-1/2 rounded-full"
	>
		<MagnifyingGlassIcon />
	</Button>
</form>

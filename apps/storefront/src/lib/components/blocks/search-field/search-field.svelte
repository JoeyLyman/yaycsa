<!--
	SearchField: a rounded search box (shadcn InputGroup) with, inside it:
	- a ‹ back button on the left, if `onback` is given (e.g. the phone search screen);
	- a ✕ that empties the box, shown while there's text;
	- an amber magnifying-glass button on the right that submits (Enter does too).
	Starts with `value` (the current search) and calls `onsearch` with the trimmed text on
	submit; what to do with it is up to the caller. `oninput` reports the text as it's typed
	(e.g. for suggestions), and `inputProps` adds attributes to the text box (e.g. a combobox's
	ARIA and arrow-key handling).

	Looks:
	- outline (default): white box with a border and a focus ring;
	- filled: a plain gray box with no border or focus ring (like Reddit's search screen);
	- tinted: a see-through box darker than the sidebar it sits on, with no border, like
	  Explore's cards (Apple Maps style, Joe 2026-11-27), with the focus ring.
-->
<script lang="ts">
	import CaretLeftIcon from 'phosphor-svelte/lib/CaretLeftIcon';
	import MagnifyingGlassIcon from 'phosphor-svelte/lib/MagnifyingGlassIcon';
	import XIcon from 'phosphor-svelte/lib/XIcon';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import * as InputGroup from '#lib/components/bits-shadcn/input-group/index.ts';
	import { cn } from '#lib/components/utils.ts';

	let {
		value = '',
		placeholder = 'Search',
		label = 'Search',
		look = 'outline',
		class: className,
		inputProps,
		input = $bindable(null),
		onback,
		onsearch,
		onclear,
		oninput
	}: {
		/** The current search, shown in the box (e.g. from the address). '' for none. */
		value?: string;
		/** Hint shown in the empty box. */
		placeholder?: string;
		/** Accessible name of the box. */
		label?: string;
		/**
		 * 'outline': white box with border and focus ring. 'filled': plain gray box. 'tinted':
		 * see-through darker box, for a see-through panel.
		 */
		look?: 'outline' | 'filled' | 'tinted';
		/** Extra classes for the form, e.g. its width. */
		class?: string;
		/**
		 * Extra attributes for the text box: e.g. role="combobox" with its aria-* attributes,
		 * and onkeydown / onfocus / onblur handlers.
		 */
		inputProps?: Omit<HTMLInputAttributes, 'type' | 'files' | 'value'>;
		/** The text box element (bindable), e.g. to take the focus away after picking a suggestion. */
		input?: HTMLInputElement | null;
		/** Called with the text (untrimmed) each time it changes as you type or clear. */
		oninput?: (text: string) => void;
		/** If given, a ‹ back button inside the box on the left calls it (e.g. closes a search screen). */
		onback?: () => void;
		/** Called with the trimmed text when the search is submitted ('' to clear it). */
		onsearch: (text: string) => void;
		/**
		 * Called after ✕ empties the box. Leave it out to only empty the box (e.g. to type a
		 * new search); pass it to also drop the search in effect (e.g. `() => onsearch('')`).
		 */
		onclear?: () => void;
	} = $props();

	/**
	 * What's typed in the box. Starts as `value` and resets to it whenever `value` changes
	 * (e.g. once a search goes through); typing changes it in between.
	 */
	let draft = $derived(value);

	function clear() {
		draft = '';
		input?.focus();
		oninput?.('');
		onclear?.();
	}
</script>

<form
	role="search"
	class={cn('w-full', className)}
	onsubmit={(event) => {
		event.preventDefault();
		onsearch(draft.trim());
	}}
>
	<InputGroup.Root
		class={cn(
			'h-10 rounded-full',
			look === 'outline' && 'bg-background dark:bg-input/30',
			look === 'filled' &&
				'border-transparent bg-muted has-[[data-slot=input-group-control]:focus-visible]:border-transparent has-[[data-slot=input-group-control]:focus-visible]:ring-0 dark:bg-muted',
			look === 'tinted' && 'border-transparent bg-sidebar-tint dark:bg-sidebar-tint'
		)}
	>
		{#if onback}
			<!--
				4px inside the box's left edge, like the magnifying glass on the right. (pl/ml, the
				same properties the stock addon sets, so these replace its pl-2 and -0.3rem margin.)
				The text then starts 6px after the button: 43px from the box's outer edge, which
				SearchFieldTrigger copies so the text doesn't move when the search screen opens.
			-->
			<InputGroup.Addon align="inline-start" class="pl-1 has-[>button]:ml-0">
				<InputGroup.Button
					size="icon-sm"
					class="rounded-full text-foreground"
					aria-label="Back"
					onclick={onback}
				>
					<CaretLeftIcon />
				</InputGroup.Button>
			</InputGroup.Addon>
		{/if}
		<!--
			enterkeyhint: phone keyboards label their Enter key "search".
			pl-4: text starts 16px in, clear of the rounded end (when there's no back button).
			The browser's own ✕ for search boxes is hidden; ours below works everywhere.
		-->
		<InputGroup.Input
			{...inputProps}
			bind:ref={input}
			type="search"
			name="q"
			bind:value={draft}
			oninput={(event) => oninput?.(event.currentTarget.value)}
			{placeholder}
			aria-label={label}
			autocomplete="off"
			enterkeyhint="search"
			class={cn('[&::-webkit-search-cancel-button]:appearance-none', !onback && 'pl-4')}
		/>
		<!--
			4px inside the box's right edge: about the same as above and below the 32px buttons.
			(pr/mr replace the stock addon's pr-2 and -0.3rem margin.)
		-->
		<InputGroup.Addon align="inline-end" class="gap-1 pr-1 has-[>button]:mr-0">
			{#if draft}
				<InputGroup.Button
					size="icon-sm"
					class="rounded-full"
					aria-label="Clear search"
					onclick={clear}
				>
					<XIcon />
				</InputGroup.Button>
			{/if}
			<InputGroup.Button
				type="submit"
				variant="default"
				size="icon-sm"
				class="rounded-full"
				aria-label="Submit search"
			>
				<MagnifyingGlassIcon />
			</InputGroup.Button>
		</InputGroup.Addon>
	</InputGroup.Root>
</form>

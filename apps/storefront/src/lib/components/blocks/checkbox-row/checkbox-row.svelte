<!--
	CheckboxRow: a row of checkboxes with their labels (shadcn's Checkbox), each maybe with a
	count after its word ("order pickup 11"). One line: when it's wider than its place it
	scrolls sideways (Joe, 2026-12-16), and only sideways (2026-12-19: its content ran 3px
	taller than the row, so it scrolled up and down a little too). Clicking a label ticks its box. `checked` holds the
	ticked values; bind it to read and set them. Values in `checked` that have no box here, or
	whose box is disabled, stay as they are.

	A disabled box (e.g. one that counts 0, Joe 2026-12-18) still shows, dimmed and unticked,
	so the row keeps the same boxes whatever there is to show.

	The row starts with an "all" box (CheckboxAll, Joe 2026-12-20): ticked when every box that
	can be ticked is, a dash when some are; clicking it unticks them all or ticks them all.

	E.g. a business page's tabs (Joe, 2026-12-01/16): "order pickup", "order delivery" and
	"on-site menu" over its offers (each box in its offers' color, via the option's `class`),
	"farms", "restaurants", "stores", "distributors", "people" over its sales and purchases.
-->
<script lang="ts" generics="Value extends string">
	import { Checkbox } from '#lib/components/bits-shadcn/checkbox/index.ts';
	import { CheckboxAll } from '#lib/components/blocks/checkbox-all/index.ts';
	import { cn } from '#lib/components/utils.ts';

	let {
		options,
		checked = $bindable([]),
		legend,
		class: className
	}: {
		/**
		 * The boxes, in order: each one's value, its label, maybe a count shown after the label,
		 * optional classes for its checkbox (e.g. a color for its edge and its fill when
		 * ticked), and whether it's disabled (shown dimmed and unticked, and can't be ticked).
		 */
		options: readonly {
			value: Value;
			label: string;
			count?: number;
			class?: string;
			disabled?: boolean;
		}[];
		/** The ticked boxes' values. */
		checked?: Value[];
		/** What the boxes choose, for screen readers (e.g. "Show offers"). */
		legend: string;
		/** Extra classes for the scrolling row (e.g. to reach a padded parent's edges). */
		class?: string;
	} = $props();

	/**
	 * Tick or untick one box: the boxes here in their order, then any ticked values without a
	 * box here, kept as they were.
	 */
	function setChecked(value: Value, on: boolean) {
		const values = options.map((option) => option.value);
		checked = [
			...values.filter((other) => (other === value ? on : checked.includes(other))),
			...checked.filter((other) => !values.includes(other))
		];
	}

	/** The boxes that can be ticked (not disabled): the ones the "all" box ticks and counts. */
	const enabled = $derived(options.filter((option) => !option.disabled));

	/** How many of the boxes that can be ticked are ticked now, for the "all" box. */
	const tickedCount = $derived(enabled.filter((option) => checked.includes(option.value)).length);

	/**
	 * The "all" box was clicked: tick every box that can be ticked (true) or untick them all
	 * (false). Disabled boxes and values without a box here stay as they are.
	 */
	function setAll(on: boolean) {
		const values = options.map((option) => option.value);
		checked = [
			...options
				.filter((option) => (option.disabled ? checked.includes(option.value) : on))
				.map((option) => option.value),
			...checked.filter((other) => !values.includes(other))
		];
	}
</script>

<fieldset data-slot="checkbox-row" class="min-w-0">
	<legend class="sr-only">{legend}</legend>
	<div
		class={cn(
			'flex [scrollbar-width:none] gap-x-4 overflow-x-auto overflow-y-hidden overscroll-x-contain py-0.5',
			className
		)}
	>
		<label class="flex shrink-0 items-center gap-2 whitespace-nowrap">
			<CheckboxAll ticked={tickedCount} of={enabled.length} onchange={setAll} />
			<span class="peer-disabled:opacity-50">All</span>
		</label>
		{#each options as option (option.value)}
			<label
				class={[
					'flex shrink-0 items-center gap-2 whitespace-nowrap',
					option.disabled && 'cursor-not-allowed'
				]}
			>
				<!-- Disabled, it shows unticked, whatever `checked` holds for it. -->
				<Checkbox
					class={option.class}
					disabled={option.disabled}
					bind:checked={
						() => !option.disabled && checked.includes(option.value),
						(on) => setChecked(option.value, on)
					}
				/>
				<!--
					The count sits two spaces after its word (ms-1 adds one, Joe 2026-12-16). Dimmed
					with its box when it's disabled (the box is the `peer`).
				-->
				<span class="peer-disabled:opacity-50">
					{option.label}
					{#if option.count !== undefined}
						<span class="ms-1 text-muted-foreground">{option.count}</span>
					{/if}
				</span>
			</label>
		{/each}
	</div>
</fieldset>

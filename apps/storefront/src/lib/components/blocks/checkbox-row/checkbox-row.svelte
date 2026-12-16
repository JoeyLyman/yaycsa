<!--
	CheckboxRow: a row of checkboxes with their labels (shadcn's Checkbox), which wraps on a
	narrow screen. Clicking a label ticks its box. `checked` holds the ticked options' values,
	in the options' order; bind it to read and set them.

	E.g. a business page's tabs (Joe, 2026-12-01/16): "order pickup", "order delivery" and
	"on-site menu" over its offers (each box in its offers' color, via the option's `class`),
	"farms", "restaurants", "stores", "distributors" over its sales and purchases.
-->
<script lang="ts" generics="Value extends string">
	import { Checkbox } from '#lib/components/bits-shadcn/checkbox/index.ts';
	import { cn } from '#lib/components/utils.ts';

	let {
		options,
		checked = $bindable([]),
		legend,
		class: className
	}: {
		/**
		 * The boxes, in order: each one's value, its label, and optional classes for its
		 * checkbox (e.g. a color for its edge and its fill when ticked).
		 */
		options: readonly { value: Value; label: string; class?: string }[];
		/** The ticked boxes' values. */
		checked?: Value[];
		/** What the boxes choose, for screen readers (e.g. "Show offers"). */
		legend: string;
		/** Extra classes for the row. */
		class?: string;
	} = $props();

	/** Tick or untick one box, keeping the ticked values in the options' order. */
	function setChecked(value: Value, on: boolean) {
		checked = options
			.map((option) => option.value)
			.filter((other) => (other === value ? on : checked.includes(other)));
	}
</script>

<fieldset data-slot="checkbox-row" class={cn('flex flex-wrap gap-x-4 gap-y-2', className)}>
	<legend class="sr-only">{legend}</legend>
	{#each options as option (option.value)}
		<label class="flex items-center gap-2">
			<Checkbox
				class={option.class}
				bind:checked={() => checked.includes(option.value), (on) => setChecked(option.value, on)}
			/>
			<span>{option.label}</span>
		</label>
	{/each}
</fieldset>

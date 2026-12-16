<!--
	CheckboxRow: a row of checkboxes with their labels (shadcn's Checkbox), each maybe with a
	count after its word ("order pickup 11"). One line: when it's wider than its place it
	scrolls sideways (Joe, 2026-12-16). Clicking a label ticks its box. `checked` holds the
	ticked values; bind it to read and set them. Values in `checked` that have no box here
	(e.g. a box left out because it would count 0) stay as they are.

	E.g. a business page's tabs (Joe, 2026-12-01/16): "order pickup", "order delivery" and
	"on-site menu" over its offers (each box in its offers' color, via the option's `class`),
	"farms", "restaurants", "stores", "distributors", "people" over its sales and purchases.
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
		 * The boxes, in order: each one's value, its label, maybe a count shown after the label,
		 * and optional classes for its checkbox (e.g. a color for its edge and its fill when
		 * ticked).
		 */
		options: readonly { value: Value; label: string; count?: number; class?: string }[];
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
</script>

<fieldset data-slot="checkbox-row" class="min-w-0">
	<legend class="sr-only">{legend}</legend>
	<div
		class={cn(
			'flex [scrollbar-width:none] gap-x-4 overflow-x-auto overscroll-x-contain py-0.5',
			className
		)}
	>
		{#each options as option (option.value)}
			<label class="flex shrink-0 items-center gap-2 whitespace-nowrap">
				<Checkbox
					class={option.class}
					bind:checked={() => checked.includes(option.value), (on) => setChecked(option.value, on)}
				/>
				<!-- The count sits two spaces after its word (ms-1 adds one, Joe 2026-12-16). -->
				<span>
					{option.label}
					{#if option.count !== undefined}
						<span class="ms-1 text-muted-foreground">{option.count}</span>
					{/if}
				</span>
			</label>
		{/each}
	</div>
</fieldset>

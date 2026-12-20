<!--
	CheckboxAll: the "all" box before a group of checkboxes (Joe, 2026-12-20), so narrowing
	down to one takes two clicks: "all" to untick everything, then the one wanted. It shows
	the group's state:
	- ticked when every box is ticked;
	- a dash when only some are;
	- empty when none are.
	Clicking it unticks every box when all are ticked, and otherwise ticks them all (like
	Gmail's select-all). Disabled when the group has no box that can be ticked.

	It only shows the state and asks for changes: the caller counts its boxes (`ticked` of
	`of`, leaving out disabled ones) and sets them in `onchange`. Render it inside the label
	that holds its word, like the group's other boxes.
-->
<script lang="ts">
	import { Checkbox } from '#lib/components/bits-shadcn/checkbox/index.ts';

	let {
		ticked,
		of,
		onchange,
		class: className
	}: {
		/** How many of the group's boxes that can be ticked are ticked now. */
		ticked: number;
		/** How many of the group's boxes can be ticked (disabled ones left out). */
		of: number;
		/** Tick every box (true) or untick them all (false). */
		onchange: (on: boolean) => void;
		/** Extra classes for the checkbox. */
		class?: string;
	} = $props();

	/** True when the group has boxes and every one of them is ticked: this box shows ticked. */
	const allTicked = $derived(of > 0 && ticked >= of);

	/** True when some of the group's boxes are ticked but not all: this box shows a dash. */
	const someTicked = $derived(ticked > 0 && ticked < of);
</script>

<!--
	Clicked with a dash, bits-ui clears the dash and ticks it, so that asks to tick them all.
	The dash's setter does nothing: the dash always follows the group's boxes.
-->
<Checkbox
	data-checkbox-all=""
	class={className}
	disabled={of === 0}
	bind:checked={() => allTicked, (on) => onchange(on)}
	bind:indeterminate={() => someTicked, () => {}}
/>

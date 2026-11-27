<!--
	One row in a sheet's list (a pickup spot, a buyer, a seller): a name and a muted second
	line. With `onclick` it's a button (opens that place's or business's sheet); without, plain
	text. With a mouse, pointing at it calls `onhover` with its `pinKey` (its pin lights up),
	and `highlighted` lights the row up (its pin is pointed at).

	Both lines are names (a business and its town, a pickup and its place, a delivery as the
	seller named it), so they show as written: proper nouns keep their capitals (Joe,
	2026-11-26), unlike the app's lowercase text. An optional third line, `note`, says when a
	pickup is open ("Saturdays 9am – 3pm · Jun 13 – Nov 21"; days and months keep capitals).
-->
<script lang="ts">
	let {
		label,
		detail = '',
		note = '',
		pinKey,
		highlighted = false,
		onclick,
		onhover
	}: {
		/** The row's name. */
		label: string;
		/** The second line, e.g. "Farmers market · Portland, OR". */
		detail?: string;
		/** A third line, e.g. when a pickup is open. '' for none. */
		note?: string;
		/** Its pin's key on the map, e.g. "business:coquine"; none if it has no pin. */
		pinKey?: string;
		/** True while its pin is pointed at on the map. */
		highlighted?: boolean;
		/** Opens what the row names. Leave out for a row that isn't clickable. */
		onclick?: () => void;
		/** The mouse moved onto the row (its pin key) or off it (null). */
		onhover?: (key: string | null) => void;
	} = $props();
</script>

{#snippet lines()}
	<span class="block truncate text-sidebar-foreground normal-case">{label}</span>
	{#if detail}<span class="block truncate text-muted-foreground normal-case">{detail}</span>{/if}
	{#if note}<span class="block text-sm text-muted-foreground normal-case">{note}</span>{/if}
{/snippet}

{#if onclick}
	<button
		type="button"
		data-slot="explore-sheets-row"
		data-pin-key={pinKey}
		data-highlighted={highlighted || undefined}
		{onclick}
		onpointerenter={(event) => event.pointerType === 'mouse' && pinKey && onhover?.(pinKey)}
		onpointerleave={(event) => event.pointerType === 'mouse' && pinKey && onhover?.(null)}
		class="-mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 py-1.5 text-start outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring data-highlighted:bg-foreground/5"
	>
		{@render lines()}
	</button>
{:else}
	<div data-slot="explore-sheets-row" class="py-1.5">
		{@render lines()}
	</div>
{/if}

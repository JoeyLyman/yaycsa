<!--
	Spinner: a slowly turning sun that says "loading", in the current text color: the old
	design's bits/spinner-sun (Joe, 2026-11-27: use it for every loading spinner). Lucide's sun
	shape, drawn inline so it needs no icon import. Size it with a class (size-4 by default).
	Turns only for people who allow motion.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/components/utils.ts';

	let { class: className, ...restProps }: HTMLAttributes<SVGElement> = $props();
</script>

<svg
	role="status"
	aria-label="Loading"
	class={cn('size-4 motion-safe:animate-spin motion-safe:[animation-duration:2.7s]', className)}
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	{...restProps}
>
	<circle cx="12" cy="12" r="4" />
	<path d="M12 2v2" />
	<path d="M12 20v2" />
	<path d="m4.93 4.93 1.41 1.41" />
	<path d="m17.66 17.66 1.41 1.41" />
	<path d="M2 12h2" />
	<path d="M20 12h2" />
	<path d="m6.34 17.66-1.41 1.41" />
	<path d="m19.07 4.93-1.41 1.41" />
</svg>

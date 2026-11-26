<!--
	Spinner: a small turning ring that says "loading", in the current text color. Copied from
	the old design's bits/spinner (shadcn's loader shape), drawn inline so it needs no icon
	package. Size it with a class (size-4 by default). Turns only for people who allow motion.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/components/utils.ts';

	let { class: className, ...restProps }: HTMLAttributes<SVGElement> = $props();
</script>

<svg
	role="status"
	aria-label="Loading"
	class={cn('size-4 motion-safe:animate-spin', className)}
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	{...restProps}
>
	<path d="M21 12a9 9 0 1 1-6.219-8.56" />
</svg>

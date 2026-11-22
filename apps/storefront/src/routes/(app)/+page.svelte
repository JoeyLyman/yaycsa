<!--
	Explore (the home page, "/"): sellers in a list + on a map (sitemap: Discover).
	The list goes in the secondary panel (a bottom sheet on phones), the map in the page.
	Placeholder until it's sketched: the search bar, the summary line and both areas only
	show where things will go.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import { Input } from '#lib/components/bits-shadcn/input/index.ts';
	import { PaneHeader } from '#lib/components/bits/pane-header/index.ts';
	import { SidePanel } from '#lib/components/layouts/side-panel/index.ts';
</script>

<svelte:head>
	<title>Explore · yaycsa</title>
</svelte:head>

<SidePanel title="Explore">
	{#snippet topBar()}
		<!-- Placeholder: search isn't built yet. -->
		<Input
			type="search"
			placeholder="Search"
			aria-label="Search"
			class="h-10 rounded-full bg-background shadow-md"
		/>
	{/snippet}

	{#snippet summary()}
		<!-- Placeholder numbers (Joe's example). -->
		32 farms · 13 restaurants
	{/snippet}

	{#snippet panel()}
		<p class="text-muted-foreground">The Explore list goes here.</p>
	{/snippet}

	<PaneHeader>
		<h1 class="truncate">Explore</h1>
	</PaneHeader>
	<div class="flex flex-col items-start gap-3 px-4 pb-4 text-sm">
		<p class="text-muted-foreground">The Explore map goes here.</p>
		<Button href={resolve('old')} variant="outline">See the previous design</Button>
	</div>
</SidePanel>

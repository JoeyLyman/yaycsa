<!--
	Explore (the home page, "/"): sellers in a list + on a map (sitemap: Discover).
	Placeholder until it's sketched.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/bits-shadcn/button/index.ts';
	import PlaceholderPage from './placeholder-page.svelte';
</script>

<PlaceholderPage title="Explore">
	<Button href={resolve('old')} variant="outline">See the previous design</Button>
</PlaceholderPage>

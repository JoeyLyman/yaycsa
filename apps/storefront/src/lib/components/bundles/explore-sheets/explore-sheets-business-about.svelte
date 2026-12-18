<!--
	A business's About, picked from its page's "…" (More) menu (Joe, 2026-12-16), shown in place
	of a tab: what it says about itself (none yet: businesses can't write one yet), then small
	titled parts: what it is (its kinds and town), its address and its website. Names, towns
	and addresses keep their capitals.
-->
<script lang="ts">
	import type { ExploreBusinessDetail } from '#lib/api/shop/explore-types.ts';
	import { ExploreResultsKinds, townText } from '#lib/components/bundles/explore-results/index.ts';

	let { detail }: { detail: ExploreBusinessDetail } = $props();
</script>

<div data-slot="explore-sheets-business-about" class="flex flex-col gap-4">
	<p class="text-muted-foreground">
		<span class="normal-case">{detail.name}</span> hasn't written about itself on yaycsa yet.
	</p>
	<div class="flex flex-col gap-0.5">
		<p class="text-xs font-semibold text-muted-foreground">What it is</p>
		<ExploreResultsKinds kinds={detail.businessKinds} town={townText(detail)} />
	</div>
	{#if detail.address}
		<div class="flex flex-col gap-0.5">
			<p class="text-xs font-semibold text-muted-foreground">Address</p>
			<p class="text-sidebar-foreground normal-case">{detail.address}</p>
		</div>
	{/if}
	{#if detail.website}
		<div class="flex flex-col gap-0.5">
			<p class="text-xs font-semibold text-muted-foreground">Website</p>
			<!-- Its own website, outside the app, so resolve() doesn't apply. -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				href={detail.website}
				target="_blank"
				rel="noopener"
				class="w-fit text-link normal-case underline-offset-4 hover:underline"
			>
				{detail.website}
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</div>
	{/if}
</div>

<!--
	A business page's "…" button beside its tabs, looking like one (Joe, 2026-12-16: just the
	three dots, no "More" word; the word stays for screen readers), and its menu, each choice
	with its icon on the left:
	- About (an "i"): shows its About in place of a tab (the button is amber while it shows);
	- Directions (an arrow): Google Maps' directions to its main location, in a new tab (when
	  it has one);
	- Website (a globe): its own site, in a new tab (when it has one);
	- Share (the share arrow): the phone's share sheet with the page's link, or, where there's
	  none, copies the link and says so (a check mark).
	Call comes once businesses have phone numbers (none yet).
-->
<script lang="ts">
	import CheckIcon from 'phosphor-svelte/lib/CheckIcon';
	import DotsThreeIcon from 'phosphor-svelte/lib/DotsThreeIcon';
	import ExportIcon from 'phosphor-svelte/lib/ExportIcon';
	import GlobeIcon from 'phosphor-svelte/lib/GlobeIcon';
	import InfoIcon from 'phosphor-svelte/lib/InfoIcon';
	import NavigationArrowIcon from 'phosphor-svelte/lib/NavigationArrowIcon';
	import * as DropdownMenu from '#lib/components/bits-shadcn/dropdown-menu/index.ts';
	import { primaryTabButtonClass } from '#lib/components/blocks/primary-tabs/index.ts';

	let {
		name,
		point,
		website,
		shareHref,
		aboutShowing = false,
		onabout
	}: {
		/** The business's name, for the share sheet. */
		name: string;
		/** Its main location ([longitude, latitude]), for directions; null if it has none. */
		point: [number, number] | null;
		/** Its own website, or null. */
		website: string | null;
		/** Its page's address (resolved, maybe relative), to share. */
		shareHref: string;
		/** True while its About shows in place of a tab: the button looks like the tab showing. */
		aboutShowing?: boolean;
		/** About was picked: show its About. */
		onabout: () => void;
	} = $props();

	/** Google Maps' directions to its main location (latitude first), or null. */
	const directionsHref = $derived(
		point ? `https://www.google.com/maps/dir/?api=1&destination=${point[1]},${point[0]}` : null
	);

	/** True for 2 seconds after the link was copied (where there's no share sheet). */
	let copied = $state(false);

	/** Share the page: the share sheet if there is one, else copy its link. */
	async function share() {
		const url = new URL(shareHref, window.location.href).href;
		if (navigator.share) {
			// Closing the share sheet without sharing rejects; that's fine.
			await navigator.share({ title: name, url }).catch(() => {});
			return;
		}
		await navigator.clipboard?.writeText(url);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<!-- A square, as wide as the tabs are tall. -->
			<button
				{...props}
				type="button"
				data-slot="explore-sheets-business-more"
				data-active={aboutShowing || undefined}
				class={[primaryTabButtonClass, 'w-12']}
			>
				<span class="sr-only">More</span>
				<DotsThreeIcon class="size-6" weight="bold" aria-hidden="true" />
			</button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="min-w-44">
		<DropdownMenu.Item onSelect={onabout}>
			<InfoIcon aria-hidden="true" />
			About
		</DropdownMenu.Item>
		<!-- Links outside the app, so resolve() doesn't apply. -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		{#if directionsHref}
			<DropdownMenu.Item>
				{#snippet child({ props })}
					<a {...props} href={directionsHref} target="_blank" rel="noopener">
						<NavigationArrowIcon aria-hidden="true" />
						Directions
					</a>
				{/snippet}
			</DropdownMenu.Item>
		{/if}
		{#if website}
			<DropdownMenu.Item>
				{#snippet child({ props })}
					<a {...props} href={website} target="_blank" rel="noopener">
						<GlobeIcon aria-hidden="true" />
						Website
					</a>
				{/snippet}
			</DropdownMenu.Item>
		{/if}
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
		<!-- Stays open after copying, to say so. -->
		<DropdownMenu.Item closeOnSelect={false} onSelect={share}>
			{#if copied}
				<CheckIcon aria-hidden="true" />
				Link copied
			{:else}
				<ExportIcon aria-hidden="true" />
				Share
			{/if}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>

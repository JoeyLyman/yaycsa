<!--
	Dev preview of the app shell's sidebars (not a real page of the app).
	The route plugs content into AppShell's slots, the way the real Buy / Sell layouts will.
-->
<script lang="ts">
	import { AppShell } from '#lib/components/layouts/app-shell/index.ts';
	import { SidebarNav } from '#lib/components/blocks/sidebar-nav/index.ts';
	import { previewTabs } from './preview-tabs.ts';

	let { data, children } = $props();
</script>

<AppShell sidebarOpen={data.sidebarOpen}>
	{#snippet brand()}
		<span class="text-lg font-bold font-stretch-110%">yaycsa</span>
	{/snippet}
	{#snippet nav()}
		<SidebarNav items={previewTabs} />
	{/snippet}
	{@render children()}
</AppShell>

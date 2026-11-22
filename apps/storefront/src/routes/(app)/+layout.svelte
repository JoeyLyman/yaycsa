<!--
	Every page with navigation, in both modes: Buy (/, /cart, …) and Sell (/sell/…).
	One shell for both, so switching modes keeps the sidebar as it is; the nav swaps its
	tabs based on the address (and keeps the last mode on shared pages like Account).
-->
<script lang="ts">
	import { AppShell } from '#lib/components/layouts/app-shell/index.ts';
	import { AppNav, AppNavState } from '#lib/components/bundles/app-nav/index.ts';

	let { data, children } = $props();

	/**
	 * Tabs and Buy/Sell switch, shared by the sidebar nav (wide) and the bottom bar
	 * (narrow). On a shared page (Account) before any Buy or Sell page has been visited in
	 * this tab, it falls back to the mode cookie, read by the server.
	 */
	const appNav = new AppNavState(() => data.mode);
</script>

<AppShell sidebarOpen={data.sidebarOpen}>
	{#snippet brand()}
		<span class="text-lg font-bold">yaycsa</span>
	{/snippet}
	{#snippet nav()}
		<AppNav nav={appNav} placement="sidebar" />
	{/snippet}
	{#snippet bottomNav()}
		<AppNav nav={appNav} placement="bottom" />
	{/snippet}
	{@render children()}
</AppShell>

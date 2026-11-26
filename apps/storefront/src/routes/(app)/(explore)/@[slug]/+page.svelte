<!--
	A business's page (/@gathering-together-farm): its sheet opens on top of Explore's list,
	drawn by this folder's parent +layout.svelte, so the map stays put. This page only names
	the tab.
-->
<script lang="ts">
	let { data } = $props();
</script>

<svelte:head>
	<title>{data.businessName} · yaycsa</title>
</svelte:head>

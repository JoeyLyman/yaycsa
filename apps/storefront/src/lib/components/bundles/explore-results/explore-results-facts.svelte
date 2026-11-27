<!--
	A business's facts, the middle of its card and the top of its sheet (design/explore.md,
	"The card"), so both read the same:
	- kinds, each with a little icon: "Farm · Restaurant · Store"
	- "★ 4.8 (435 sales) · Albany, OR · 12 mi" (the distance only on the card)
	- if it offers its food directly: "Offers: 4 pickup · 3 delivery"
	- if it has sold to businesses: "Sales: 5 restaurants · 2 grocery stores"
	- if it has bought from businesses: "Purchases: 3 farms · 1 distributor"
	- "3% avg to YAYCSA"
	The three counted lines each start with their word (Joe, 2026-11-27), dimmer than the counts.
-->
<script lang="ts">
	import type { ExploreBusiness } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsKinds from './explore-results-kinds.svelte';
	import ExploreResultsRating from './explore-results-rating.svelte';
	import {
		offersLine,
		percentLine,
		purchasesLine,
		salesLine,
		type LabeledLine
	} from './explore-results-lines.ts';

	let {
		business,
		distanceMeters
	}: {
		business: Pick<
			ExploreBusiness,
			| 'businessKinds'
			| 'rating'
			| 'salesCount'
			| 'city'
			| 'region'
			| 'sells'
			| 'buys'
			| 'averagePercentToYaycsa'
		>;
		/** From the map's center; left out on a business's sheet. */
		distanceMeters?: number;
	} = $props();

	/** The counted lines that apply, in order: offers, sales, purchases. */
	const labeledLines = $derived(
		[offersLine(business.sells), salesLine(business.sells), purchasesLine(business.buys)].filter(
			(line): line is NonNullable<LabeledLine> => line !== null
		)
	);

	/** Its average payment to YAYCSA; '' when unknown. */
	const percent = $derived(percentLine(business.averagePercentToYaycsa));
</script>

<ExploreResultsKinds kinds={business.businessKinds} />
<ExploreResultsRating {business} {distanceMeters} />
{#each labeledLines as line (line.label)}
	<p data-slot="explore-results-line" class="text-sidebar-foreground/85">
		<span class="text-muted-foreground">{line.label}:</span>
		{line.text}
	</p>
{/each}
{#if percent}<p class="text-xs">{percent}</p>{/if}

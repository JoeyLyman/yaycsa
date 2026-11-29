<!--
	A business's facts, the middle of its card and the top of its sheet (design/explore.md,
	"The card"), so both read the same:
	- kinds, each with a little icon: "Farm · Restaurant · Store"
	- "★ 4.8 (435 sales) · Albany, OR · 12 mi" (the distance when there is one)
	- if it offers its food directly: "Offers: 4 pickup · 3 delivery"
	- if it has sold to businesses: "Sales: 5 restaurants · 2 grocery stores"
	- if it has bought from businesses: "Purchases: 3 farms · 1 distributor"
	- "3% avg to YAYCSA"
	The three counted lines each start with their word (Joe, 2026-11-27). A business's sheet
	shows only Offers here: its Sales and Purchases sit right above those lists (Joe, 2026-11-28).
-->
<script lang="ts">
	import type { ExploreCardBusiness } from '#lib/api/shop/explore-types.ts';
	import ExploreResultsKinds from './explore-results-kinds.svelte';
	import ExploreResultsLabeledLine from './explore-results-labeled-line.svelte';
	import ExploreResultsRating from './explore-results-rating.svelte';
	import {
		offersLine,
		percentLine,
		purchasesLine,
		salesLine,
		type LabeledLine
	} from './explore-results-lines.ts';

	/** The counted lines a business can have. */
	type CountedLine = 'offers' | 'sales' | 'purchases';

	let {
		business,
		lines = ['offers', 'sales', 'purchases']
	}: {
		business: Omit<ExploreCardBusiness, 'slug' | 'name' | 'photos'>;
		/** Which counted lines to show (when they apply), in this order. All three by default. */
		lines?: CountedLine[];
	} = $props();

	/** The counted lines asked for that apply to this business. */
	const labeledLines = $derived(
		lines
			.map((line) =>
				line === 'offers'
					? offersLine(business.sells)
					: line === 'sales'
						? salesLine(business.sells)
						: purchasesLine(business.buys)
			)
			.filter((line): line is NonNullable<LabeledLine> => line !== null)
	);

	/** Its average payment to YAYCSA; '' when unknown. */
	const percent = $derived(percentLine(business.averagePercentToYaycsa));
</script>

<ExploreResultsKinds kinds={business.businessKinds} />
<ExploreResultsRating {business} distanceMeters={business.distanceMeters ?? undefined} />
{#each labeledLines as line (line.label)}
	<ExploreResultsLabeledLine {line} />
{/each}
{#if percent}<p class="text-xs">{percent}</p>{/if}

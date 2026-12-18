<!--
	A business's logo circle on its page (Joe, 2026-12-16), until businesses upload their own:
	its map pin made big, so the page matches its pin. Its first kind's color with that kind's
	icon in white (wheat for a farm, a bowl for a restaurant, a storefront for a store), a
	ring right around it for each other kind it is, and a white edge outside (businessPinLook).
	40px across (was 64px: Joe, 2026-12-16, smaller, twice), with thinner rings to match.
-->
<script lang="ts">
	import type { BusinessKind } from '#lib/api/shop/explore-types.ts';
	import { cn } from '#lib/components/utils.ts';
	import { businessPinLook, explorePinIcons, explorePinTones } from './explore-sheets-pins.ts';

	let { kinds, class: className }: { kinds: BusinessKind[]; class?: string } = $props();

	/** Its pin's color, icon and rings. */
	const look = $derived(businessPinLook(kinds));

	/** Its kind's icon, or none for a business that hasn't said what it is. */
	const Icon = $derived(
		look.icon ? explorePinIcons[look.icon as keyof typeof explorePinIcons] : null
	);

	/**
	 * Its rings as box shadows, inside out: 3px for each other kind's color, then a 2px white
	 * edge (a shadow drawn later sits under the earlier ones, so each reaches a little further).
	 */
	const rings = $derived.by(() => {
		const colored = (look.rings ?? []).map(
			(tone, index) =>
				`0 0 0 ${3 * (index + 1)}px var(${explorePinTones[tone as keyof typeof explorePinTones]})`
		);
		return [...colored, `0 0 0 ${3 * colored.length + 2}px var(--background)`].join(', ');
	});
</script>

<div
	aria-hidden="true"
	data-slot="explore-sheets-business-logo"
	class={cn('flex size-10 shrink-0 items-center justify-center rounded-full text-white', className)}
	style:background-color={look.tone
		? `var(${explorePinTones[look.tone as keyof typeof explorePinTones]})`
		: 'var(--primary)'}
	style:box-shadow={rings}
>
	{#if Icon}<Icon class="size-5" />{/if}
</div>

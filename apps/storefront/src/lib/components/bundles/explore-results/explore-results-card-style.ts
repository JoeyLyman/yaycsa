/**
 * The look of Explore's cards (businesses, places, deliveries), wherever they show: the list,
 * the search suggestions and the sheets. Like Apple Maps' list (Joe, 2026-11-26/27/28): no
 * lines between cards; each sits on its own rounded background, darker than the sidebar and
 * still see-through (--sidebar-tint), with a thin light edge (--card-edge, an inset ring that
 * takes no room, Joe 2026-12-01), like its mini cards.
 */

/** A card that opens nothing (e.g. a delivery option). */
export const exploreCardStaticClass =
	'flex flex-col gap-0.5 rounded-2xl bg-sidebar-tint p-3 text-muted-foreground ring-1 ring-card-edge ring-inset';

/**
 * A row of mini cards inside a card that scrolls sideways (Offers, Sales, Purchases, Joe
 * 2026-11-28), smoothly, with no snapping to each card (Joe, 2026-11-28). Each mini card keeps
 * its own height (items-start).
 */
export const exploreRowClass =
	'-mx-2 flex [scrollbar-width:none] items-start gap-2 overflow-x-auto overscroll-x-contain px-2';

/**
 * A mini card in such a row: an offer or an order. A little lighter than the card it sits in,
 * with a faint edge (an inset ring, so it takes no room), so it stands apart (Joe, 2026-12-01).
 */
export const exploreMiniCardClass =
	'shrink-0 rounded-lg bg-mini-card px-2.5 py-1.5 text-xs ring-1 ring-card-edge ring-inset';

/**
 * A card that opens something: it grows a little when pointed at, or when its pin is
 * (data-highlighted), and shows a ring when focused from the keyboard.
 */
export const exploreCardClass = `${exploreCardStaticClass} cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-102 motion-safe:data-highlighted:scale-102`;

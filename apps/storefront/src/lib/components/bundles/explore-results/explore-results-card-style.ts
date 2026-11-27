/**
 * The look of a business card, shared by the list's cards and the search suggestions' business
 * cards. Like Apple Maps' list (Joe, 2026-11-26/27): no lines between cards; each sits on its
 * own rounded background, darker than the sidebar and still see-through (--sidebar-tint), and
 * grows a little when pointed at or when its pin is (data-highlighted).
 */
export const exploreCardClass =
	'flex flex-col gap-0.5 rounded-2xl bg-sidebar-tint p-3 text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-102 motion-safe:data-highlighted:scale-102';

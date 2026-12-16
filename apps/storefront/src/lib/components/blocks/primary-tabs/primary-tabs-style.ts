/**
 * The look of a PrimaryTabsTrigger for a plain button that sits beside the tabs and acts like
 * one, e.g. a business page's "More ▾" menu (Joe, 2026-12-16): a card with a thin edge and
 * the cards' fill, amber (like the tab showing) with `data-active`, light gray when pointed
 * at or while its menu is open. The same sizes and font as the tabs.
 */
export const primaryTabButtonClass = [
	'inline-flex h-12 shrink-0 items-center justify-center gap-1 rounded-xl border border-card-edge bg-sidebar-tint px-3',
	'font-heading text-base font-bold whitespace-nowrap text-muted-foreground normal-case md:text-lg',
	'outline-none transition-all hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground',
	'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
	'data-active:border-primary/60 data-active:bg-[color-mix(in_srgb,var(--primary)_14%,var(--background))] data-active:text-foreground',
	'dark:data-active:bg-primary/15'
].join(' ');

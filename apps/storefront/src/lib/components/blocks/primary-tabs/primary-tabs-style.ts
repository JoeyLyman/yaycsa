/**
 * The look of a PrimaryTabsTrigger for a plain button that sits beside the tabs and acts like
 * one, e.g. a business page's "…" menu (Joe, 2026-12-16): a card with a thin edge and the
 * cards' fill, amber (like the tab showing) with `data-active`, light gray when pointed at or
 * while its menu is open. The same height and font as the tabs. No width or padding: the
 * button sets its own (a square for an icon, padding for a word).
 */
export const primaryTabButtonClass = [
	'inline-flex h-12 shrink-0 items-center justify-center gap-1 rounded-xl border border-card-edge bg-sidebar-tint',
	'font-heading text-[15px] font-semibold whitespace-nowrap text-muted-foreground normal-case md:text-base',
	'outline-none transition-all hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground',
	'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
	'data-active:border-primary/60 data-active:bg-[color-mix(in_srgb,var(--primary)_14%,var(--background))] data-active:text-foreground',
	'dark:data-active:bg-primary/15'
].join(' ');

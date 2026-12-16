import type { Attachment } from 'svelte/attachments';

/** The nearest ancestor that scrolls up and down, or null when it's the page itself. */
function scrollParent(node: HTMLElement): HTMLElement | null {
	for (let parent = node.parentElement; parent; parent = parent.parentElement) {
		const { overflowY } = getComputedStyle(parent);
		if (overflowY === 'auto' || overflowY === 'scroll') return parent;
	}
	return null;
}

/**
 * For a sticky element (`sticky top-…`, `{@attach stuckToTop}`): sets `data-stuck` on it
 * while it's stuck in place in the box it scrolls in, and takes it off when it scrolls back
 * into its place. So it can take a background only while content scrolls under it
 * (`data-stuck:bg-…`), and none where it sits in the page, e.g. a business page's tabs on a
 * see-through sheet (Joe, 2026-12-16).
 *
 * How: an IntersectionObserver whose box is the scrolling box with its top cut down to 1px
 * below where the element sticks (its CSS `top`). Stuck, the element's top edge sits above
 * the cut box, so it's no longer all inside it.
 */
export const stuckToTop: Attachment<HTMLElement> = (node) => {
	const sticksAt = parseFloat(getComputedStyle(node).top) || 0;
	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry) return;
			const top = entry.rootBounds?.top ?? 0;
			node.toggleAttribute(
				'data-stuck',
				entry.intersectionRatio < 1 && entry.boundingClientRect.top < top
			);
		},
		{
			root: scrollParent(node),
			rootMargin: `-${sticksAt + 1}px 0px 0px 0px`,
			threshold: [0, 1]
		}
	);
	observer.observe(node);
	return () => observer.disconnect();
};

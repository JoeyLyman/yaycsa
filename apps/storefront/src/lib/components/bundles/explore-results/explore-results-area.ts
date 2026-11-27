/**
 * When Explore's list loads again as the map moves (Joe, 2026-11-27: like Apple Maps, small
 * moves leave the list alone; only bigger ones refresh it).
 *
 * Each load covers the view plus a margin on every side, so a small move only shows pins that
 * are already loaded and the list keeps its order. The list loads again once the view reaches
 * past that margin (a pan of about a third of the map you can see, or zooming out by about a
 * third of a step), or when zooming in has shrunk the view well inside what was loaded (the
 * list would otherwise be mostly businesses you can't see).
 */
import type { GeoBounds } from '#lib/api/shop/explore-types.ts';

/**
 * How far past each edge of the view a load reaches, as a share of the view's width or height.
 * Small, because the view is the whole map, including the part under the sidebar and panel on
 * a wide screen: 15% of it is about a third of the map you can see there.
 */
const MARGIN = 0.15;

/** Zooming in until the view is narrower than this share of the loaded view loads again. */
const ZOOM_IN_SHARE = 0.7;

/** What a load covered: the view at the time plus the margin, and the view's own width. */
export type ListArea = {
	/** The area loaded: the view plus the margin, kept within the globe's edges. */
	bounds: GeoBounds;
	/** The view's width when it loaded, in degrees of longitude. */
	viewWidth: number;
};

/** The area to load for a view: the view plus the margin. */
export function listAreaFor(view: GeoBounds): ListArea {
	const width = view.east - view.west;
	const height = view.north - view.south;
	return {
		bounds: {
			west: Math.max(-180, view.west - width * MARGIN),
			south: Math.max(-90, view.south - height * MARGIN),
			east: Math.min(180, view.east + width * MARGIN),
			north: Math.min(90, view.north + height * MARGIN)
		},
		viewWidth: width
	};
}

/**
 * True while a load still serves the view: the view is inside the area loaded and hasn't
 * zoomed in much since. False means it's time to load again.
 */
export function listAreaStillFits(loaded: ListArea, view: GeoBounds): boolean {
	const inside =
		view.west >= loaded.bounds.west &&
		view.east <= loaded.bounds.east &&
		view.south >= loaded.bounds.south &&
		view.north <= loaded.bounds.north;
	return inside && view.east - view.west >= loaded.viewWidth * ZOOM_IN_SHARE;
}

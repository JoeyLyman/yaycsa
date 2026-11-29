/** How an order is written on its little card (Joe, 2026-11-27/28): "Nov 18", "’26", "20 lb leeks". */
import type { ExploreOrder } from '#lib/api/shop/explore-types.ts';

/** The day an order was placed, at the farm (Pacific time), in parts. */
const orderDayFormat = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	year: '2-digit',
	timeZone: 'America/Los_Angeles'
});

/** One part of the day an order was placed: its month, day or two-digit year. */
function orderDayPart(order: ExploreOrder, type: Intl.DateTimeFormatPartTypes): string {
	const parts = orderDayFormat.formatToParts(new Date(order.placedAt));
	return parts.find((piece) => piece.type === type)?.value ?? '';
}

/** "Nov 18" for an order placed then. */
export function orderDayText(order: ExploreOrder): string {
	return `${orderDayPart(order, 'month')} ${orderDayPart(order, 'day')}`;
}

/** "’26": the order's year, two digits after an apostrophe, for its card's top right corner. */
export function orderYearText(order: ExploreOrder): string {
	return `’${orderDayPart(order, 'year')}`;
}

/** "20 lb leeks", "24 ct kale", "10 dz eggs". */
export function orderLineText(line: ExploreOrder['lines'][number]): string {
	return `${line.quantity} ${line.unit} ${line.product.toLowerCase()}`;
}

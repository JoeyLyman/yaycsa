/** How an order is written on its little card (Joe, 2026-11-27): "Nov 18", "20 lb leeks". */
import type { ExploreOrder } from '#lib/api/shop/explore-types.ts';

/** The day an order was placed, at the farm (Pacific time): "Nov 18". */
const orderDayFormat = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	timeZone: 'America/Los_Angeles'
});

/** "Nov 18" for an order placed then. */
export function orderDayText(order: ExploreOrder): string {
	return orderDayFormat.format(new Date(order.placedAt));
}

/** "20 lb leeks", "24 ct kale", "10 dz eggs". */
export function orderLineText(line: ExploreOrder['lines'][number]): string {
	return `${line.quantity} ${line.unit} ${line.product.toLowerCase()}`;
}

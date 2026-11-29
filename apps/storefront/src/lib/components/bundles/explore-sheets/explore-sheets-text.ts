/**
 * How the sheets write a pickup's schedule, a delivery's details and an order (Joe,
 * 2026-11-27/28): "Saturdays 9am – 3pm · Jun 13 – Nov 21", "order by Mon 5pm",
 * "$150 minimum · free delivery", "Nov 18", "20 lb leeks".
 */
import type { ExploreDelivery, ExploreOrder, PickupSchedule } from '#lib/api/shop/explore-types.ts';

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const everyDayNames = [
	'Sundays',
	'Mondays',
	'Tuesdays',
	'Wednesdays',
	'Thursdays',
	'Fridays',
	'Saturdays'
];
const monthNames = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Oct',
	'Nov',
	'Dec'
];

/**
 * The days: "Saturdays", "Fridays & Saturdays", "Tue – Sat" (three or more in a row),
 * "Mon, Wed, Fri", "every day".
 */
function daysText(days: number[]): string {
	const sorted = [...new Set(days)].toSorted((a, b) => a - b);
	const [first, second] = sorted;
	if (first === undefined) return '';
	// Lowercase: the line keeps its capitals for the day and month names only.
	if (sorted.length === 7) return 'every day';
	if (sorted.length === 1) return everyDayNames[first] ?? '';
	if (sorted.length === 2 && second !== undefined) {
		return `${everyDayNames[first]} & ${everyDayNames[second]}`;
	}
	const inARow = sorted.every((day, index) => index === 0 || day === (sorted[index - 1] ?? 0) + 1);
	const last = sorted.at(-1) ?? first;
	return inARow
		? `${dayNames[first]} – ${dayNames[last]}`
		: sorted.map((day) => dayNames[day]).join(', ');
}

/** "09:00" → "9am", "08:30" → "8:30am", "13:30" → "1:30pm", "12:00" → "12pm". */
function timeText(time: string): string {
	const [hours = 0, minutes = 0] = time.split(':').map(Number);
	const hour12 = hours % 12 === 0 ? 12 : hours % 12;
	const suffix = hours < 12 ? 'am' : 'pm';
	return minutes === 0
		? `${hour12}${suffix}`
		: `${hour12}:${String(minutes).padStart(2, '0')}${suffix}`;
}

/** "2026-06-13" → "Jun 13". A calendar day, so no time zone is involved. */
function dayText(date: string): string {
	const [, month = 1, day = 1] = date.split('-').map(Number);
	return `${monthNames[month - 1]} ${day}`;
}

/** "Wednesdays 8am – 12pm" for a delivery; '' when it hasn't said its days. */
export function deliveryWhenText(delivery: ExploreDelivery): string {
	const days = daysText(delivery.days);
	if (!days) return '';
	return delivery.window
		? `${days} ${timeText(delivery.window.from)} – ${timeText(delivery.window.to)}`
		: days;
}

/**
 * The order deadline, lowercase except day names: "order by Mon 5pm" (one delivery day),
 * "order by 12pm the day before", "order by 5pm, 2 days before", "order by 7am the same day".
 * '' when it hasn't said.
 */
export function orderByText(delivery: ExploreDelivery): string {
	const deadline = delivery.orderBy;
	if (!deadline) return '';
	const time = timeText(deadline.time);
	const [onlyDay] = delivery.days;
	if (delivery.days.length === 1 && onlyDay !== undefined) {
		const day = dayNames[(((onlyDay - deadline.daysBefore) % 7) + 7) % 7];
		return deadline.daysBefore === 0 ? `order by ${time} the same day` : `order by ${day} ${time}`;
	}
	if (deadline.daysBefore === 0) return `order by ${time} the same day`;
	if (deadline.daysBefore === 1) return `order by ${time} the day before`;
	return `order by ${time}, ${deadline.daysBefore} days before`;
}

/** Whole dollars when it's even ("$150"), cents otherwise ("$12.50"), from cents. */
function dollars(cents: number): string {
	return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

/** "$150 minimum · free delivery", "$25 delivery fee"; '' when neither is given. */
export function deliveryMoneyText(delivery: ExploreDelivery): string {
	return [
		delivery.minimumOrderCents ? `${dollars(delivery.minimumOrderCents)} minimum` : '',
		delivery.feeCents === null
			? ''
			: delivery.feeCents === 0
				? 'free delivery'
				: `${dollars(delivery.feeCents)} delivery fee`
	]
		.filter(Boolean)
		.join(' · ');
}

/** "Saturdays 9am – 3pm · Jun 13 – Nov 21"; all-year pickups leave the season off. */
export function scheduleText(schedule: PickupSchedule): string {
	const hours = `${timeText(schedule.opens)} – ${timeText(schedule.closes)}`;
	const when = `${daysText(schedule.days)} ${hours}`;
	return schedule.season
		? `${when} · ${dayText(schedule.season.from)} – ${dayText(schedule.season.to)}`
		: when;
}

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

/**
 * How Explore writes a pickup's schedule and a delivery's details (Joe, 2026-11-27/28), on
 * the cards' Offers rows and the sheets' pickup and delivery cards: "Saturdays 9am – 3pm ·
 * Jun 13 – Nov 21 ’26", "order by Mon 5pm", "$150 minimum · free delivery". Orders are written by
 * explore-results-orders.ts.
 */
import type {
	ExploreDelivery,
	OrderDeadline,
	PickupSchedule
} from '#lib/api/shop/explore-types.ts';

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
 * The days: "Saturdays", "Fridays & Saturdays", "Tue – Sat" (three or more in a row, also
 * around the weekend: "Fri – Mon", "Tue – Sun"), "Mon, Wed, Fri", "every day".
 */
export function daysText(days: number[]): string {
	const sorted = [...new Set(days)].toSorted((a, b) => a - b);
	const [first, second] = sorted;
	if (first === undefined) return '';
	// Lowercase: the line keeps its capitals for the day and month names only.
	if (sorted.length === 7) return 'every day';
	if (sorted.length === 1) return everyDayNames[first] ?? '';
	if (sorted.length === 2 && second !== undefined) {
		return `${everyDayNames[first]} & ${everyDayNames[second]}`;
	}
	// Going around the week, the places where the next day isn't the day after: one such
	// break means the days are one run, which starts right after it (maybe across the weekend).
	const breaks = sorted.flatMap((day, index) => {
		const next = sorted[(index + 1) % sorted.length] ?? day;
		return (next - day + 7) % 7 === 1 ? [] : [index];
	});
	const [onlyBreak] = breaks;
	if (breaks.length === 1 && onlyBreak !== undefined) {
		const from = sorted[(onlyBreak + 1) % sorted.length] ?? first;
		const to = sorted[onlyBreak] ?? first;
		return `${dayNames[from]} – ${dayNames[to]}`;
	}
	return sorted.map((day) => dayNames[day]).join(', ');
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

/** "2026-06-13" → "’26": the two-digit year, written like an order card's year. */
function yearText(date: string): string {
	return `’${date.slice(2, 4)}`;
}

/**
 * A season with its year (Joe, 2026-12-01): "Jun 13 – Nov 21 ’26", the year once at the end
 * when both days are in the same year; "Nov 1 ’26 – Mar 31 ’27" when it runs into the next.
 */
function seasonText(season: { from: string; to: string }): string {
	const fromYear = yearText(season.from);
	const toYear = yearText(season.to);
	return fromYear === toYear
		? `${dayText(season.from)} – ${dayText(season.to)} ${toYear}`
		: `${dayText(season.from)} ${fromYear} – ${dayText(season.to)} ${toYear}`;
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
 * The order deadline of a pickup or a delivery that runs on `days` (0 Sunday … 6 Saturday),
 * lowercase except day names: "order by Mon 5pm" (one day a week), "order by 12pm the day
 * before", "order by 5pm, 2 days before", "order by 7am the same day". '' when it has none.
 */
export function orderByText(days: number[], deadline: OrderDeadline | null): string {
	if (!deadline) return '';
	const time = timeText(deadline.time);
	const [onlyDay] = days;
	if (days.length === 1 && onlyDay !== undefined) {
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

/**
 * A pickup's schedule in two parts: when ("Saturdays 9am – 3pm") and its season
 * ("Jun 13 – Nov 21 ’26", '' when it's open all year).
 */
export function scheduleParts(schedule: PickupSchedule): { when: string; season: string } {
	const hours = `${timeText(schedule.opens)} – ${timeText(schedule.closes)}`;
	return {
		when: `${daysText(schedule.days)} ${hours}`,
		season: schedule.season ? seasonText(schedule.season) : ''
	};
}

/** "Saturdays 9am – 3pm · Jun 13 – Nov 21 ’26"; all-year pickups leave the season off. */
export function scheduleText(schedule: PickupSchedule): string {
	const { when, season } = scheduleParts(schedule);
	return season ? `${when} · ${season}` : when;
}

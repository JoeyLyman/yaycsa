import { demoSales } from './sales.ts';
import { demoStandIns } from './stand-ins.ts';
import type { DemoOrder, DemoOrderLine } from './types.ts';

/**
 * How each product is sold wholesale: its unit and the sizes people order. Anything not
 * listed goes by the pound.
 */
const packs: Record<string, { unit: string; sizes: number[] }> = {
	kale: { unit: 'ct', sizes: [12, 24, 36] },
	chard: { unit: 'ct', sizes: [12, 24] },
	lettuce: { unit: 'ct', sizes: [12, 24] },
	celery: { unit: 'ct', sizes: [12, 24] },
	radishes: { unit: 'ct', sizes: [12, 24] },
	cabbage: { unit: 'ct', sizes: [6, 12] },
	fennel: { unit: 'ct', sizes: [6, 12] },
	eggs: { unit: 'dz', sizes: [5, 10, 15] },
	milk: { unit: 'gal', sizes: [2, 4, 6] }
};

/** Sizes of an order by the pound. */
const poundSizes = [10, 20, 25, 40];

/** A number from a string, the same every time (FNV-1a), to seed the picks below. */
function hashOf(text: string): number {
	let hash = 2166136261;
	for (let index = 0; index < text.length; index++) {
		hash ^= text.charCodeAt(index);
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
}

/** Numbers between 0 and 1 that look random but repeat for the same seed (mulberry32). */
function picker(seed: number) {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let value = state;
		value = Math.imul(value ^ (value >>> 15), value | 1);
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}

/** How many past orders each pair of businesses has, at most. */
const MAX_ORDERS = 6;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Who ordered what from whom: the stand-in for orders (Joe, 2026-11-27: a business's sheet
 * shows each buyer's recent orders, "20 lb leeks · 24 ct kale, Nov 18").
 *
 * Made up, but the same on every run: for each pair in demoSales, a few weekly orders back
 * from its latest one, each with some of the seller's available products (now and then a
 * big one).
 */
export const demoOrders: DemoOrder[] = demoSales.flatMap((sale) => {
	const products = sale.products ?? demoStandIns[sale.sellerSlug]?.availableBitCodes ?? [];
	if (products.length === 0) return [];
	const next = picker(hashOf(`${sale.sellerSlug}>${sale.buyerSlug}`));
	const pick = <T>(items: T[]) => items[Math.floor(next() * items.length)] as T;
	const count = 3 + Math.floor(next() * (MAX_ORDERS - 2));
	const latest = Date.parse(sale.lastSoldAt);
	return Array.from({ length: count }, (_, week) => {
		// Mostly one to four products; about one order in eight is a big one (8 to 20), so a
		// tall order card shows up in the demo (Joe, 2026-11-28: a buyer may order 20 items).
		const isBig = next() < 0.12;
		const wanted = isBig ? 8 + Math.floor(next() * 13) : 1 + Math.floor(next() * 4);
		const lineCount = Math.min(products.length, wanted);
		const chosen = new Set<string>();
		while (chosen.size < lineCount) chosen.add(pick(products));
		const lines: DemoOrderLine[] = [...chosen].map((bitCode) => {
			const pack = packs[bitCode];
			return pack
				? { bitCode, quantity: pick(pack.sizes), unit: pack.unit }
				: { bitCode, quantity: pick(poundSizes), unit: 'lb' };
		});
		return {
			sellerSlug: sale.sellerSlug,
			buyerSlug: sale.buyerSlug,
			placedAt: new Date(latest - week * 7 * DAY_MS).toISOString(),
			lines
		};
	});
});

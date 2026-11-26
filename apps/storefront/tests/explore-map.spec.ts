import { expect, test, type Page } from '@playwright/test';

/**
 * Explore's map pins (design/explore.md): one per business whose main location is on the map
 * and whose kinds are shown (?show=), loaded again when the map moves.
 *
 * Needs the demo data in the database (`npm run seed:demo`): the start view (Corvallis to
 * Albany) has farms, restaurants and stores, and zooming out brings Portland's in. Counts
 * are compared to each other, not fixed, so the data can change.
 */
const WIDE = { width: 1280, height: 800 };
const NARROW = { width: 390, height: 844 };

/** How many pins the map has now (MapView puts the count on its box). */
async function pinCount(page: Page) {
	return Number(await page.locator('[data-slot="map-view"]').getAttribute('data-pin-count'));
}

/** Open Explore and wait until its first pins have loaded; returns how many. */
async function openWithPins(page: Page, path = '/') {
	await page.goto(path);
	await page.waitForLoadState('networkidle');
	await expect.poll(() => pinCount(page), { timeout: 15_000 }).toBeGreaterThan(0);
	return pinCount(page);
}

test.describe('Explore map, wide', () => {
	test.use({ viewport: WIDE });

	test('businesses on the map show as pins', async ({ page }) => {
		expect(await openWithPins(page)).toBeGreaterThan(0);
	});

	test('the filters choose which kinds of business get pins', async ({ page }) => {
		const everyKind = await openWithPins(page);
		const farmsOnly = await openWithPins(page, '/?show=farms');
		expect(farmsOnly).toBeLessThan(everyKind);

		await page.goto('/?show=');
		await page.waitForLoadState('networkidle');
		await expect.poll(() => pinCount(page)).toBe(0);
	});

	test('zooming out loads the businesses that come into view', async ({ page }) => {
		const before = await openWithPins(page);
		// MapLibre's keyboard zoom: "-" zooms out one step each.
		await page.locator('.maplibregl-canvas').focus();
		await page.keyboard.press('-');
		await page.keyboard.press('-');
		await expect.poll(() => pinCount(page), { timeout: 15_000 }).toBeGreaterThan(before);
	});
});

test.describe('Explore map, narrow', () => {
	test.use({ viewport: NARROW });

	test('businesses on the map show as pins', async ({ page }) => {
		expect(await openWithPins(page)).toBeGreaterThan(0);
	});
});

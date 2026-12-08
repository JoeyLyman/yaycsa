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

/** An element's box, failing the test when it isn't on the page. */
async function boxOf(page: Page, selector: string) {
	const box = await page.locator(selector).first().boundingBox();
	expect(box, `${selector} is on the page`).toBeTruthy();
	return box!;
}

/** The map buttons' box, and the © credit's (MapLibre's, bottom right). */
async function buttonsAndCredit(page: Page) {
	await expect(page.locator('.maplibregl-ctrl-attrib')).toBeVisible();
	return {
		buttons: await boxOf(page, '[data-slot="map-view-controls"]'),
		credit: await boxOf(page, '.maplibregl-ctrl-attrib')
	};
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

	test('the − button zooms out, and + zooms back in', async ({ page }) => {
		const before = await openWithPins(page);
		const zoomOut = page.getByRole('button', { name: 'Zoom out' });
		await zoomOut.click();
		await zoomOut.click();
		await expect.poll(() => pinCount(page), { timeout: 15_000 }).toBeGreaterThan(before);
		// Two steps back in: the view is well inside what was loaded, so the list loads again
		// for the smaller area.
		const zoomedOut = await pinCount(page);
		const zoomIn = page.getByRole('button', { name: 'Zoom in' });
		await zoomIn.click();
		await zoomIn.click();
		await expect.poll(() => pinCount(page), { timeout: 15_000 }).toBeLessThan(zoomedOut);
	});

	test.describe('with your location', () => {
		// Downtown Portland, about 70 miles north of the start view.
		test.use({
			geolocation: { longitude: -122.68, latitude: 45.52 },
			permissions: ['geolocation']
		});

		test('the center button moves the map to where you are', async ({ page }) => {
			await openWithPins(page);
			await page.getByRole('button', { name: 'Center the map on your location' }).click();
			// The list follows the map: the closest business is now a Portland one.
			await expect(
				page
					.locator('[data-slot="explore-results-card"]')
					.first()
					.locator('[data-slot="explore-results-kinds"]')
					.first()
			).toContainText('Portland, OR', { timeout: 15_000 });
		});
	});

	test('without your location, the center button says so', async ({ page }) => {
		await openWithPins(page);
		// No geolocation permission here: the browser refuses.
		await page.getByRole('button', { name: 'Center the map on your location' }).click();
		await expect(
			page.getByRole('button', { name: 'Your location isn’t available; try again' })
		).toBeVisible();
	});

	test('the map buttons sit in the bottom right corner, just above the © credit', async ({
		page
	}) => {
		await openWithPins(page);
		const { buttons, credit } = await buttonsAndCredit(page);
		expect(buttons.x + buttons.width).toBeGreaterThan(WIDE.width - 24);
		expect(buttons.y + buttons.height).toBeLessThanOrEqual(credit.y);
		expect(credit.y - (buttons.y + buttons.height)).toBeLessThan(24);
	});

	test.describe('a business on the map', () => {
		// The camera jumps instead of gliding, so the business's pin is in place right away.
		test.use({ reducedMotion: 'reduce' });

		test('opening it centers the map on it; clicking its pin closes it', async ({ page }) => {
			// Gathering Together Farm buys and sells from Portland to Eugene, all around it.
			await openWithPins(page, '/@gathering-together-farm');
			const visible = await boxOf(page, '[data-slot="map-view-visible-area"]');
			// Its pin is in the middle of the part of the map you can see. Clicked until the
			// sheet closes, since the pin draws a moment after the map moves.
			await expect(async () => {
				await page.mouse.click(visible.x + visible.width / 2, visible.y + visible.height / 2);
				await expect(page).not.toHaveURL(/@gathering-together-farm/, { timeout: 1_000 });
			}).toPass({ timeout: 15_000 });
		});
	});
});

test.describe('Explore map, narrow', () => {
	test.use({ viewport: NARROW });

	test('businesses on the map show as pins', async ({ page }) => {
		expect(await openWithPins(page)).toBeGreaterThan(0);
	});

	test('the map buttons sit on the right, just above the © credit and the peeking sheet', async ({
		page
	}) => {
		await openWithPins(page);
		const { buttons, credit } = await buttonsAndCredit(page);
		const sheet = await boxOf(page, '[data-slot="side-panel"] aside');
		expect(buttons.x + buttons.width).toBeGreaterThan(NARROW.width - 24);
		// The credit starts open on a phone and may wrap; the buttons stay above it.
		expect(buttons.y + buttons.height).toBeLessThanOrEqual(credit.y);
		expect(credit.y + credit.height).toBeLessThanOrEqual(sheet.y);
	});
});

import { expect, test, type Page } from '@playwright/test';

/**
 * Explore's list, business sheets and search (design/explore.md, round 2):
 * - the list follows the map: one card per pin;
 * - a card opens the business's sheet (/@slug) on top of the list; a buyer inside it opens
 *   its own sheet on top; ✕ closes them one at a time, back to the list;
 * - a market's sheet opens on top without changing the address, and Back closes it;
 * - searching a product filters the list; picking a business on the phone's search screen
 *   opens it, and ✕ goes back to the list.
 *
 * Needs the demo data in the database (`npm run seed:demo`): Gathering Together Farm sells
 * to Coquine, and the start view (Corvallis to Albany) has businesses with leeks.
 */
const WIDE = { width: 1280, height: 800 };
const NARROW = { width: 390, height: 844 };

/** How many pins the map has now (MapView puts the count on its box). */
async function pinCount(page: Page) {
	return Number(await page.locator('[data-slot="map-view"]').getAttribute('data-pin-count'));
}

/** Open a page and wait until hydration and the first load of businesses are done. */
async function open(page: Page, path = '/') {
	await page.goto(path);
	await page.waitForLoadState('networkidle');
	await expect.poll(() => pinCount(page), { timeout: 15_000 }).toBeGreaterThan(0);
}

/** The list's cards. */
function cards(page: Page) {
	return page.locator('[data-slot="explore-results-card"]');
}

/** The sheets stacked over the list, bottom first. */
function sheets(page: Page) {
	return page.locator('[data-slot="side-panel-layer"]');
}

/** The ✕ of the sheet on top (named after what it shows). */
function closeButton(page: Page, name: string) {
	return page.getByRole('button', { name: `Close ${name}` }).locator('visible=true');
}

test.describe('Explore list and sheets, wide', () => {
	test.use({ viewport: WIDE });

	test('the list has one card per business on the map', async ({ page }) => {
		await open(page);
		await expect.poll(async () => cards(page).count()).toBe(await pinCount(page));
		const card = cards(page).first();
		await expect(card.locator('h3')).not.toBeEmpty();
		// Line 3: rating, town and distance from the map's center.
		// (The parts sit in a row with a gap, so there may be no spaces around the "·".)
		await expect(card).toContainText(/★ \d\.\d.*·\s*.+, OR\s*·\s*[\d.]+ mi/);
	});

	test('a card opens the business on top of the list; sheets stack and close one at a time', async ({
		page
	}) => {
		await open(page);
		await page.locator('[data-slug="gathering-together-farm"]').click();
		await expect(page).toHaveURL(/\/@gathering-together-farm$/);
		await expect(sheets(page)).toHaveCount(1);
		await expect(sheets(page).first()).toHaveAttribute('aria-label', 'Gathering Together Farm');
		// Only the business and its activity are on the map now.
		await expect.poll(() => pinCount(page)).toBeGreaterThan(10);

		// A buyer opens on top; the farm's sheet stays underneath.
		await page.locator('[data-pin-key="business:coquine"]').locator('visible=true').click();
		await expect(page).toHaveURL(/\/@coquine$/);
		await expect(sheets(page)).toHaveCount(2);

		await closeButton(page, 'Coquine').click();
		await expect(page).toHaveURL(/\/@gathering-together-farm$/);
		await expect(sheets(page)).toHaveCount(1);

		await closeButton(page, 'Gathering Together Farm').click();
		await expect(page).toHaveURL(/\/$/);
		await expect(sheets(page)).toHaveCount(0);
		await expect(cards(page).first()).toBeVisible();
	});

	test("a market's sheet opens on top without changing the address; Back closes it", async ({
		page
	}) => {
		await open(page, '/@gathering-together-farm');
		await expect(sheets(page)).toHaveCount(1);
		await page
			.locator('[data-pin-key="location:psu-farmers-market"]')
			.locator('visible=true')
			.click();
		await expect(sheets(page)).toHaveCount(2);
		await expect(sheets(page).last()).toContainText('Sellers here');
		await expect(page).toHaveURL(/\/@gathering-together-farm$/);

		await page.goBack();
		await expect(sheets(page)).toHaveCount(1);
		await expect(page).toHaveURL(/\/@gathering-together-farm$/);
	});

	test('a business page opened from a link closes to the list', async ({ page }) => {
		await open(page, '/@gathering-together-farm');
		await expect(page).toHaveTitle(/Gathering Together Farm/);
		await closeButton(page, 'Gathering Together Farm').click();
		await expect(page).toHaveURL(/\/$/);
		await expect(sheets(page)).toHaveCount(0);
	});

	test('an address for no business is a 404', async ({ page }) => {
		const response = await page.goto('/@no-such-business');
		expect(response?.status()).toBe(404);
	});

	test('typing shows suggestions; Enter on a product filters the list', async ({ page }) => {
		await open(page);
		const everything = await cards(page).count();
		const box = page.getByRole('combobox', { name: 'Search' }).locator('visible=true');
		await box.pressSequentially('leek');
		const suggestion = page.locator('[data-slot="explore-search-suggestion"][data-kind="product"]');
		await expect(suggestion.first()).toContainText(/leeks/i);
		await box.press('Enter');
		await expect(page).toHaveURL(/\?q=Leeks$/);
		// Fewer businesses, but some: the ones on the map that have leeks.
		await expect.poll(async () => cards(page).count()).toBeLessThan(everything);
		expect(await cards(page).count()).toBeGreaterThan(0);
	});
});

test.describe('Explore sheets, narrow', () => {
	test.use({ viewport: NARROW });

	test('a business opens as a half-height sheet over the Explore sheet', async ({ page }) => {
		await open(page);
		await page.locator('[data-slot="side-panel"] aside > button[aria-expanded]').click();
		await page.locator('[data-slug="sunrise-organic-farm"]').click();
		await expect(sheets(page)).toHaveCount(1);
		await expect(sheets(page).first()).toHaveAttribute('data-height', 'middle');
		// The Explore sheet hides under it once it has slid in.
		await expect(page.locator('[data-slot="side-panel"] aside')).toHaveAttribute(
			'data-covered',
			'true'
		);
		await closeButton(page, 'Sunrise Organic Farm').click();
		await expect(sheets(page)).toHaveCount(0);
	});

	test('picking a business on the search screen opens it, and ✕ goes back to the list', async ({
		page
	}) => {
		await open(page);
		await page.getByRole('button', { name: 'Search', exact: true }).click();
		const dialog = page.getByRole('dialog', { name: 'Search' });
		await dialog.getByRole('combobox', { name: 'Search' }).pressSequentially('kiyo');
		await expect(
			dialog.locator('[data-slot="explore-search-suggestion"][data-kind="business"]').first()
		).toContainText(/kiyokawa/i);
		await dialog.getByRole('combobox', { name: 'Search' }).press('Enter');
		await expect(page).toHaveURL(/\/@kiyokawa-family-orchards$/);
		await expect(dialog).toBeHidden();

		await closeButton(page, 'Kiyokawa Family Orchards').click();
		await expect(page).toHaveURL(/\/$/);
		await expect(page).toHaveTitle(/^Explore/);
		await expect(sheets(page)).toHaveCount(0);
	});
});

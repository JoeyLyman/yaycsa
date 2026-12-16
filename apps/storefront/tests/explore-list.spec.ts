import { expect, test, type Page } from '@playwright/test';

/**
 * Explore's list, business sheets and search (design/explore.md, rounds 2 and 3):
 * - the list follows the map: one card per pin; small moves leave it alone, bigger ones load
 *   it again; its counted lines start with Offers, Sales, Purchases;
 * - a card opens the business's sheet (/@slug) on top of the list; a buyer inside it opens
 *   its own sheet on top; ✕ closes them one at a time, back to the list;
 * - a business's sheet shows when each pickup is open and its latest orders with each buyer;
 * - a market's sheet opens on top without changing the address, and Back closes it;
 * - searching a product filters the list; business suggestions are full cards; picking a
 *   business on the phone's search screen opens it, and ✕ goes back to the list.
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

/** The list's businesses in order, by slug, joined into one string. */
async function listOrder(page: Page) {
	const slugs = await cards(page).evaluateAll((all) =>
		all.map((card) => (card as HTMLElement).dataset.slug)
	);
	return slugs.join(',');
}

/** Drag the map with the mouse from one spot on the screen to another. */
async function dragMap(page: Page, from: [number, number], to: [number, number]) {
	await page.mouse.move(...from);
	await page.mouse.down();
	await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 5 });
	await page.mouse.move(...to, { steps: 5 });
	await page.mouse.up();
}

test.describe('Explore list and sheets, wide', () => {
	test.use({ viewport: WIDE });

	test('the list has one card per business on the map', async ({ page }) => {
		await open(page);
		await expect.poll(async () => cards(page).count()).toBe(await pinCount(page));
		const card = cards(page).first();
		await expect(card.locator('h3')).not.toBeEmpty();
		// Its town and distance from the map's center (beside the name), and its rating.
		// (The parts sit in a row with a gap, so there may be no spaces around the "·".)
		const kinds = card.locator('[data-slot="explore-results-kinds"]').first();
		await expect(kinds).toContainText(/, OR\s*·\s*[\d.]+ mi$/);
		// Its rating sits on its Sales or Purchases row (as a seller or a buyer), with no review
		// count (Joe, 2026-12-01).
		await expect(card.locator('[data-slot="explore-results-rating"]').first()).toHaveText(
			/^\s*★ \d\.\d\s*$/
		);
	});

	test('the kinds sit beside the name, as icons only when the words do not fit', async ({
		page
	}) => {
		await open(page);
		// The first kinds in a card is the one you see (a measuring copy follows it).
		const kindsOf = (slug: string) =>
			page
				.locator(`[data-slot="explore-results-card"][data-slug="${slug}"]`)
				.locator('[data-slot="explore-results-kinds"]')
				.first();
		// A long name with three kinds: icons only.
		await expect(kindsOf('gathering-together-farm')).toHaveAttribute('data-icons-only');
		// A short name with one kind: the word too, then the town and distance.
		await expect(kindsOf('midway-farms')).not.toHaveAttribute('data-icons-only');
		await expect(kindsOf('midway-farms')).toHaveText(/^\s*Farm\s*·\s*Albany, OR\s*·\s*[\d.]+ mi$/);
		// No rating line under the name: the seller rating is on the Sales row's title, and
		// "% avg to YAYCSA" is hidden until payments exist.
		const midway = page.locator('[data-slot="explore-results-card"][data-slug="midway-farms"]');
		const sales = midway.locator('[data-slot="explore-results-activity"]').first();
		await expect(sales.locator('[data-slot="explore-results-line"]')).toHaveText(/^Sales:/);
		await expect(sales.locator('[data-slot="explore-results-rating"]')).toHaveText(
			/^\s*★ \d\.\d\s*$/
		);
		await expect(midway).not.toContainText('avg to YAYCSA');
		// Its sideways rows scroll smoothly, without snapping.
		const snapping = await midway
			.locator('[data-slot="explore-results-photos"], ul')
			.evaluateAll((rows) => rows.map((row) => getComputedStyle(row).scrollSnapType));
		expect(snapping.every((type) => type === 'none')).toBe(true);
	});

	test('the counted lines start with Offers, Sales and Purchases', async ({ page }) => {
		await open(page);
		const farmLines = page
			.locator('[data-slug="gathering-together-farm"]')
			.locator('[data-slot="explore-results-line"]');
		// GTF sells and also buys (meat from neighboring farms, fruit from a distributor). Sales
		// and Purchases count orders by kind. Every count follows its word, without parentheses
		// (Joe, 2026-12-01). On-site (menu-only) offers count on their own (Joe, 2026-12-16).
		await expect(farmLines).toHaveText([
			/^Offers: pickup \d+ · delivery \d+ · on-site menu \d+$/,
			/^Sales: restaurants \d+ · stores \d+ · distributors \d+$/,
			/^Purchases: farms? \d+ · distributors? \d+$/
		]);
		const storeLines = page
			.locator('[data-slug="market-of-choice"]')
			.locator('[data-slot="explore-results-line"]');
		await expect(storeLines).toHaveText([/^Purchases: farms? \d+ · distributors? \d+$/]);

		// The Sales line's orders add up to the business page's Sales checkboxes for businesses
		// (people are counted on their own, only on the page).
		const total = (text: string) =>
			[...text.matchAll(/(\d+)/g)].reduce((sum, match) => sum + Number(match[1]), 0);
		const salesTotal = total((await farmLines.nth(1).textContent()) ?? '');
		await open(page, '/@gathering-together-farm');
		const sheet = sheets(page).last();
		await sheet.getByRole('tab', { name: 'Sales' }).click();
		// The checkboxes sit in the page's header, under its tabs.
		const boxes = sheet.locator('[data-slot="checkbox-row"] label');
		await expect(boxes.first()).toBeVisible();
		const boxTexts = await boxes.allTextContents();
		expect(total(boxTexts.filter((text) => !/People/.test(text)).join(' '))).toBe(salesTotal);
	});

	test('the Offers row has a mini card per pickup and delivery', async ({ page }) => {
		await open(page);
		const offers = page
			.locator('[data-slot="explore-results-card"][data-slug="gathering-together-farm"]')
			.getByRole('list', { name: 'Offers: Gathering Together Farm' });
		await expect(offers.getByRole('listitem').first()).toContainText('Farm pickup');
		await expect(
			offers.getByRole('listitem').filter({ hasText: 'Portland delivery (Wed)' })
		).toContainText('order by Mon 5pm');
		// The farm stand and restaurant are on-site only: "On-site menu", not "Pickup".
		await expect(offers.getByRole('listitem').first()).toContainText(/^\s*On-site menu/);
		await expect(
			offers.getByRole('listitem').filter({ hasText: 'PSU market pickup' })
		).toContainText(/^\s*Pickup/);
	});

	test('small map moves leave the list alone; bigger ones load it again', async ({ page }) => {
		await open(page);
		const before = await listOrder(page);
		// The map you can see is right of the panel (x > ~660).
		await dragMap(page, [1000, 400], [1060, 440]);
		await page.waitForTimeout(1500);
		expect(await listOrder(page)).toBe(before);

		await dragMap(page, [700, 150], [1200, 650]);
		await expect.poll(() => listOrder(page), { timeout: 10_000 }).not.toBe(before);
	});

	test("a business's sheet shows when each pickup is open, and its latest orders", async ({
		page
	}) => {
		await open(page, '/@gathering-together-farm');
		const sheet = sheets(page).last();
		// The tabs are words, capitalized (their counts are in each tab's checkboxes), with a
		// More menu beside them.
		await expect(sheet.getByRole('tab')).toHaveText(['Offers', 'Sales', 'Purchases', 'Photos']);
		await expect(sheet.getByRole('button', { name: 'More' })).toBeVisible();
		await expect(sheet.locator('[data-slot="checkbox-row"] label').first()).toHaveText(
			/^\s*Order pickup\s*\d+\s*$/
		);
		// It opens on the Offers tab: pickups and deliveries.
		await expect(sheet.getByRole('tab', { name: 'Offers' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(sheet.locator('[data-pin-key="location:beaverton-farmers-market"]')).toContainText(
			'Saturdays 9am – 3pm · Jun 13 – Nov 21 ’26'
		);
		// Deliveries are cards that say when to order by.
		await expect(
			sheet.locator('[data-slot="explore-sheets-offer-card"][data-kind="delivery"]').first()
		).toContainText('order by Mon 5pm');
		// Each buyer has a row of its latest orders: a day, then what was in it.
		await sheet.getByRole('tab', { name: 'Sales' }).click();
		const orders = sheet.getByRole('list', { name: 'Recent orders: Coquine' });
		await expect(orders.getByRole('listitem').first()).toHaveText(
			/^\s*[A-Z][a-z]{2} \d{1,2}\s*’\d{2}(\s*\d+ (lb|ct|dz|gal) [a-z ]+)+$/
		);
		// An order of more than 6 products runs into columns instead of growing taller.
		const columns = await sheet
			.locator('[data-slot="explore-results-orders"] li > div')
			.evaluateAll((lists) =>
				lists
					.filter((list) => list.children.length > 6)
					.map((list) => getComputedStyle(list).display)
			);
		expect(columns.length).toBeGreaterThan(0);
		expect(new Set(columns)).toEqual(new Set(['grid']));
	});

	test("the list's cards end with their sales and purchases, naming the other business", async ({
		page
	}) => {
		await open(page);
		const farm = page.locator(
			'[data-slot="explore-results-card"][data-slug="gathering-together-farm"]'
		);
		const sales = farm.locator('[data-slot="explore-results-activity"]').first();
		await expect(sales.locator('[data-slot="explore-results-line"]')).toHaveText(
			/^Sales: restaurants \d+/
		);
		// Each order names its buyer, then its day.
		await expect(
			sales
				.getByRole('list', { name: 'Recent sales: Gathering Together Farm' })
				.getByRole('listitem')
				.first()
		).toHaveText(/^[A-Z].+[A-Z][a-z]{2} \d{1,2}/);
		const store = page.locator('[data-slot="explore-results-card"][data-slug="market-of-choice"]');
		await expect(
			store.getByRole('list', { name: 'Recent purchases: Market of Choice' })
		).toBeVisible();
	});

	test("a business's sales and purchases are lists of full cards, grouped by kind", async ({
		page
	}) => {
		await open(page, '/@gathering-together-farm');
		const farm = sheets(page).last();
		await farm.getByRole('tab', { name: 'Sales' }).click();
		// No title under the tab (its name says it), only a line over each group: the kind, then
		// its sales and the rating that kind gave. Farms, restaurants, stores, distributors.
		const sales = farm.getByRole('tabpanel');
		const salesLines = sales.locator('[data-slot="explore-sheets-group-line"]');
		await expect(salesLines.filter({ hasText: 'Restaurants' })).toHaveText(
			/^\s*Restaurants\s*\d+ sales · ★ \d\.\d\s*$/
		);
		const kinds = await salesLines.evaluateAll((lines) =>
			lines.map((line) => line.firstElementChild?.textContent?.trim() ?? '')
		);
		expect(kinds).toEqual(
			['Farms', 'Restaurants', 'Stores', 'Distributors', 'People'].filter((kind) =>
				kinds.includes(kind)
			)
		);
		await expect(sales.locator('[data-slug="coquine"]')).toContainText('Coquine');
		await expect(sales.getByText('Purchases from Gathering Together Farm:').first()).toBeVisible();

		// A store with no offers opens on its Sales: the people who shop there (Joe, 2026-12-16).
		await open(page, '/@market-of-choice');
		const store = sheets(page).last();
		await expect(store.getByRole('tab', { name: 'Sales' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await store.getByRole('tab', { name: 'Purchases' }).click();
		const purchases = store.getByRole('tabpanel');
		await expect(
			purchases.locator('[data-slot="explore-sheets-group-line"]').filter({ hasText: 'Farms' })
		).toHaveText(/^\s*Farms\s*\d+ purchases( · ★ \d\.\d)?\s*$/);
		await expect(purchases.getByText('Sales to Market of Choice:').first()).toBeVisible();
		await expect(purchases.locator('[data-slug="gathering-together-farm"]')).toBeVisible();
		// Cards in these lists show only the orders between the two: no Offers, no ratings.
		await expect(
			purchases
				.locator('[data-slug="gathering-together-farm"]')
				.locator('[data-slot="explore-results-offers"], [data-slot="explore-results-rating"]')
		).toHaveCount(0);
		await expect(
			purchases.getByRole('list', { name: 'Recent purchases: Gathering Together Farm' })
		).toBeVisible();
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

		// A buyer's card (Sales tab) opens it on top; the farm's sheet stays underneath.
		await sheets(page).last().getByRole('tab', { name: 'Sales' }).click();
		await sheets(page).last().locator('[data-slug="coquine"]').click();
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
		// A pickup's "N sellers offer pickup here" opens the market, with the other sellers.
		await page
			.locator('[data-pin-key="location:psu-farmers-market"]')
			.locator('visible=true')
			.getByRole('button', { name: /^\d+ sellers offer pickup here$/ })
			.click();
		await expect(sheets(page)).toHaveCount(2);
		await expect(sheets(page).last()).toContainText('Sellers here');
		await expect(page).toHaveURL(/\/@gathering-together-farm$/);

		await page.goBack();
		await expect(sheets(page)).toHaveCount(1);
		await expect(page).toHaveURL(/\/@gathering-together-farm$/);
	});

	test('offer cards say pickup or delivery and end in a button for ordering or the menu', async ({
		page
	}) => {
		await open(page, '/@gathering-together-farm');
		const sheet = sheets(page).last();
		const offerCards = sheet.locator('[data-slot="explore-sheets-offer-card"]');
		await expect(offerCards.first()).toBeVisible();
		// No "Pickup" / "Delivery" group labels: each card's second line says which it is.
		const beaverton = offerCards.filter({ hasText: 'Beaverton market pickup' });
		await expect(beaverton).toContainText(/pickup\s*Saturdays 9am – 3pm/i);
		await expect(
			offerCards.filter({ hasText: 'Portland delivery (Wed)' }).getByRole('button')
		).toHaveText('Order delivery');
		await expect(beaverton.getByRole('button', { name: 'Order pickup' })).toBeVisible();
		// The farm stand and restaurant can't be ordered online: it's on-site, with a menu, and
		// its line says when it's open.
		const farmPickup = offerCards.filter({ hasText: 'Farm pickup' });
		await expect(farmPickup.getByRole('button', { name: 'On-site menu' })).toBeVisible();
		await expect(farmPickup).toContainText(/open\s*Tue – Sat 10am – 5pm/i);

		// The tab's checkboxes: unticking "order delivery" leaves only the pickups.
		const deliveries = sheet.locator(
			'[data-slot="explore-sheets-offer-card"][data-kind="delivery"]'
		);
		await expect(deliveries).not.toHaveCount(0);
		await sheet.getByRole('checkbox', { name: 'Order delivery' }).click();
		await expect(deliveries).toHaveCount(0);
		await expect(beaverton).toBeVisible();
		await sheet.getByRole('checkbox', { name: 'Order delivery' }).click();
		await expect(deliveries).not.toHaveCount(0);
		// Unticking "on-site menu" hides the menu-only offers, not the ones to order.
		await sheet.getByRole('checkbox', { name: 'On-site menu' }).click();
		await expect(farmPickup).toHaveCount(0);
		await expect(beaverton).toBeVisible();
	});

	test("a business page's name keeps its capitals and its tabs stick while it scrolls", async ({
		page
	}) => {
		await open(page, '/@del-alma');
		const sheet = sheets(page).last();
		// The name is a button (it centers the map), and buttons lowercase on their own.
		await expect(sheet.getByRole('button', { name: /^Del Alma:/ })).toHaveCSS(
			'text-transform',
			'none'
		);

		await open(page, '/@gathering-together-farm');
		const farm = sheets(page).last();
		const bar = farm.locator('[data-slot="explore-sheets-business-tabs"]');
		await expect(bar).not.toHaveAttribute('data-stuck');
		await farm
			.locator('[data-slot="side-panel-layer-content"]')
			.evaluate((content) => (content.scrollTop = 1500));
		await expect(bar).toHaveAttribute('data-stuck');
		await expect(farm.getByRole('tab', { name: 'Offers' })).toBeInViewport();
		await farm.getByRole('tab', { name: 'Sales' }).click();
		await expect(farm.getByRole('tab', { name: 'Sales' })).toHaveAttribute('aria-selected', 'true');
	});

	test("a business page opens on its cover, with people's reviews, Photos and About", async ({
		page
	}) => {
		await open(page, '/@del-alma');
		const sheet = sheets(page).last();
		// Its first photo is the cover, with its logo; the title row shows its name only once
		// the cover has scrolled up under it.
		await expect(sheet.locator('[data-layer-cover]')).toBeVisible();
		await expect(sheet.locator('[data-slot="explore-sheets-business-logo"]')).toBeVisible();
		const title = sheet.getByRole('heading', { level: 2 });
		await expect(title).toHaveCSS('opacity', '0');
		await sheet
			.locator('[data-slot="side-panel-layer-content"]')
			.evaluate((content) => (content.scrollTop = 600));
		await expect(title).toHaveCSS('opacity', '1');

		// A restaurant's Sales are people: review cards under a People line, with a box.
		await sheet.getByRole('tab', { name: 'Sales' }).click();
		const panel = sheet.getByRole('tabpanel');
		await expect(sheet.getByRole('checkbox', { name: 'People' })).toBeChecked();
		await expect(
			panel.locator('[data-slot="explore-sheets-group-line"]').filter({ hasText: 'People' })
		).toHaveText(/^\s*People\s*\d+ sales · ★ \d\.\d\s*$/);
		const review = panel.locator('[data-slot="explore-sheets-person-card"]').first();
		await expect(review).toContainText(/^\s*[A-Z][a-z]+ [A-Z]\.\s*[A-Z][a-z]{2} \d{1,2} ’\d{2}/);
		await expect(review).toContainText(/★+☆*\s*·\s*\d+\s+purchases?/);

		// Photos: its own and people's, in a grid.
		await sheet.getByRole('tab', { name: 'Photos' }).click();
		await expect(
			sheet.locator('[data-slot="explore-sheets-business-photos"] img').first()
		).toBeVisible();

		// More ▾ → About: what it is, its address and website, with More shown as the tab.
		await sheet.getByRole('button', { name: 'More' }).click();
		await page.getByRole('menuitem', { name: 'About' }).click();
		await expect(sheet.locator('[data-slot="explore-sheets-business-about"]')).toContainText(
			'Corvallis, OR'
		);
		await expect(sheet.getByRole('button', { name: 'More' })).toHaveAttribute('data-active');
	});

	test("a business page's Sales tab can hide kinds of buyer, cards and pins", async ({ page }) => {
		await open(page, '/@gathering-together-farm');
		const sheet = sheets(page).last();
		await sheet.getByRole('tab', { name: 'Sales' }).click();
		await expect.poll(() => pinCount(page)).toBeGreaterThan(10);
		const allPins = await pinCount(page);
		// Coquine is a restaurant: unticking restaurants hides it and the restaurants' pins,
		// and ticking brings them back.
		await expect(sheet.locator('[data-slug="coquine"]')).toBeVisible();
		await sheet.getByRole('checkbox', { name: 'Restaurants' }).click();
		await expect(sheet.locator('[data-slug="coquine"]')).toHaveCount(0);
		await expect.poll(() => pinCount(page)).toBeLessThan(allPins);
		await sheet.getByRole('checkbox', { name: 'Restaurants' }).click();
		await expect(sheet.locator('[data-slug="coquine"]')).toBeVisible();
		await expect.poll(() => pinCount(page)).toBe(allPins);
	});

	test("an offer's card opens its sheet on top and moves the map to the pickup", async ({
		page
	}) => {
		await open(page, '/@gathering-together-farm');
		const beaverton = sheets(page)
			.last()
			.locator('[data-slot="explore-sheets-offer-card"]')
			.filter({ hasText: 'Beaverton market pickup' });
		// A click on the card (not its button) opens the offer, not the market.
		await beaverton.locator('h3').click();
		await expect(sheets(page)).toHaveCount(2);
		await expect(sheets(page).last()).toHaveAttribute('aria-label', 'Beaverton market pickup');
		await expect(sheets(page).last()).toContainText('The order sheet goes here');
		await expect(page).toHaveURL(/\/@gathering-together-farm$/);
		// Only the pickup's place and the farm are on the map.
		await expect.poll(() => pinCount(page)).toBe(2);

		await closeButton(page, 'Beaverton market pickup').click();
		await expect(sheets(page)).toHaveCount(1);

		// A menu-only (on-site only) offer's button opens its menu.
		await sheets(page)
			.last()
			.locator('[data-slot="explore-sheets-offer-card"]')
			.filter({ hasText: 'Farm pickup' })
			.getByRole('button', { name: 'On-site menu' })
			.click();
		await expect(sheets(page)).toHaveCount(2);
		await expect(sheets(page).last()).toContainText('The menu goes here');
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

	test('business suggestions are full cards, the first one highlighted', async ({ page }) => {
		await open(page);
		const box = page.getByRole('combobox', { name: 'Search' }).locator('visible=true');
		await box.pressSequentially('farm');
		const businesses = page.locator(
			'[data-slot="explore-search-suggestion"][data-kind="business"]'
		);
		await expect(businesses.first().locator('h3')).not.toBeEmpty();
		await expect(businesses.first()).toContainText('Offers:');
		await expect(businesses.first()).toHaveAttribute('aria-selected', 'true');
	});

	test('market suggestions are cards too', async ({ page }) => {
		await open(page);
		const box = page.getByRole('combobox', { name: 'Search' }).locator('visible=true');
		await box.pressSequentially('psu');
		const market = page
			.locator('[data-slot="explore-search-suggestion"][data-kind="location"]')
			.first();
		await expect(market.locator('h3')).toHaveText('PSU Farmers Market');
		await expect(market).toContainText(/\d+ sellers offer pickup here/);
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
		// At full height it reaches the top of the screen, over the search bar.
		await sheets(page)
			.first()
			.getByRole('button', { name: /make taller/ })
			.click();
		await expect(sheets(page).first()).toHaveAttribute('data-height', 'full');
		await expect
			.poll(() =>
				sheets(page)
					.first()
					.locator(':scope > div')
					.evaluate((sheet) => Math.round(sheet.getBoundingClientRect().top))
			)
			.toBe(0);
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

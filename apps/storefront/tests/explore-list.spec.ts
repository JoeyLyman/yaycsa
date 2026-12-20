import { expect, test, type Page } from '@playwright/test';

/**
 * Explore's list, business sheets and search (design/explore.md, rounds 2 and 3):
 * - the list follows the map: one card per pin; small moves leave it alone, bigger ones load
 *   it again; its counted lines start with Offers, Sales, Purchases;
 * - a card opens the business's sheet (/@slug) on top of the list; a buyer inside it opens
 *   its own sheet on top; ✕ closes them one at a time, back to the list;
 * - a business's sheet shows its offers, one card each however many ways it can be had, and
 *   its latest orders with each buyer; an offer's own sheet lists the ways, to pick one;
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
		// Each kind's icon is in its kind's color, the same as its pin (Joe, 2026-12-16).
		await expect(kindsOf('midway-farms').locator('svg')).toHaveClass(/text-kind-farm/);
		await expect(kindsOf('gathering-together-farm').locator('svg')).toHaveClass([
			/text-kind-farm/,
			/text-kind-restaurant/,
			/text-kind-store/
		]);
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
		// (Joe, 2026-12-01). Offers are counted by how they can be had, delivery first, then
		// pickup, then on-site (menu-only), like its page's checkboxes (Joe, 2026-12-16).
		await expect(farmLines).toHaveText([
			/^Offers: delivery \d+ · pickup \d+ · on-site menu \d+$/,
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

	test('the Offers row has a mini card per offer, saying how it can be had', async ({ page }) => {
		await open(page);
		const offers = page
			.locator('[data-slot="explore-results-card"][data-slug="gathering-together-farm"]')
			.getByRole('list', { name: 'Offers: Gathering Together Farm' });
		// One mini card per offer, not per way to get it (Joe, 2026-12-16).
		await expect(offers.getByRole('listitem')).toHaveCount(3);
		await expect(
			offers.getByRole('listitem').filter({ hasText: 'Wholesale fresh sheet' })
		).toHaveText(/^\s*Wholesale fresh sheet\s*Delivery\s*3\s*Pickup\s*3\s*$/);
		await expect(offers.getByRole('listitem').filter({ hasText: 'CSA share' })).toHaveText(
			/^\s*CSA share\s*Pickup\s*8\s*$/
		);
		// The farm stand and market booths are on-site only: "On-site menu", not "Pickup".
		await expect(
			offers.getByRole('listitem').filter({ hasText: 'Farm stand and market booths' })
		).toHaveText(/^\s*Farm stand and market booths\s*On-site menu\s*3\s*$/);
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

	test("a business's sheet shows its offers and its latest orders with each buyer", async ({
		page
	}) => {
		await open(page, '/@gathering-together-farm');
		const sheet = sheets(page).last();
		// The tabs are words, capitalized, each with its total under it (Joe, 2026-12-20: its
		// boxes' counts added up; Offers counts each offer once), with a More menu beside them:
		// three dots, the word only for screen readers.
		await expect(sheet.getByRole('tab')).toHaveText([
			/^\s*Offers\s*3\s*$/,
			/^\s*Sales\s*\d+\s*$/,
			/^\s*Purchases\s*\d+\s*$/,
			/^\s*Photos\s*\d+\s*$/
		]);
		const salesCount = Number(
			await sheet
				.getByRole('tab', { name: 'Sales' })
				.locator('[data-slot="primary-tabs-count"]')
				.textContent()
		);
		const more = sheet.getByRole('button', { name: 'More' });
		await expect(more).toBeVisible();
		await expect(more.locator('svg')).toBeVisible();
		await expect(more.getByText('More')).toHaveClass(/sr-only/);
		// The checkboxes: "All" (Joe, 2026-12-20), then delivery, pickup, on-site, each counting
		// its offers, its count one more space after its word.
		const boxes = sheet.locator('[data-slot="checkbox-row"] label');
		await expect(boxes).toHaveText([
			/^\s*All\s*$/,
			/^\s*Order delivery\s*1\s*$/,
			/^\s*Order pickup\s*2\s*$/,
			/^\s*On-site menu\s*1\s*$/
		]);
		await expect(boxes.nth(1).locator('span span')).toHaveClass(/ms-1/);
		// It opens on the Offers tab: one card per offer.
		await expect(sheet.getByRole('tab', { name: 'Offers' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(sheet.locator('[data-slot="explore-sheets-offer-card"] h3')).toHaveText([
			'Wholesale fresh sheet',
			'CSA share',
			'Farm stand and market booths'
		]);
		// The Sales tab's total is its boxes' counts added up.
		await sheet.getByRole('tab', { name: 'Sales' }).click();
		const saleBoxCounts = await sheet
			.locator('[data-slot="checkbox-row"] label span span')
			.allTextContents();
		expect(saleBoxCounts.reduce((sum, count) => sum + Number(count), 0)).toBe(salesCount);
		// Each buyer has a row of its latest orders: a day, then what was in it.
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
		// Each line but the first has more room over it than the cards have between them
		// (Joe, 2026-12-19).
		await expect(salesLines.first()).toHaveCSS('margin-top', '0px');
		await expect(salesLines.nth(1)).toHaveCSS('margin-top', '16px');
		await expect(sales.locator('[data-slug="coquine"]')).toContainText('Coquine');
		// Each card's title says how many orders there are between the two in all (Joe,
		// 2026-12-18), at least as many as its row of latest ones, as this farm's sales to the
		// card's business (2026-12-19).
		const coquineTitle = sales
			.locator('[data-slug="coquine"] [data-slot="explore-results-dealings"] > p')
			.first();
		await expect(coquineTitle).toHaveText(/^\s*\d+\s+sales?\s+to\s+Coquine:\s*$/);
		const coquineCount = Number((await coquineTitle.textContent())?.match(/\d+/)?.[0]);
		const coquineRecent = await sales
			.getByRole('list', { name: 'Recent orders: Coquine' })
			.getByRole('listitem')
			.count();
		expect(coquineCount).toBeGreaterThanOrEqual(coquineRecent);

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
		await expect(
			purchases
				.locator('[data-slug="gathering-together-farm"] [data-slot="explore-results-dealings"] > p')
				.first()
		).toHaveText(/^\s*\d+\s+purchases?\s+from\s+Gathering Together Farm:\s*$/);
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
		// Only the business and its Offers tab's places are on the map now.
		await expect.poll(() => pinCount(page)).toBeGreaterThan(1);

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

	test('a sheet lies over the sidebar and the panel, 41rem from the left edge; Escape closes it', async ({
		page
	}) => {
		await open(page);
		const panel = page.locator('[data-slot="side-panel"]');
		const sidebar = page.locator('[data-slot="sidebar-container"]');
		/** The sheet's left edge and width once it has slid in, in px. */
		const sheetBox = async () => {
			const box = await sheets(page).first().boundingBox();
			return box ? { x: Math.round(box.x), width: Math.round(box.width) } : null;
		};
		// 41rem = the sidebar's 13rem + the panel's 28rem (Joe, 2026-12-19).
		const wide = { x: 0, width: 41 * 16 };

		await page.locator('[data-slug="gathering-together-farm"]').click();
		await expect(sheets(page)).toHaveCount(1);
		await expect.poll(sheetBox).toEqual(wide);
		// The sidebar and the list hide under it, once it has slid over them.
		await expect(sidebar).toHaveCSS('visibility', 'hidden');
		await expect(panel.locator('aside')).toHaveCSS('visibility', 'hidden');
		await expect(panel).toHaveAttribute('data-state', 'open');

		// Escape closes it (the focus is still on the card under it), and both show again.
		await page.keyboard.press('Escape');
		await expect(page).toHaveURL(/\/$/);
		await expect(sheets(page)).toHaveCount(0);
		await expect(sidebar).toHaveCSS('visibility', 'visible');
		await expect(cards(page).first()).toBeVisible();

		// With the panel closed, a sheet still opens at the same place and size, and the panel
		// stays closed under it and after it (Forward opens it the way a pin does).
		await page.getByRole('link', { name: 'Explore', exact: true }).click();
		await expect(panel).toHaveAttribute('data-state', 'closed');
		await page.goForward();
		await expect(sheets(page)).toHaveCount(1);
		await expect.poll(sheetBox).toEqual(wide);
		await expect(panel).toHaveAttribute('data-state', 'closed');
		await closeButton(page, 'Gathering Together Farm').click();
		await expect(sheets(page)).toHaveCount(0);
		await expect(panel).toHaveAttribute('data-state', 'closed');
		await expect(sidebar).toHaveCSS('visibility', 'visible');
	});

	test('Escape in a menu on a sheet closes the menu, not the sheet', async ({ page }) => {
		await open(page, '/@gathering-together-farm');
		await expect(sheets(page)).toHaveCount(1);
		await sheets(page).last().getByRole('button', { name: 'More' }).click();
		const menu = page.getByRole('menu');
		await expect(menu).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(menu).toHaveCount(0);
		await expect(sheets(page)).toHaveCount(1);
	});

	test("a market's sheet opens on top without changing the address; Back closes it", async ({
		page
	}) => {
		await open(page, '/@gathering-together-farm');
		await expect(sheets(page)).toHaveCount(1);
		// An offer's pickup names its place: the name opens the market, with the other sellers.
		await sheets(page)
			.last()
			.locator('[data-slot="explore-sheets-offer-card"]')
			.filter({ hasText: 'Wholesale fresh sheet' })
			.getByRole('button')
			.click();
		await expect(sheets(page)).toHaveCount(2);
		await sheets(page)
			.last()
			.locator('[data-pin-key="location:psu-farmers-market"]')
			.getByRole('button', { name: 'PSU Farmers Market' })
			.click();
		await expect(sheets(page)).toHaveCount(3);
		await expect(sheets(page).last()).toContainText('Sellers here');
		await expect(page).toHaveURL(/\/@gathering-together-farm$/);

		await page.goBack();
		await expect(sheets(page)).toHaveCount(2);
		await expect(page).toHaveURL(/\/@gathering-together-farm$/);
	});

	test('an offer is one card however many ways it can be had, with one button', async ({
		page
	}) => {
		await open(page, '/@gathering-together-farm');
		const sheet = sheets(page).last();
		const offerCards = sheet.locator('[data-slot="explore-sheets-offer-card"]');
		await expect(offerCards).toHaveCount(3);
		// A line for each kind of way, delivery first; several ways are counted, with their
		// days and towns.
		const wholesale = offerCards.filter({ hasText: 'Wholesale fresh sheet' });
		await expect(wholesale.locator('[data-way]')).toHaveText([
			/^\s*3 deliveries ·\s*Tue – Thu · Portland, Corvallis and Albany\s*$/,
			/^\s*3 pickups ·\s*Saturdays · Portland, Corvallis, Beaverton\s*$/
		]);
		const csa = offerCards.filter({ hasText: 'CSA share' });
		await expect(csa.locator('[data-way]')).toHaveText([/^\s*8 pickups ·\s*Tue – Thu · /]);
		const stand = offerCards.filter({ hasText: 'Farm stand and market booths' });
		await expect(stand.locator('[data-way]')).toHaveText([
			/^\s*On-site at 3 places ·\s*Tue – Sun · Philomath, Newport, Portland\s*$/
		]);
		// One button says how the offer can be had, in its first kind's color: gold when it
		// can be delivered, else the primary amber for pickup, else brown (on-site only).
		const buttonColor = (card: typeof wholesale) =>
			card.getByRole('button').evaluate((button) => getComputedStyle(button).backgroundColor);
		const themeColor = (variable: string) =>
			page.evaluate((name) => {
				const probe = document.createElement('span');
				probe.style.backgroundColor = `var(${name})`;
				document.body.append(probe);
				const color = getComputedStyle(probe).backgroundColor;
				probe.remove();
				return color;
			}, variable);
		await expect(wholesale.getByRole('button')).toHaveText('Order for delivery or pickup');
		expect(await buttonColor(wholesale)).toBe(await themeColor('--delivery'));
		await expect(csa.getByRole('button')).toHaveText('Order for pickup');
		expect(await buttonColor(csa)).toBe(await themeColor('--primary'));
		await expect(stand.getByRole('button')).toHaveText('See on-site menu');
		expect(await buttonColor(stand)).toBe(await themeColor('--on-site'));
		// Each way's icon is in its kind's color too, not the text's (Joe, 2026-12-19).
		const iconColor = (card: typeof wholesale, way: string) =>
			card.locator(`[data-way="${way}"] svg`).evaluate((icon) => getComputedStyle(icon).color);
		expect(await iconColor(wholesale, 'order-delivery')).toBe(await themeColor('--delivery'));
		expect(await iconColor(wholesale, 'order-pickup')).toBe(await themeColor('--primary'));
		expect(await iconColor(stand, 'on-site')).toBe(await themeColor('--on-site-icon'));

		// The tab's checkboxes: an offer shows while any way it can be had is ticked. Without
		// "order delivery" the fresh sheet stays (it can be picked up); without "order pickup"
		// too, it goes, and so does the CSA share.
		await sheet.getByRole('checkbox', { name: 'Order delivery' }).click();
		await expect(wholesale).toBeVisible();
		await sheet.getByRole('checkbox', { name: 'Order pickup' }).click();
		await expect(wholesale).toHaveCount(0);
		await expect(csa).toHaveCount(0);
		await expect(stand).toBeVisible();
		await sheet.getByRole('checkbox', { name: 'Order delivery' }).click();
		await expect(wholesale).toBeVisible();
		// The pins follow each way's own kind: the fresh sheet's card is back, but its pickups'
		// markets stay off the map until "order pickup" is ticked again.
		const withoutPickups = await pinCount(page);
		await sheet.getByRole('checkbox', { name: 'Order pickup' }).click();
		await expect(csa).toBeVisible();
		await expect.poll(() => pinCount(page)).toBeGreaterThan(withoutPickups);
		// Unticking "on-site menu" hides the on-site offer, not the ones to order.
		await sheet.getByRole('checkbox', { name: 'On-site menu' }).click();
		await expect(stand).toHaveCount(0);
		await expect(wholesale).toBeVisible();

		// An offer that can be had all three ways says so; one way of a kind says when, its
		// order deadline and where.
		await open(page, '/@kiyokawa-family-orchards');
		const orchard = sheets(page).last().locator('[data-slot="explore-sheets-offer-card"]');
		await expect(orchard.getByRole('button')).toHaveText(
			'Order for delivery, pickup, or see on-site menu'
		);
		await expect(orchard.locator('[data-way="order-pickup"]')).toHaveText(
			/^\s*Pickup\s*Saturdays 8:30am – 2pm · order by Thu 5pm · Portland, OR\s*$/
		);
	});

	test("a business page's name keeps its capitals; its tabs and checkboxes stick while it scrolls", async ({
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
		await farm.getByRole('tab', { name: 'Sales' }).click();
		// The header (tabs, the tab's checkboxes) ends in a divider, stuck or not.
		const bar = farm.locator('[data-slot="explore-sheets-business-tabs"]');
		await expect(bar).not.toHaveAttribute('data-stuck');
		await expect(bar).toHaveCSS('border-bottom-width', '1px');
		await farm
			.locator('[data-slot="side-panel-layer-content"]')
			.evaluate((content) => (content.scrollTop = 1500));
		await expect(bar).toHaveAttribute('data-stuck');
		await expect(farm.getByRole('tab', { name: 'Offers' })).toBeInViewport();
		await expect(farm.getByRole('checkbox', { name: 'Restaurants' })).toBeInViewport();
		// Stuck, the tabs touch the title row, whose own room under the name is the room over
		// them; the room under them (to the checkboxes, and on to the divider) is about the same.
		const gaps = await farm.evaluate((layer) => {
			const box = (selector: string) => layer.querySelector(selector)!.getBoundingClientRect();
			const title = box('[data-slot="pane-header"]');
			const tabs = box('[data-slot="tabs-list"]');
			const boxes = box('[data-slot="checkbox-row"]');
			const header = box('[data-slot="explore-sheets-business-tabs"]');
			return {
				overTabs: tabs.top - title.bottom,
				underTabs: boxes.top - tabs.bottom,
				underBoxes: header.bottom - boxes.bottom
			};
		});
		expect(gaps.overTabs).toBe(0);
		expect(Math.abs(gaps.underTabs - gaps.underBoxes)).toBeLessThanOrEqual(1);
		await farm.getByRole('tab', { name: 'Purchases' }).click();
		await expect(farm.getByRole('tab', { name: 'Purchases' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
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
		// The logo sits wholly on the photo, in its bottom left corner (Joe, 2026-12-16).
		const photo = (await sheet.locator('[data-layer-cover]').boundingBox())!;
		const logo = (await sheet.locator('[data-slot="explore-sheets-business-logo"]').boundingBox())!;
		expect(logo.y).toBeGreaterThan(photo.y);
		expect(logo.y + logo.height).toBeLessThan(photo.y + photo.height);
		expect(logo.width).toBe(40);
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
		// Each kind's box is in its kind's color, like its pins (Joe, 2026-12-16).
		await expect(sheet.getByRole('checkbox', { name: 'People' })).toHaveClass(/bg-kind-place/);
		// A kind it never sold to still has its box: 0, unticked and disabled (Joe, 2026-12-18).
		const restaurants = sheet.getByRole('checkbox', { name: 'Restaurants' });
		await expect(restaurants).toBeDisabled();
		await expect(restaurants).not.toBeChecked();
		await expect(sheet.locator('[data-slot="checkbox-row"] label')).toHaveText([
			/^\s*All\s*$/,
			/^\s*Farms\s*0\s*$/,
			/^\s*Restaurants\s*0\s*$/,
			/^\s*Stores\s*0\s*$/,
			/^\s*Distributors\s*0\s*$/,
			/^\s*People\s*\d+\s*$/
		]);
		// The boxes are one line, wider than the panel: it scrolls sideways only (Joe, 2026-12-19).
		const boxRow = sheet.locator('[data-slot="checkbox-row"] > div');
		await expect(boxRow).toHaveCSS('overflow-x', 'auto');
		await expect(boxRow).toHaveCSS('overflow-y', 'hidden');
		// Over each group, its name and numbers, big, with its icon in a circle of its color
		// (Joe, 2026-12-19).
		const peopleLine = panel
			.locator('[data-slot="explore-sheets-group-line"]')
			.filter({ hasText: 'People' });
		await expect(peopleLine).toHaveText(/^\s*People\s*\d+ sales · ★ \d\.\d\s*$/);
		await expect(peopleLine).toHaveCSS('font-size', '16px');
		await expect(peopleLine.locator('> span').first()).toHaveCSS('font-size', '18px');
		await expect(peopleLine.locator('svg')).toBeVisible();
		const review = panel.locator('[data-slot="explore-sheets-person-card"]').first();
		await expect(review).toContainText(/^\s*[A-Z][a-z]+ [A-Z]\.\s*[A-Z][a-z]{2} \d{1,2} ’\d{2}/);
		await expect(review).toContainText(/★+☆*\s*·\s*\d+\s+purchases?/);

		// Photos: a grid, under checkboxes for where the photos come from, each with its count
		// (Joe, 2026-12-16; short names, 2026-12-18). It has no offers, so that box is 0,
		// unticked and disabled. Unticking them all leaves nothing to show.
		await sheet.getByRole('tab', { name: 'Photos' }).click();
		const photos = sheet.locator('[data-slot="explore-sheets-business-photos"] img');
		await expect(photos.first()).toBeVisible();
		const photoBoxes = sheet.locator('[data-slot="checkbox-row"] label');
		await expect(photoBoxes).toHaveText([
			/^\s*All\s*$/,
			/^\s*Business\s*\d+\s*$/,
			/^\s*Offers\s*0\s*$/,
			/^\s*Reviews\s*\d+\s*$/,
			/^\s*Wholesale reviews\s*\d+\s*$/
		]);
		// "reviews" is also in "wholesale reviews", so each box is found by how its name starts.
		const photoBox = (name: RegExp) => sheet.getByRole('checkbox', { name });
		await expect(photoBox(/^offers/i)).toBeDisabled();
		await expect(photoBox(/^offers/i)).not.toBeChecked();
		// Each photo belongs to one box (Joe, 2026-12-20): the boxes add up to every photo, and
		// to the tab's count.
		const everyPhoto = await photos.count();
		const boxCount = async (index: number) =>
			Number((await photoBoxes.nth(index).textContent())?.match(/(\d+)\s*$/)?.[1] ?? Number.NaN);
		const counts = [await boxCount(1), await boxCount(2), await boxCount(3), await boxCount(4)];
		expect(counts.reduce((sum, count) => sum + count, 0)).toBe(everyPhoto);
		await expect(
			sheet.getByRole('tab', { name: 'Photos' }).locator('[data-slot="primary-tabs-count"]')
		).toHaveText(String(everyPhoto));
		// Unticking "business" takes its own photos away.
		await photoBox(/^business/i).click();
		await expect(photos).toHaveCount(everyPhoto - counts[0]);
		await photoBox(/^reviews/i).click();
		// Only the ones other businesses added are left: as many as their box counts.
		await expect(photos).toHaveCount(counts[3]);
		expect(counts[3]).toBeLessThan(everyPhoto);
		await photoBox(/^wholesale reviews/i).click();
		await expect(photos).toHaveCount(0);
		await expect(sheet.getByRole('tabpanel')).toContainText(
			'Nothing to show with these boxes unticked.'
		);
		// "All" (Joe, 2026-12-20): empty with none ticked; a click ticks every box that can be
		// ticked (not the disabled "offers"), and another unticks them all.
		const all = sheet.getByRole('checkbox', { name: 'All', exact: true });
		await expect(all).toHaveAttribute('aria-checked', 'false');
		await photoBox(/^business/i).click();
		await expect(all).toHaveAttribute('aria-checked', 'mixed');
		await all.click();
		await expect(all).toHaveAttribute('aria-checked', 'true');
		await expect(photos).toHaveCount(everyPhoto);
		await expect(photoBox(/^offers/i)).not.toBeChecked();
		await all.click();
		await expect(photos).toHaveCount(0);
		await all.click();
		await expect(photos.first()).toBeVisible();

		// More ▾ → About: what it is, its address and website, with More shown as the tab.
		await sheet.getByRole('button', { name: 'More' }).click();
		// Each choice has its icon on its left.
		const choices = page.getByRole('menuitem');
		await expect(choices.first()).toBeVisible();
		await expect(choices.locator('svg')).toHaveCount(await choices.count());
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

	test("a business page's map shows the pins of the tab showing", async ({ page }) => {
		await open(page, '/@gathering-together-farm');
		const sheet = sheets(page).last();
		/** Show a tab, and how many pins are on the map once it shows. */
		async function pinsOn(name: string) {
			const tab = sheet.getByRole('tab', { name });
			await tab.click();
			await expect(tab).toHaveAttribute('aria-selected', 'true');
			return pinCount(page);
		}
		// Photos have no places of their own, so the map shows all of the farm's activity.
		const allPins = await pinsOn('Photos');
		expect(allPins).toBeGreaterThan(10);
		// The others show the farm and only their own (Joe, 2026-12-18): Offers the places its
		// offers can be picked up or bought on-site at, Sales its buyers, Purchases its sellers.
		const offers = await pinsOn('Offers');
		const sales = await pinsOn('Sales');
		const purchases = await pinsOn('Purchases');
		for (const count of [offers, sales, purchases]) {
			expect(count).toBeGreaterThan(1);
			expect(count).toBeLessThan(allPins);
		}
		// Together (the farm once) they're everything Photos shows.
		expect(offers + sales + purchases - 2).toBeGreaterThanOrEqual(allPins);
	});

	test('a business with one photo opens, its reviews showing that photo once', async ({ page }) => {
		// Lady Lane Farm has one photo, and a review that picked two of them had it twice,
		// which crashed the page (Joe, 2026-12-19).
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(String(error)));
		await open(page, '/@lady-lane-farm');
		const sheet = sheets(page).last();
		for (const name of ['Sales', 'Purchases', 'Photos', 'Offers']) {
			const tab = sheet.getByRole('tab', { name });
			await tab.click();
			await expect(tab).toHaveAttribute('aria-selected', 'true');
		}
		await sheet.getByRole('tab', { name: 'Sales' }).click();
		await expect(sheet.locator('[data-slot="explore-sheets-person-card"]').first()).toBeVisible();
		const rows = sheet.locator(
			'[data-slot="explore-sheets-person-card"] [data-slot="explore-results-photos"]'
		);
		for (const row of await rows.all()) {
			const photos = await row
				.locator('img')
				.evaluateAll((all) => all.map((img) => (img as HTMLImageElement).getAttribute('src')));
			expect(new Set(photos).size).toBe(photos.length);
		}
		expect(errors).toEqual([]);
	});

	test("an offer's card opens its sheet, where one way to get it is picked", async ({ page }) => {
		await open(page, '/@gathering-together-farm');
		const offerCards = sheets(page).last().locator('[data-slot="explore-sheets-offer-card"]');
		// A click on the card (not its button) opens the offer.
		await offerCards.filter({ hasText: 'Wholesale fresh sheet' }).locator('h3').click();
		await expect(sheets(page)).toHaveCount(2);
		const offer = sheets(page).last();
		await expect(offer).toHaveAttribute('aria-label', 'Wholesale fresh sheet');
		await expect(page).toHaveURL(/\/@gathering-together-farm$/);
		// Every way to get it is a row to pick, deliveries first, then pickups, each with its
		// own days, order deadline and place.
		const ways = offer.locator('[data-slot="explore-sheets-offer-way"]');
		await expect(ways).toHaveCount(6);
		await expect(offer.getByRole('radiogroup', { name: 'How to get it' })).toBeVisible();
		await expect(ways.first()).toHaveAttribute('data-way', 'order-delivery');
		await expect(ways.first()).toContainText('Portland delivery (Wed)');
		await expect(ways.first()).toContainText('Wednesdays 8am – 12pm');
		await expect(ways.first()).toContainText('order by Mon 5pm');
		await expect(ways.first()).toContainText('to Portland · $150 minimum · free delivery');
		// Its kind's icon sits in the row's top right corner (Joe, 2026-12-19).
		const firstRow = (await ways.first().boundingBox())!;
		const firstIcon = (await ways
			.first()
			.locator('[data-slot="explore-sheets-offer-option"] svg')
			.boundingBox())!;
		expect(firstRow.x + firstRow.width - (firstIcon.x + firstIcon.width)).toBeLessThan(16);
		expect(firstIcon.y - firstRow.y).toBeLessThan(20);
		// Pointed at, a row grows a little like the cards, a delivery's too, though it has no
		// pin to light up (Joe, 2026-12-18).
		await ways.first().hover();
		await expect(ways.first()).toHaveCSS('scale', /^1\.02/);
		const beaverton = ways.filter({ hasText: 'Beaverton market pickup' });
		await expect(beaverton).toHaveAttribute('data-way', 'order-pickup');
		await expect(beaverton).toContainText('Saturdays 9am – 3pm · Jun 13 – Nov 21 ’26');
		await expect(beaverton).toContainText('order by Thu 5pm');
		await expect(beaverton).toContainText(/At\s*Beaverton Farmers Market\s*· Beaverton, OR/);
		// Nothing is picked yet: the order sheet asks for a way first.
		await expect(offer.getByRole('radio', { checked: true })).toHaveCount(0);
		await expect(offer).toContainText('The order sheet goes here');
		await expect(offer).toContainText('Pick how to get it above');
		// Only the places it can be picked up at, and the farm, are on the map.
		await expect.poll(() => pinCount(page)).toBe(4);

		// Picking a way: its row, and the order sheet is for it.
		await offer.getByRole('radio', { name: /Beaverton market pickup/ }).click();
		await expect(beaverton).toHaveAttribute('data-picked');
		await expect(offer.getByRole('radio', { checked: true })).toHaveCount(1);
		await expect(offer).toContainText('For Beaverton market pickup');
		// A click anywhere on another row picks that one instead.
		await ways.first().getByText('Wednesdays 8am – 12pm').click();
		await expect(ways.first()).toHaveAttribute('data-picked');
		await expect(beaverton).not.toHaveAttribute('data-picked');
		await expect(offer).toContainText('For Portland delivery (Wed)');

		await closeButton(page, 'Wholesale fresh sheet').click();
		await expect(sheets(page)).toHaveCount(1);
		// Reopening it keeps the way picked.
		await offerCards.filter({ hasText: 'Wholesale fresh sheet' }).getByRole('button').click();
		await expect(sheets(page)).toHaveCount(2);
		await expect(sheets(page).last()).toContainText('For Portland delivery (Wed)');
		await closeButton(page, 'Wholesale fresh sheet').click();
		await expect(sheets(page)).toHaveCount(1);

		// An on-site (menu-only) offer's button opens its menu; its places say when they're open.
		await offerCards
			.filter({ hasText: 'Farm stand and market booths' })
			.getByRole('button', { name: 'See on-site menu' })
			.click();
		await expect(sheets(page)).toHaveCount(2);
		const stand = sheets(page).last();
		await expect(stand).toContainText('The menu goes here');
		await expect(
			stand.locator('[data-slot="explore-sheets-offer-way"]').filter({ hasText: 'Farm pickup' })
		).toContainText(/Open\s*Tue – Sat 10am – 5pm/);

		// An offer with one way to get it has it picked already.
		await open(page, '/@helvetia-creamery');
		await sheets(page)
			.last()
			.locator('[data-slot="explore-sheets-offer-card"]')
			.getByRole('button')
			.click();
		await expect(sheets(page).last().getByRole('radio')).toHaveCount(1);
		await expect(sheets(page).last().getByRole('radio', { checked: true })).toHaveCount(1);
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

import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * The app shell on the real routes (pages are placeholders for now):
 * - nav: Buy tabs (Explore, Cart, Orders, Account) or Sell tabs (Products, Availability,
 *   Offers, Sales, Account) plus a Buy/Sell switch. The address decides the mode; Account
 *   is shared and keeps the mode you came from. Wide: in the primary sidebar, which
 *   collapses to icons and is remembered across reloads. Narrow: a floating pill at the
 *   bottom.
 * - secondary panel, only on pages that have one (Explore). Wide: a column that slides
 *   out from behind the primary sidebar, toggled by the current tab or its chevron; starts
 *   open. Narrow: a bottom sheet with two heights; starts peeking (map first).
 * - Explore's search: wide, a box at the top of the panel; narrow, a bar on the map that
 *   opens a full-screen search screen. The search goes in the address (?q=).
 * - Explore's map (satellite with roads) fills the whole screen behind everything: wide,
 *   the sidebars slide over it, a little see-through, without moving it; narrow, it's
 *   behind the search bar, sheet and nav. Its data credit stays in view.
 * - Explore's filters (Farms, Stores, Restaurants, Distributors) expand under Explore in
 *   the sidebar while its panel is open, and go in the address (?show=).
 */
const WIDE = { width: 1280, height: 800 };
const NARROW = { width: 390, height: 844 };
/** The open panel's width: 28rem. */
const PANEL_WIDTH = 28 * 16;

/** Load a page and wait for hydration, so clicks reach Svelte's handlers. */
async function open(page: Page, path: string) {
	await page.goto(path);
	await page.waitForLoadState('networkidle');
}

/** A nav link by its exact label (the bottom bar and sidebar never show at the same time). */
function navLink(page: Page, name: string) {
	return page.getByRole('link', { name, exact: true });
}

/** The panel's sliding wrapper (wide) / the sheet (narrow). */
function panel(page: Page) {
	return page.locator('[data-slot="side-panel"]');
}

/** The panel wrapper's current width in px (0 when closed on a wide screen). */
async function panelWidth(page: Page) {
	return (await panel(page).boundingBox())?.width ?? 0;
}

/**
 * The narrow sheet's top edge, in px from the top of the screen. The sheet is the panel
 * inside the wrapper: the wrapper stays put so sheets can layer over it.
 */
async function sheetTop(page: Page) {
	return (await panel(page).locator('aside').boundingBox())?.y ?? 0;
}

/** The narrow sheet's handle (its name is Explore's summary line, which follows the map). */
function sheetHandle(page: Page) {
	return panel(page).locator('aside > button[aria-expanded]');
}

/** The chevron on the current nav item (wide only). */
function chevron(page: Page) {
	return page.locator('[data-sidebar="menu-action"]');
}

/** Explore's map box (there from the first render, before the map library loads). */
function mapView(page: Page) {
	return page.locator('[data-slot="map-view"]');
}

/** The map's data credit (© OpenStreetMap), drawn by MapLibre once the map starts. */
function mapCredit(page: Page) {
	return page.locator('.maplibregl-ctrl-attrib');
}

/** The map provider's logo (MapTiler's free plan requires it on the map). */
function mapLogo(page: Page) {
	return page.locator('[data-slot="map-view-logo"]');
}

/** An element's box in whole px, for exact comparisons. */
async function roundedBox(locator: Locator) {
	const box = await locator.boundingBox();
	if (!box) return null;
	return {
		x: Math.round(box.x),
		y: Math.round(box.y),
		width: Math.round(box.width),
		height: Math.round(box.height)
	};
}

/**
 * Count the panel's slide animations from now on (the listener sits on the document, so
 * it survives client-side navigation to another page).
 */
async function countPanelSlides(page: Page) {
	await page.evaluate(() => {
		const counter = window as unknown as { panelSlides: number };
		counter.panelSlides = 0;
		document.addEventListener('transitionstart', (event) => {
			const target = event.target as HTMLElement;
			if (target.dataset.slot === 'side-panel') counter.panelSlides++;
		});
	});
	return () => page.evaluate(() => (window as unknown as { panelSlides: number }).panelSlides);
}

test.describe('app shell, wide', () => {
	test.use({ viewport: WIDE });

	test('Buy mode on /: Explore is current, with the Buy tabs and a Sell switch', async ({
		page
	}) => {
		await open(page, '/');
		for (const name of ['Explore', 'Cart', 'Orders', 'Account', 'Sell']) {
			await expect(navLink(page, name)).toBeVisible();
		}
		await expect(navLink(page, 'Explore')).toHaveAttribute('aria-current', 'page');
		await expect(navLink(page, 'Cart')).not.toHaveAttribute('aria-current');
		await expect(navLink(page, 'Cart')).not.toHaveAttribute('data-active');
		await expect(navLink(page, 'Sell')).not.toHaveAttribute('aria-current');
	});

	test('a /sell/… address renders Sell mode from the server', async ({ page }) => {
		await open(page, '/sell/offers');
		for (const name of ['Products', 'Availability', 'Offers', 'Sales', 'Account', 'Buy']) {
			await expect(navLink(page, name)).toBeVisible();
		}
		await expect(navLink(page, 'Explore')).toHaveCount(0);
		await expect(navLink(page, 'Offers')).toHaveAttribute('aria-current', 'page');
	});

	test('/sell goes to the first Sell tab', async ({ page }) => {
		await open(page, '/sell');
		await expect(page).toHaveURL(/\/sell\/products$/);
	});

	test('Account is one page for both modes and keeps the mode, even after a reload', async ({
		page
	}) => {
		await open(page, '/sell/offers');
		await navLink(page, 'Account').click();
		await expect(page).toHaveURL(/\/account$/);
		await expect(navLink(page, 'Products')).toBeVisible();
		await expect(navLink(page, 'Account')).toHaveAttribute('aria-current', 'page');

		await page.reload();
		await page.waitForLoadState('networkidle');
		await expect(navLink(page, 'Products')).toBeVisible();

		await navLink(page, 'Buy').click();
		await expect(page).toHaveURL(/\/$/);
		await navLink(page, 'Account').click();
		await expect(page).toHaveURL(/\/account$/);
		await expect(navLink(page, 'Explore')).toBeVisible();
	});

	test('primary sidebar collapses to icons and stays collapsed after a reload', async ({
		page
	}) => {
		await open(page, '/');
		const sidebar = page.locator('[data-slot="sidebar"]');
		await expect(sidebar).toHaveAttribute('data-state', 'expanded');

		await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
		await expect(sidebar).toHaveAttribute('data-state', 'collapsed');

		await page.reload();
		await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
	});

	test('the sidebar and the panel share one header line; the search sits under the panel title', async ({
		page
	}) => {
		await open(page, '/');
		const titles = await page.locator('[data-slot="pane-header-title"]').evaluateAll((els) =>
			els.map((el) => {
				const box = el.getBoundingClientRect();
				const style = getComputedStyle(el);
				return { top: box.top, height: box.height, font: style.font };
			})
		);
		// brand and panel title; the page itself is the map, with no header over it
		expect(titles).toHaveLength(2);
		expect(new Set(titles.map((title) => title.top)).size).toBe(1);
		expect(new Set(titles.map((title) => title.height)).size).toBe(1);
		expect(new Set(titles.map((title) => title.font)).size).toBe(1);

		const panelTitle = await panel(page).getByRole('heading', { name: 'Explore' }).boundingBox();
		const searchBox = await panel(page).getByRole('combobox', { name: 'Search' }).boundingBox();
		expect(searchBox!.y).toBeGreaterThan(panelTitle!.y + panelTitle!.height);
	});

	test('the map fills the whole screen; the sidebars slide over it without moving it', async ({
		page
	}) => {
		await open(page, '/');
		const fullScreen = { x: 0, y: 0, ...WIDE };
		await expect.poll(() => roundedBox(mapView(page))).toEqual(fullScreen);
		await expect(mapCredit(page)).toBeVisible();

		// Close the panel, then collapse the primary sidebar: the map stays exactly where it was.
		await chevron(page).click();
		await expect.poll(() => panelWidth(page)).toBe(0);
		expect(await roundedBox(mapView(page))).toEqual(fullScreen);
		await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
		await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute('data-state', 'collapsed');
		expect(await roundedBox(mapView(page))).toEqual(fullScreen);
	});

	test("MapTiler's map always comes with MapTiler's logo, in view beside the open panel", async ({
		page
	}) => {
		await open(page, '/');
		// Which map shows depends on the storefront's .env: MapTiler's with a key
		// (PUBLIC_MAPTILER_KEY), free USGS imagery without one. Its credit says which.
		await expect(mapCredit(page)).toContainText(/MapTiler|USGS/);
		const isMapTiler = (await mapCredit(page).textContent())?.includes('MapTiler');
		if (!isMapTiler) {
			await expect(mapLogo(page)).toHaveCount(0);
			return;
		}
		await expect(mapLogo(page)).toBeVisible();
		const logo = (await mapLogo(page).boundingBox())!;
		const openPanel = (await panel(page).boundingBox())!;
		expect(logo.x).toBeGreaterThanOrEqual(openPanel.x + openPanel.width);
	});

	test('both sidebars are a little see-through, with the map blurred behind them', async ({
		page
	}) => {
		await open(page, '/');
		const looks = await page.evaluate(() =>
			[
				document.querySelector('[data-slot="sidebar-inner"]')!,
				document.querySelector('[data-slot="side-panel"] aside')!
			].map((el) => {
				const box = el.closest('[data-slot="sidebar-container"]') ?? el;
				return {
					background: getComputedStyle(el).backgroundColor,
					blur: getComputedStyle(box).backdropFilter
				};
			})
		);
		for (const look of looks) {
			// oklch(… / 0.75): see-through, but only a little (Joe, 2026-11-26: a bit more than 0.85).
			expect(look.background).toMatch(/\/ 0\.75\)$/);
			expect(look.blur).toMatch(/^blur\(/);
		}
	});

	test("Explore's filters expand under it while its panel is open, and fold away when it closes", async ({
		page
	}) => {
		await open(page, '/');
		const filters = page.locator('[data-sidebar="menu-sub"]').getByRole('checkbox');
		// "All" first (Joe, 2026-12-20), then each kind.
		await expect(filters).toHaveCount(5);
		for (const name of ['All', 'Farms', 'Stores', 'Restaurants', 'Distributors']) {
			await expect(page.getByRole('checkbox', { name, exact: true })).toBeChecked();
		}
		// Each kind's box is in its kind's color, like its pins (Joe, 2026-12-20).
		await expect(page.getByRole('checkbox', { name: 'Farms' })).toHaveClass(/bg-kind-farm/);
		await expect(page.getByRole('checkbox', { name: 'Distributors' })).toHaveClass(
			/bg-kind-distributor/
		);

		await chevron(page).click();
		await expect(filters).toHaveCount(0);
		await chevron(page).click();
		await expect(filters).toHaveCount(5);

		// Collapsed to icons, the sidebar has no room for them.
		await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
		await expect(filters.first()).toBeHidden();
	});

	test('a filter goes in the address, keeps the search, and adds no history step', async ({
		page
	}) => {
		await open(page, '/?q=leeks');
		const steps = await page.evaluate(() => history.length);

		await page.getByText('Farms', { exact: true }).click();
		await expect(page).toHaveURL(/\/\?q=leeks&show=stores,restaurants,distributors$/);
		await expect(page.getByRole('checkbox', { name: 'Farms' })).not.toBeChecked();
		expect(await page.evaluate(() => history.length)).toBe(steps);

		// Reloading keeps the choice; ticking it again drops `show`. (Wait for hydration, as
		// open() does, so the click reaches Svelte's handler.)
		await page.reload();
		await page.waitForLoadState('networkidle');
		await expect(page.getByRole('checkbox', { name: 'Farms' })).not.toBeChecked();
		await page.getByRole('checkbox', { name: 'Farms' }).click();
		await expect(page).toHaveURL(/\/\?q=leeks$/);
	});

	test('"All" unticks every kind, so one more click shows just farms', async ({ page }) => {
		await open(page, '/');
		const all = page.getByRole('checkbox', { name: 'All', exact: true });
		await all.click();
		await expect(page).toHaveURL(/\/\?show=$/);
		await expect(all).toHaveAttribute('aria-checked', 'false');
		await page.getByRole('checkbox', { name: 'Farms' }).click();
		await expect(page).toHaveURL(/\/\?show=farms$/);
		// Some shown: a dash. Clicking it then shows them all again, and `show` goes.
		await expect(all).toHaveAttribute('aria-checked', 'mixed');
		await all.click();
		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByRole('checkbox', { name: 'Stores' })).toBeChecked();
	});

	test('a new search keeps the filters', async ({ page }) => {
		await open(page, '/?show=farms');
		const searchBox = panel(page).getByRole('combobox', { name: 'Search' });
		await searchBox.fill('Kale');
		await searchBox.press('Enter');
		await expect(page).toHaveURL(/\/\?show=farms&q=Kale$/);
		await expect(page.getByRole('checkbox', { name: 'Stores' })).not.toBeChecked();
	});

	test("the first tab sits 1px below the center of the panel's search bar", async ({ page }) => {
		await open(page, '/');
		const center = (box: { y: number; height: number } | null) => box!.y + box!.height / 2;
		const explore = await navLink(page, 'Explore').boundingBox();
		const searchBar = await panel(page).getByRole('search').boundingBox();
		expect(center(explore) - center(searchBar)).toBeCloseTo(1, 0);
	});

	test("the current tab's icon takes the theme color", async ({ page }) => {
		await open(page, '/');
		const iconColor = (name: string) =>
			navLink(page, name)
				.locator('svg')
				.evaluate((el) => getComputedStyle(el).color);
		/** The resolved color of the sidebar's theme color token. */
		const themeColor = await page.evaluate(() => {
			const probe = document.createElement('span');
			probe.className = 'text-sidebar-primary';
			document.body.append(probe);
			const color = getComputedStyle(probe).color;
			probe.remove();
			return color;
		});

		expect(await iconColor('Explore')).toBe(themeColor);
		expect(await iconColor('Cart')).not.toBe(themeColor);
	});

	test('the panel has no close button; the chevron on the current tab closes and opens it', async ({
		page
	}) => {
		await open(page, '/');
		await expect(panel(page).getByRole('button', { name: /close/i })).toHaveCount(0);
		await expect(chevron(page)).toHaveCount(1);
		await expect(chevron(page)).toHaveAccessibleName('Close Explore panel');
		await expect(chevron(page)).toHaveAttribute('aria-expanded', 'true');

		await chevron(page).click();
		await expect(panel(page)).toHaveAttribute('data-state', 'closed');
		await expect.poll(() => panelWidth(page)).toBe(0);
		await expect(chevron(page)).toHaveAccessibleName('Open Explore panel');
		await expect(chevron(page)).toHaveAttribute('aria-expanded', 'false');

		await chevron(page).click();
		await expect.poll(() => panelWidth(page)).toBe(PANEL_WIDTH);
	});

	test('clicking the current tab slides the panel closed, and open again', async ({ page }) => {
		await open(page, '/');
		await expect(panel(page)).toHaveAttribute('data-state', 'open');
		expect(await panelWidth(page)).toBe(PANEL_WIDTH);
		const slides = await countPanelSlides(page);

		await navLink(page, 'Explore').click();
		await expect(panel(page)).toHaveAttribute('data-state', 'closed');
		await expect.poll(() => panelWidth(page)).toBe(0);
		await expect(page).toHaveURL(/\/$/);

		await navLink(page, 'Explore').click();
		await expect(panel(page)).toHaveAttribute('data-state', 'open');
		await expect.poll(() => panelWidth(page)).toBe(PANEL_WIDTH);
		expect(await slides()).toBe(2);
	});

	test('pages without a panel: no panel, no chevron', async ({ page }) => {
		await open(page, '/cart');
		await expect(page.getByRole('heading', { name: 'Cart', level: 1 })).toBeVisible();
		await expect(panel(page)).toHaveCount(0);
		await expect(chevron(page)).toHaveCount(0);
	});

	test('back to Explore with the panel closed: it slides open', async ({ page }) => {
		await open(page, '/');
		await navLink(page, 'Explore').click();
		await expect.poll(() => panelWidth(page)).toBe(0);
		await navLink(page, 'Cart').click();
		await expect(page).toHaveURL(/\/cart$/);
		const slides = await countPanelSlides(page);

		await navLink(page, 'Explore').click();
		await expect(page).toHaveURL(/\/$/);
		await expect(panel(page)).toHaveAttribute('data-state', 'open');
		await expect.poll(() => panelWidth(page)).toBe(PANEL_WIDTH);
		expect(await slides()).toBe(1);
	});

	test('back to Explore with the panel open: it is already open, no slide', async ({ page }) => {
		await open(page, '/');
		await navLink(page, 'Orders').click();
		await expect(page).toHaveURL(/\/orders$/);
		const slides = await countPanelSlides(page);

		await navLink(page, 'Explore').click();
		await expect(page).toHaveURL(/\/$/);
		expect(await panelWidth(page)).toBe(PANEL_WIDTH);
		expect(await slides()).toBe(0);
	});

	test('search sits at the top of the panel and goes into the address', async ({ page }) => {
		await open(page, '/');
		const box = panel(page).getByRole('combobox', { name: 'Search' });
		await expect(box).toBeVisible();

		await box.fill('Leeks');
		await box.press('Enter');
		await expect(page).toHaveURL(/\/\?q=Leeks$/);
		await expect(panel(page).locator('[data-slot="explore-results"]')).toBeVisible();
		await expect(box).toHaveValue('Leeks');
		await expect(box).toBeFocused();

		// ✕ drops the search, and the cursor stays in the box.
		await panel(page).getByRole('button', { name: 'Clear search' }).click();
		await expect(page).toHaveURL(/\/$/);
		await expect(box).toHaveValue('');
		await expect(box).toBeFocused();
		await expect(panel(page).locator('[data-slot="explore-results"]')).toBeVisible();
		await expect(panel(page).getByRole('button', { name: 'Clear search' })).toHaveCount(0);

		// The amber magnifying glass submits too.
		await box.fill('Kale');
		await panel(page).getByRole('button', { name: 'Submit search' }).click();
		await expect(page).toHaveURL(/\/\?q=Kale$/);
	});

	test('the magnifying glass is an amber primary button', async ({ page }) => {
		await open(page, '/');
		const submit = panel(page).getByRole('button', { name: 'Submit search' });
		const primary = await page.evaluate(() => {
			const probe = document.createElement('span');
			probe.className = 'bg-primary';
			document.body.append(probe);
			const color = getComputedStyle(probe).backgroundColor;
			probe.remove();
			return color;
		});
		expect(await submit.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(primary);
	});

	test('the Buy/Sell switch returns to the last page used in each mode', async ({ page }) => {
		await open(page, '/orders');
		await navLink(page, 'Sell').click();
		await expect(page).toHaveURL(/\/sell\/products$/);
		await navLink(page, 'Offers').click();
		await expect(page).toHaveURL(/\/sell\/offers$/);

		await navLink(page, 'Buy').click();
		await expect(page).toHaveURL(/\/orders$/);
		await navLink(page, 'Sell').click();
		await expect(page).toHaveURL(/\/sell\/offers$/);
	});
});

test.describe('app shell, narrow', () => {
	test.use({ viewport: NARROW });

	test('the nav is a floating pill inside the screen, with the sidebar gone', async ({ page }) => {
		await open(page, '/sell/products');
		await expect(page.locator('[data-slot="sidebar"]')).toHaveCount(0);
		const bar = page.getByRole('navigation', { name: 'Main' });
		await expect(bar).toBeVisible();

		const box = await bar.boundingBox();
		expect(box).not.toBeNull();
		// Floating: a gap below it and 16px gutters on both sides.
		expect(box!.y + box!.height).toBeLessThan(NARROW.height);
		expect(box!.x).toBeGreaterThanOrEqual(16);
		expect(box!.x + box!.width).toBeLessThanOrEqual(NARROW.width - 16);

		// Fully rounded pills, and no visible lines between the buttons.
		const pills = await bar.locator(':scope > div').evaluateAll((els) =>
			els.map((el) => ({
				radius: parseFloat(getComputedStyle(el).borderTopLeftRadius),
				height: el.getBoundingClientRect().height
			}))
		);
		for (const pill of pills) expect(pill.radius).toBeGreaterThanOrEqual(pill.height / 2);
		const buttonBorders = await bar
			.locator('a')
			.evaluateAll((links) => links.map((link) => getComputedStyle(link).borderLeftColor));
		for (const color of buttonBorders) expect(color).toBe('rgba(0, 0, 0, 0)');

		// Every label shows in full (the longest is "availability").
		const clipped = await bar
			.locator('a span')
			.evaluateAll((spans) => spans.filter((span) => span.scrollWidth > span.clientWidth).length);
		expect(clipped).toBe(0);
	});

	test('the pill grows a bit on a bigger phone', async ({ page }) => {
		await open(page, '/');
		const bar = page.getByRole('navigation', { name: 'Main' });
		const small = (await bar.boundingBox())!.width;
		await page.setViewportSize({ width: 600, height: 900 });
		const big = (await bar.boundingBox())!.width;
		expect(big).toBeGreaterThan(small);
		expect(big).toBeLessThanOrEqual(28 * 16);
	});

	test('Explore shows the map first: it fills the screen, and the sheet peeks just above the nav', async ({
		page
	}) => {
		await open(page, '/');
		const handle = sheetHandle(page);
		await expect(handle).toHaveAttribute('aria-expanded', 'false');
		await expect
			.poll(() => roundedBox(mapView(page)))
			.toEqual({ x: 0, y: 0, width: NARROW.width, height: NARROW.height });
		// The page heading is for screen readers only, so nothing covers the map.
		await expect(page.getByRole('heading', { name: 'Explore', level: 1 })).toHaveClass(/sr-only/);
		await expect(page.locator('[data-slot="explore-results"]')).toBeHidden();

		const nav = page.getByRole('navigation', { name: 'Main' });
		const handleBottom = (await handle.boundingBox())!.y + (await handle.boundingBox())!.height;
		expect(handleBottom).toBeLessThanOrEqual((await nav.boundingBox())!.y);
	});

	test("the map's data credit sits between the search bar and the peeking sheet", async ({
		page
	}) => {
		await open(page, '/');
		const credit = mapCredit(page);
		await expect(credit).toBeVisible();
		const box = (await credit.boundingBox())!;
		const searchBar = (await page
			.getByRole('button', { name: 'Search', exact: true })
			.boundingBox())!;
		expect(box.y).toBeGreaterThanOrEqual(searchBar.y + searchBar.height);
		expect(box.y + box.height).toBeLessThanOrEqual(await sheetTop(page));
	});

	test("MapTiler's logo sits beside the open credit, not under it", async ({ page }) => {
		await open(page, '/');
		// Only MapTiler's map (with a key in .env) has a logo; see the wide test.
		await expect(mapCredit(page)).toContainText(/MapTiler|USGS/);
		if (!(await mapCredit(page).textContent())?.includes('MapTiler')) return;
		await expect(mapLogo(page)).toBeVisible();
		const logo = (await mapLogo(page).boundingBox())!;
		const credit = (await mapCredit(page).boundingBox())!;
		expect(logo.x + logo.width).toBeLessThan(credit.x);
		expect(logo.y + logo.height).toBeLessThanOrEqual(await sheetTop(page));
	});

	test('tapping the current tab, or the handle, switches the sheet between its heights', async ({
		page
	}) => {
		await open(page, '/');
		const handle = sheetHandle(page);
		const search = page.getByRole('button', { name: 'Search', exact: true });

		// Up: the sheet stops below the search bar, with the same 16px gap as above the bar.
		await navLink(page, 'Explore').click();
		await expect(handle).toHaveAttribute('aria-expanded', 'true');
		const searchBox = (await search.boundingBox())!;
		const searchBottom = searchBox.y + searchBox.height;
		expect(searchBox.y).toBe(16);
		await expect.poll(async () => Math.round((await sheetTop(page)) - searchBottom)).toBe(16);
		await expect(page.locator('[data-slot="explore-results"]')).toBeVisible();

		await navLink(page, 'Explore').click();
		await expect(handle).toHaveAttribute('aria-expanded', 'false');

		await handle.click();
		await expect(handle).toHaveAttribute('aria-expanded', 'true');
		await handle.click();
		await expect(handle).toHaveAttribute('aria-expanded', 'false');
	});

	test('the handle can be dragged with a mouse, and a short drag springs back', async ({
		page
	}) => {
		await open(page, '/');
		const handle = sheetHandle(page);
		const peekTop = await sheetTop(page);

		/** Press the handle, move it `distance` px (down is positive) and let go. */
		async function drag(distance: number) {
			const box = (await handle.boundingBox())!;
			const x = box.x + box.width / 2;
			const y = box.y + box.height / 2;
			await page.mouse.move(x, y);
			await page.mouse.down();
			await page.mouse.move(x, y + distance, { steps: 10 });
			await page.mouse.up();
		}

		await drag(-30);
		await expect(handle).toHaveAttribute('aria-expanded', 'false');
		await expect.poll(() => sheetTop(page)).toBe(peekTop);

		await drag(-250);
		await expect(handle).toHaveAttribute('aria-expanded', 'true');
		await expect.poll(() => sheetTop(page)).toBeLessThan(NARROW.height / 2);

		await drag(250);
		await expect(handle).toHaveAttribute('aria-expanded', 'false');
		await expect.poll(() => sheetTop(page)).toBe(peekTop);
	});

	test('pulling the list down with a mouse collapses the sheet, only from the top', async ({
		page
	}) => {
		await open(page, '/');
		await sheetHandle(page).click();
		const list = page.locator('[data-slot="side-panel-content"]');
		// Make sure the list is long enough to scroll, however many businesses are on the map.
		await list.evaluate((el) => {
			const filler = document.createElement('div');
			filler.style.height = '2000px';
			el.append(filler);
		});

		/** Press the middle of the list, move `distance` px down and let go. */
		async function pull(distance: number) {
			const box = (await list.boundingBox())!;
			const x = box.x + box.width / 2;
			const y = box.y + 100;
			await page.mouse.move(x, y);
			await page.mouse.down();
			await page.mouse.move(x, y + distance, { steps: 10 });
			await page.mouse.up();
		}

		// Scrolled down: a pull is not a drag.
		await list.evaluate((el) => (el.scrollTop = 300));
		await pull(250);
		await expect(sheetHandle(page)).toHaveAttribute('aria-expanded', 'true');

		// At the top: it drags the sheet down.
		await list.evaluate((el) => (el.scrollTop = 0));
		await pull(250);
		await expect(sheetHandle(page)).toHaveAttribute('aria-expanded', 'false');
	});

	test('the search bar opens a full-screen search screen', async ({ page }) => {
		await open(page, '/');
		const dialog = page.getByRole('dialog', { name: 'Search' });
		const mapBar = page.getByRole('button', { name: 'Search', exact: true });

		// ‹ (inside the search box) closes it.
		await mapBar.click();
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole('combobox', { name: 'Search' })).toBeFocused();
		await dialog.getByRole('button', { name: 'Back' }).click();
		await expect(dialog).toBeHidden();
		await expect(page).toHaveURL(/\/$/);

		// So does the phone's back button.
		await mapBar.click();
		await expect(dialog).toBeVisible();
		await page.goBack();
		await expect(dialog).toBeHidden();
		await expect(page).toHaveURL(/\/$/);

		// The magnifying glass submits: the search goes into the address and shows on the bar.
		await mapBar.click();
		await dialog.getByRole('combobox', { name: 'Search' }).fill('Leeks');
		await dialog.getByRole('button', { name: 'Submit search' }).click();
		await expect(dialog).toBeHidden();
		await expect(page).toHaveURL(/\/\?q=Leeks$/);
		await expect(page.getByRole('button', { name: 'Search: Leeks' })).toBeVisible();

		// The results replaced the search screen in the history: back goes to the map before it.
		await page.goBack();
		await expect(page).toHaveURL(/\/$/);
		await expect(dialog).toBeHidden();
	});

	test('the search screen has the filters right under the search bar, and closing it keeps them', async ({
		page
	}) => {
		await open(page, '/');
		const dialog = page.getByRole('dialog', { name: 'Search' });
		await page.getByRole('button', { name: 'Search', exact: true }).click();
		await expect(dialog).toBeVisible();

		const filters = dialog.getByRole('group', { name: 'Show' });
		for (const name of ['Farms', 'Stores', 'Restaurants', 'Distributors']) {
			await expect(filters.getByRole('checkbox', { name })).toBeChecked();
		}
		// Right under the search bar, 16px below it.
		const searchBox = (await dialog.getByRole('combobox', { name: 'Search' }).boundingBox())!;
		const filtersTop = (await filters.boundingBox())!.y;
		expect(filtersTop).toBeGreaterThan(searchBox.y + searchBox.height);
		expect(filtersTop).toBeLessThanOrEqual(searchBox.y + searchBox.height + 24);

		// Ticking one changes the address and leaves the screen open.
		await filters.getByText('Farms', { exact: true }).click();
		await expect(page).toHaveURL(/\/\?show=stores,restaurants,distributors$/);
		await expect(dialog).toBeVisible();
		await expect(filters.getByRole('checkbox', { name: 'Farms' })).not.toBeChecked();

		// ‹ closes it, and the filter stays.
		await dialog.getByRole('button', { name: 'Back' }).click();
		await expect(dialog).toBeHidden();
		await expect(page).toHaveURL(/\/\?show=stores,restaurants,distributors$/);

		// Opening it again shows the same choice; searching keeps it.
		await page.getByRole('button', { name: 'Search', exact: true }).click();
		await expect(filters.getByRole('checkbox', { name: 'Farms' })).not.toBeChecked();
		await dialog.getByRole('combobox', { name: 'Search' }).fill('Leeks');
		await dialog.getByRole('button', { name: 'Submit search' }).click();
		await expect(page).toHaveURL(/\/\?show=stores,restaurants,distributors&q=Leeks$/);
	});

	test('the search screen fades in, with a plain gray box right where the map bar was', async ({
		page
	}) => {
		await open(page, '/?q=Leeks');
		const mapBarButton = page.getByRole('button', { name: 'Search: Leeks' });
		const mapBar = await mapBarButton.boundingBox();
		/** Where the map bar's text starts (its span's left edge plus its padding). */
		const mapBarTextLeft = await mapBarButton
			.locator('span:not([data-slot])')
			.evaluate(
				(el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft)
			);
		/** The center of the map bar's magnifying-glass icon. */
		const iconBox = (await mapBarButton
			.locator('[data-slot="search-field-trigger-icon"] svg')
			.boundingBox())!;
		const mapBarIconCenter = iconBox.x + iconBox.width / 2;

		// Watch the screen's left edge while it opens: a fade never moves it.
		const lefts = await page.evaluate(async () => {
			(document.querySelector('button[aria-haspopup="dialog"]') as HTMLElement).click();
			const seen: number[] = [];
			for (let frame = 0; frame < 10; frame++) {
				await new Promise((done) => requestAnimationFrame(done));
				const screen = document.querySelector('[data-slot="sheet-content"]');
				if (screen) seen.push(screen.getBoundingClientRect().x);
			}
			return seen;
		});
		expect(lefts.length).toBeGreaterThan(0);
		for (const left of lefts) expect(left).toBe(0);

		const dialog = page.getByRole('dialog', { name: 'Search' });
		const box = dialog.locator('[data-slot="input-group"]');
		expect(await box.boundingBox()).toEqual(mapBar);

		// The text starts at the same spot as on the map bar, after the ‹ inside the box.
		const searchbox = dialog.getByRole('combobox', { name: 'Search' });
		const screenTextLeft = await searchbox.evaluate(
			(el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft)
		);
		expect(screenTextLeft).toBe(mapBarTextLeft);
		const back = await dialog.getByRole('button', { name: 'Back' }).boundingBox();
		expect(back!.x + back!.width).toBeLessThan(screenTextLeft);
		// The ‹ takes the map bar's magnifying-glass spot.
		expect(back!.x + back!.width / 2).toBe(mapBarIconCenter);

		// Focused, and still no border or ring around it.
		await expect(dialog.getByRole('combobox', { name: 'Search' })).toBeFocused();
		const look = await box.evaluate((el) => {
			const style = getComputedStyle(el);
			return { border: style.borderTopColor, shadow: style.boxShadow };
		});
		expect(look.border).toBe('rgba(0, 0, 0, 0)');
		// The focus ring is drawn as a shadow; every shadow layer here is 0px (nothing shows).
		expect(look.shadow).not.toMatch(/[1-9]\d*(\.\d+)?px/);
	});

	test('the map bar: magnifying-glass icon on the left (not a button); ✕ at the right end drops the search', async ({
		page
	}) => {
		await open(page, '/?q=Leeks');
		const mapBar = page.getByRole('button', { name: 'Search: Leeks' });
		await expect(mapBar).toBeVisible();
		// One icon, on the left, hidden from screen readers; no separate search button.
		await expect(mapBar.locator('svg')).toHaveCount(1);
		const icon = mapBar.locator('[data-slot="search-field-trigger-icon"]');
		await expect(icon).toHaveAttribute('aria-hidden', 'true');
		const text = mapBar.locator('span:not([data-slot])');
		expect((await icon.boundingBox())!.x).toBeLessThan((await text.boundingBox())!.x);
		await expect(page.getByRole('button', { name: 'Submit search' })).toHaveCount(0);

		const bar = (await mapBar.boundingBox())!;
		const clear = (await page.getByRole('button', { name: 'Clear search' }).boundingBox())!;
		expect(bar.x + bar.width - (clear.x + clear.width)).toBe(5);

		await page.getByRole('button', { name: 'Clear search' }).click();
		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Clear search' })).toHaveCount(0);
	});

	test('pages without a panel have no sheet and no search bar', async ({ page }) => {
		await open(page, '/orders');
		await expect(page.getByRole('heading', { name: 'Orders', level: 1 })).toBeVisible();
		await expect(panel(page)).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Search', exact: true })).toHaveCount(0);
	});
});

test.describe('app shell, narrow with touch', () => {
	test.use({ viewport: NARROW, hasTouch: true });

	test('pulling the list down with a finger collapses the sheet, only from the top', async ({
		page
	}) => {
		await open(page, '/');
		await sheetHandle(page).click();
		const list = page.locator('[data-slot="side-panel-content"]');
		await list.evaluate((el) => {
			const filler = document.createElement('div');
			filler.style.height = '2000px';
			el.append(filler);
		});

		/** Swipe a finger `distance` px down the list (synthetic touch events). */
		const swipe = (distance: number) =>
			list.evaluate((el, distance) => {
				const box = el.getBoundingClientRect();
				const x = box.left + box.width / 2;
				const startY = box.top + 100;
				const touchAt = (y: number) =>
					new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
				const fire = (type: string, touches: Touch[]) =>
					el.dispatchEvent(
						new TouchEvent(type, {
							touches,
							changedTouches: [touchAt(startY)],
							bubbles: true,
							cancelable: true
						})
					);
				fire('touchstart', [touchAt(startY)]);
				for (let step = 1; step <= 10; step++) {
					fire('touchmove', [touchAt(startY + (distance * step) / 10)]);
				}
				fire('touchend', []);
			}, distance);

		// Scrolled down: the swipe scrolls the list, the sheet stays up.
		await list.evaluate((el) => (el.scrollTop = 300));
		await swipe(250);
		await expect(sheetHandle(page)).toHaveAttribute('aria-expanded', 'true');

		// A swipe up from the top scrolls too.
		await list.evaluate((el) => (el.scrollTop = 0));
		await swipe(-250);
		await expect(sheetHandle(page)).toHaveAttribute('aria-expanded', 'true');

		// A pull down from the top drags the sheet down.
		await list.evaluate((el) => (el.scrollTop = 0));
		await swipe(250);
		await expect(sheetHandle(page)).toHaveAttribute('aria-expanded', 'false');
	});
});

test('resizing across the breakpoint switches between the two arrangements', async ({ page }) => {
	await page.setViewportSize(WIDE);
	await open(page, '/');
	const sidebar = page.locator('[data-slot="sidebar"]');
	const bar = page.getByRole('navigation', { name: 'Main' });
	await expect(sidebar).toBeVisible();
	await expect(bar).toBeHidden();

	await page.setViewportSize(NARROW);
	await expect(bar).toBeVisible();
	expect(await panelWidth(page)).toBe(NARROW.width);
	await expect
		.poll(() => roundedBox(mapView(page)))
		.toEqual({ x: 0, y: 0, width: NARROW.width, height: NARROW.height });

	await page.setViewportSize(WIDE);
	await expect(sidebar).toBeVisible();
	await expect(bar).toBeHidden();
	await expect.poll(() => panelWidth(page)).toBe(PANEL_WIDTH);
	await expect.poll(() => roundedBox(mapView(page))).toEqual({ x: 0, y: 0, ...WIDE });
});

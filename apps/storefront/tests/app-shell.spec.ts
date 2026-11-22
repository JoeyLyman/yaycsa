import { expect, test, type Page } from '@playwright/test';

/**
 * The app shell on the real routes (pages are placeholders for now):
 * - nav: Buy tabs (Explore, Cart, Orders, Account) or Sell tabs (Products, Availability,
 *   Offers, Sales, Account) plus a Buy/Sell switch. The address decides the mode; Account
 *   is shared and keeps the mode you came from. Wide: in the primary sidebar, which
 *   collapses to icons and is remembered across reloads. Narrow: a floating pill at the
 *   bottom.
 * - secondary panel, only on pages that have one (Explore): clicking the current tab, or
 *   the chevron on it, opens/closes it (Apple Maps style). Wide: a column that slides out
 *   from behind the primary sidebar. Narrow: a bottom sheet with two heights.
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

/** The panel's sliding wrapper (wide) / the sheet (narrow), with data-state="open" | "closed". */
function panel(page: Page) {
	return page.locator('[data-slot="side-panel"]');
}

/** The panel wrapper's current width in px (0 when closed on a wide screen). */
async function panelWidth(page: Page) {
	return (await panel(page).boundingBox())?.width ?? 0;
}

/** The narrow sheet's top edge, in px from the top of the screen. */
async function sheetTop(page: Page) {
	return (await panel(page).boundingBox())?.y ?? 0;
}

/** The chevron on the current nav item (wide only). */
function chevron(page: Page) {
	return page.locator('[data-sidebar="menu-action"]');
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
		await expect(navLink(page, 'Products')).toBeVisible();

		await navLink(page, 'Buy').click();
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

	test('all three columns share one header line', async ({ page }) => {
		await open(page, '/');
		const titles = await page.locator('[data-slot="pane-header-title"]').evaluateAll((els) =>
			els.map((el) => {
				const box = el.getBoundingClientRect();
				const style = getComputedStyle(el);
				return { top: box.top, height: box.height, font: style.font };
			})
		);
		// brand, panel title, page title
		expect(titles).toHaveLength(3);
		expect(new Set(titles.map((title) => title.top)).size).toBe(1);
		expect(new Set(titles.map((title) => title.height)).size).toBe(1);
		expect(new Set(titles.map((title) => title.font)).size).toBe(1);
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
		await expect(panel(page).getByRole('button')).toHaveCount(0);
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

	test('Explore: the sheet opens below the search bar and peeks above the nav', async ({
		page
	}) => {
		await open(page, '/');
		const search = page.getByRole('searchbox', { name: 'Search' });
		await expect(search).toBeVisible();
		const handle = panel(page).getByRole('button', { name: '32 farms · 13 restaurants' });
		await expect(handle).toHaveAttribute('aria-expanded', 'true');

		// Open: the sheet starts just below the search bar.
		const searchBottom = (await search.boundingBox())!.y + (await search.boundingBox())!.height;
		const openTop = await sheetTop(page);
		expect(openTop).toBeGreaterThanOrEqual(searchBottom);
		expect(openTop).toBeLessThan(searchBottom + 16);

		// Tap the current tab: down to the peek, with the handle row just above the nav.
		await navLink(page, 'Explore').click();
		await expect(handle).toHaveAttribute('aria-expanded', 'false');
		const nav = page.getByRole('navigation', { name: 'Main' });
		await expect
			.poll(async () => (await handle.boundingBox())!.y + (await handle.boundingBox())!.height)
			.toBeLessThanOrEqual((await nav.boundingBox())!.y);
		await expect(handle).toBeVisible();
		await expect(page.getByText('The Explore list goes here.')).toBeHidden();

		// Tap the handle: back up.
		await handle.click();
		await expect(handle).toHaveAttribute('aria-expanded', 'true');
		await expect.poll(() => sheetTop(page)).toBe(openTop);
	});

	test('the sheet can be dragged with a mouse, and a short drag springs back', async ({ page }) => {
		await open(page, '/');
		const handle = panel(page).getByRole('button', { name: '32 farms · 13 restaurants' });
		const openTop = await sheetTop(page);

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

		await drag(30);
		await expect(handle).toHaveAttribute('aria-expanded', 'true');
		await expect.poll(() => sheetTop(page)).toBe(openTop);

		await drag(250);
		await expect(handle).toHaveAttribute('aria-expanded', 'false');
		await expect.poll(() => sheetTop(page)).toBeGreaterThan(NARROW.height / 2);

		await drag(-250);
		await expect(handle).toHaveAttribute('aria-expanded', 'true');
		await expect.poll(() => sheetTop(page)).toBe(openTop);
	});

	test('pages without a panel have no sheet and no search bar', async ({ page }) => {
		await open(page, '/orders');
		await expect(page.getByRole('heading', { name: 'Orders', level: 1 })).toBeVisible();
		await expect(panel(page)).toHaveCount(0);
		await expect(page.getByRole('searchbox')).toHaveCount(0);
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

	await page.setViewportSize(WIDE);
	await expect(sidebar).toBeVisible();
	await expect(bar).toBeHidden();
	await expect.poll(() => panelWidth(page)).toBe(PANEL_WIDTH);
});

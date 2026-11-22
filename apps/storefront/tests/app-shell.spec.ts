import { expect, test, type Page } from '@playwright/test';

/**
 * The app shell on the real routes (pages are placeholders for now):
 * - nav: Buy tabs (Explore, Cart, Orders, Account) or Sell tabs (Products, Availability,
 *   Offers, Sales, Account) plus a Buy/Sell switch. The address decides the mode.
 *   Wide: in the primary sidebar, which collapses to icons and is remembered across
 *   reloads. Narrow: a floating bar at the bottom.
 * - secondary panel: clicking the current tab opens/closes it (Apple Maps style); it
 *   slides in and out from behind the primary sidebar. Wide: beside the page. Narrow: full
 *   screen for now.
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

/** The panel's sliding wrapper, which carries data-state="open" | "closed". */
function panel(page: Page) {
	return page.locator('[data-slot="side-panel"]');
}

/** The panel wrapper's current width in px (0 when closed on a wide screen). */
async function panelWidth(page: Page) {
	return (await panel(page).boundingBox())?.width ?? 0;
}

/**
 * Count the panel's width transitions from now on (the listener sits on the document, so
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

	test('all three columns share one header line: titles and buttons line up', async ({ page }) => {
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

		const toggle = await page.getByRole('button', { name: 'Toggle Sidebar' }).boundingBox();
		const close = await page.getByRole('button', { name: 'Close Explore' }).boundingBox();
		expect(close?.y).toBe(toggle?.y);
		expect(close?.height).toBe(toggle?.height);
		expect(close?.width).toBe(toggle?.width);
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

	test('✕ closes the panel', async ({ page }) => {
		await open(page, '/cart');
		await page.getByRole('button', { name: 'Close Cart' }).click();
		await expect(panel(page)).toHaveAttribute('data-state', 'closed');
		await expect.poll(() => panelWidth(page)).toBe(0);
	});

	test('another tab, with the panel closed: goes there and slides the panel open', async ({
		page
	}) => {
		await open(page, '/');
		await navLink(page, 'Explore').click();
		await expect.poll(() => panelWidth(page)).toBe(0);
		const slides = await countPanelSlides(page);

		await navLink(page, 'Cart').click();
		await expect(page).toHaveURL(/\/cart$/);
		await expect(page.getByRole('heading', { name: 'Cart', level: 1 })).toBeVisible();
		await expect(panel(page)).toHaveAttribute('data-state', 'open');
		await expect.poll(() => panelWidth(page)).toBe(PANEL_WIDTH);
		expect(await slides()).toBe(1);
	});

	test('another tab, with the panel open: the panel stays open', async ({ page }) => {
		await open(page, '/');
		await navLink(page, 'Orders').click();
		await expect(page).toHaveURL(/\/orders$/);
		await expect(page.getByRole('heading', { name: 'Orders', level: 2 })).toBeVisible();
		expect(await panelWidth(page)).toBe(PANEL_WIDTH);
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

	test('the nav floats at the bottom, inside the screen, with the sidebar gone', async ({
		page
	}) => {
		await open(page, '/sell/products');
		await expect(page.locator('[data-slot="sidebar"]')).toHaveCount(0);
		const bar = page.getByRole('navigation', { name: 'Main' });
		await expect(bar).toBeVisible();

		const box = await bar.boundingBox();
		expect(box).not.toBeNull();
		// Floating: a gap below it and on both sides (16px gutters).
		expect(box!.y + box!.height).toBeLessThan(NARROW.height);
		expect(box!.x).toBeGreaterThanOrEqual(16);
		expect(box!.x + box!.width).toBeLessThanOrEqual(NARROW.width - 16);

		// Every label shows in full (the longest is "availability").
		const clipped = await bar
			.locator('a span')
			.evaluateAll((spans) => spans.filter((span) => span.scrollWidth > span.clientWidth).length);
		expect(clipped).toBe(0);
	});

	test('the panel covers the screen; the bar stays on top and closes it', async ({ page }) => {
		await open(page, '/');
		await expect(panel(page)).toHaveAttribute('data-state', 'open');
		expect(await panelWidth(page)).toBe(NARROW.width);

		// The bar sits above the full-screen panel, so its current tab can close it.
		await navLink(page, 'Explore').click();
		await expect(panel(page)).toBeHidden();
		await expect(page.getByRole('heading', { name: 'Explore', level: 1 })).toBeVisible();

		await navLink(page, 'Orders').click();
		await expect(page).toHaveURL(/\/orders$/);
		await expect(panel(page)).toBeVisible();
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

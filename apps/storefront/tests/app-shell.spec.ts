import { expect, test, type Page } from '@playwright/test';

/**
 * The app shell's two sidebars, on the dev preview route (/dev/app-shell), which fills
 * them with placeholder content:
 * - primary sidebar (nav): wide only; collapses to icons; remembered across reloads
 * - secondary panel: opens and closes; beside the page when wide, full screen when narrow
 */
const PREVIEW = '/dev/app-shell/offers';
const WIDE = { width: 1280, height: 800 };
const NARROW = { width: 390, height: 844 };

/** Load the preview and wait for hydration, so clicks reach Svelte's handlers. */
async function openPreview(page: Page) {
	await page.goto(PREVIEW);
	await page.waitForLoadState('networkidle');
}

test.describe('app shell, wide', () => {
	test.use({ viewport: WIDE });

	test('primary sidebar shows the nav and marks only the current tab', async ({ page }) => {
		await openPreview(page);
		await expect(page.getByRole('link', { name: 'Offers' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		await expect(page.getByRole('link', { name: 'Sales' })).not.toHaveAttribute('aria-current');
		await expect(page.getByRole('link', { name: 'Sales' })).not.toHaveAttribute('data-active');
	});

	test('primary sidebar collapses to icons and stays collapsed after a reload', async ({
		page
	}) => {
		await openPreview(page);
		const sidebar = page.locator('[data-slot="sidebar"]');
		await expect(sidebar).toHaveAttribute('data-state', 'expanded');

		await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
		await expect(sidebar).toHaveAttribute('data-state', 'collapsed');

		await page.reload();
		await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
	});

	test('all three columns share one header line: titles and buttons line up', async ({ page }) => {
		await openPreview(page);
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
		const close = await page.getByRole('button', { name: 'Close Panel' }).boundingBox();
		expect(close?.y).toBe(toggle?.y);
		expect(close?.height).toBe(toggle?.height);
		expect(close?.width).toBe(toggle?.width);
	});

	test("the current tab's icon takes the theme color", async ({ page }) => {
		await openPreview(page);
		const iconColor = (name: string) =>
			page
				.getByRole('link', { name })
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

		expect(await iconColor('Offers')).toBe(themeColor);
		expect(await iconColor('Sales')).not.toBe(themeColor);
	});

	test('secondary panel closes with ✕ and opens again', async ({ page }) => {
		await openPreview(page);
		const panel = page.getByRole('complementary', { name: 'Panel' });
		await expect(panel).toBeVisible();

		await page.getByRole('button', { name: 'Close Panel' }).click();
		await expect(panel).toHaveCount(0);

		await page.getByRole('button', { name: 'Open panel' }).click();
		await expect(panel).toBeVisible();
	});
});

test.describe('app shell, narrow', () => {
	test.use({ viewport: NARROW });

	test('primary sidebar is hidden; the panel covers the screen and closes', async ({ page }) => {
		await openPreview(page);
		await expect(page.getByRole('link', { name: 'Offers' })).toHaveCount(0);

		const panel = page.getByRole('complementary', { name: 'Panel' });
		await expect(panel).toBeVisible();
		expect((await panel.boundingBox())?.width).toBe(NARROW.width);

		await page.getByRole('button', { name: 'Close Panel' }).click();
		await expect(panel).toHaveCount(0);
		await expect(page.getByRole('heading', { name: 'Offers' })).toBeVisible();
	});
});

test('resizing across the breakpoint switches between the two arrangements', async ({ page }) => {
	await page.setViewportSize(WIDE);
	await openPreview(page);
	const offersLink = page.getByRole('link', { name: 'Offers' });
	const panel = page.getByRole('complementary', { name: 'Panel' });
	await expect(offersLink).toBeVisible();

	await page.setViewportSize(NARROW);
	await expect(offersLink).toHaveCount(0);
	expect((await panel.boundingBox())?.width).toBe(NARROW.width);

	await page.setViewportSize(WIDE);
	await expect(offersLink).toBeVisible();
	expect((await panel.boundingBox())?.width).toBeLessThan(WIDE.width / 2);
});

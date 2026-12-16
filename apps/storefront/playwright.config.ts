import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';
import { resolve } from 'path';

// Load .env.test if present (TEST_SELLER_SLUG override; no credentials needed)
dotenv.config({ path: resolve(import.meta.dirname, '.env.test'), quiet: true });

/**
 * True when the archived old-design specs (`tests/old/`) should run too.
 * Off by default so everyday runs stay fast; turn it on with
 * `npm run test:old` (which sets OLD_TESTS=1).
 */
const includeOldSpecs = process.env.OLD_TESTS === '1';

/**
 * Projects for the archived old design. `products.spec.ts` is the only spec
 * that needs a logged-in user, so the setup → authenticated → teardown chain
 * (create a test user via the Admin API, log in, delete the user) only runs
 * with them.
 */
const oldProjects = [
	// Old-design tests that don't require auth
	{
		name: 'old-public',
		testMatch: ['**/old/seller-page.spec.ts']
	},
	// 1. Create test user via Admin API + log in via browser → saves storageState
	{
		name: 'setup',
		testMatch: '**/setup/auth.setup.ts'
	},
	// 2. Tests that require a logged-in user — wait for setup to finish first
	{
		name: 'authenticated',
		dependencies: ['setup'],
		use: { storageState: '.playwright/user.json' },
		testMatch: ['**/old/products.spec.ts']
	},
	// 3. Delete the test user after all authenticated tests finish
	{
		name: 'teardown',
		dependencies: ['authenticated'],
		testMatch: '**/setup/auth.teardown.ts'
	}
];

export default defineConfig({
	testDir: './tests',
	fullyParallel: false,
	// Two at a time: at the default (5 here) the Vendure server runs out of dev-database
	// connections (the pooler allows 15, "max clients reached") and random tests time out.
	// With 2, the whole suite passes (2026-12-16).
	workers: 2,
	reporter: 'list',
	use: {
		baseURL: 'http://localhost:5180',
		trace: 'on-first-retry'
	},
	projects: [
		// Current-design tests (none of them need a logged-in user)
		{
			name: 'public',
			testMatch: [
				'**/auth.spec.ts',
				'**/offer-parity.spec.ts',
				'**/app-shell.spec.ts',
				'**/explore-map.spec.ts',
				'**/explore-list.spec.ts'
			]
		},
		...(includeOldSpecs ? oldProjects : [])
	]
});

/**
 * The storefront's environment variables (SvelteKit 3: read them from `$app/env/public` or
 * `$app/env/private`). Set them in `apps/storefront/.env`.
 */
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_MAPTILER_KEY: {
		public: true,
		static: true,
		description:
			"MapTiler key for the satellite map (MapTiler's hybrid style). Sent to the browser, so restrict it to the app's domains in MapTiler's dashboard. Optional: without it, the map uses free USGS imagery.",
		// Optional: unset or empty means no key.
		schema: (value) => value || undefined
	}
});

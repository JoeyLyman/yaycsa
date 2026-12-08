// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { VendureClient } from '#lib/api/vendure.ts';

declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			vendure: VendureClient;
		}
		// interface PageData {}
		/** Shallow-routing state (pushState), so the browser's back button can close overlays. */
		interface PageState {
			/** Explore: the phone's full-screen search screen is open. */
			searchOpen?: boolean;
			/**
			 * Explore: the sheets stacked on top of the list (design/explore.md, "Opening a
			 * business"), bottom first: a business (`id` = its slug, also in the address), a
			 * market / pickup spot (`id` = its key) or one of a business's offers (`id` = its
			 * slug and the offer, see offerSheetId). Each remembers where the map was before it
			 * opened, so closing it puts the map back.
			 */
			exploreLayers?: {
				kind: 'business' | 'location' | 'offer';
				id: string;
				viewBefore?: { center: [number, number]; zoom: number };
			}[];
		}
		// interface Platform {}
	}
}

export {};

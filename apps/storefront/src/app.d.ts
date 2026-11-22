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
		}
		// interface Platform {}
	}
}

export {};

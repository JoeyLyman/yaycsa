/**
 * Load Explore's demo data (src/lib/api/demo-data/) into the dev database through the Admin
 * API (design/explore.md, "Demo data"): one Seller per business, with its businessKinds, and
 * every location.
 *
 * Re-runnable. Businesses are matched by slug: created if missing, kinds updated if not (GTF
 * is one of them). Each demo business's locations are deleted and created again from the
 * file. Nothing else in the database is touched.
 *
 * Run from apps/storefront, with the Vendure server running:
 *   npm run seed:demo
 * Against another server:
 *   VENDURE_ADMIN_API_URL=http://localhost:3002/admin-api npm run seed:demo
 */
import { demoBusinesses, demoLocations } from '../src/lib/api/demo-data/index.ts';

const ADMIN_API_URL = process.env.VENDURE_ADMIN_API_URL ?? 'http://localhost:3000/admin-api';
const ADMIN_USERNAME = process.env.VENDURE_ADMIN_USERNAME ?? 'superadmin';
const ADMIN_PASSWORD = process.env.VENDURE_ADMIN_PASSWORD ?? 'superadmin';

/** The superadmin session, once logged in. */
let token: string | undefined;

/** Send one Admin API request; throws on GraphQL errors. */
async function admin<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
	const response = await fetch(ADMIN_API_URL, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			...(token ? { Authorization: `Bearer ${token}` } : {})
		},
		body: JSON.stringify({ query, variables })
	});
	token = response.headers.get('vendure-auth-token') ?? token;
	const json = (await response.json()) as { data?: T; errors?: { message: string }[] };
	if (json.errors?.length) throw new Error(json.errors.map((error) => error.message).join('; '));
	return json.data as T;
}

const login = await admin<{ login: { id?: string; message?: string } }>(
	`mutation ($username: String!, $password: String!) {
		login(username: $username, password: $password) {
			... on CurrentUser { id }
			... on ErrorResult { message }
		}
	}`,
	{ username: ADMIN_USERNAME, password: ADMIN_PASSWORD }
);
if (!login.login.id) throw new Error(`Login failed: ${login.login.message}`);

// Businesses: one Seller each, matched by slug.
const existing = await admin<{
	sellers: { items: { id: string; customFields: { slug: string | null } }[] };
}>(`query { sellers(options: { take: 1000 }) { items { id customFields { slug } } } }`);
/** Seller id by slug, for every seller that has a slug. */
const sellerIdBySlug = new Map(
	existing.sellers.items
		.filter((seller) => seller.customFields.slug)
		.map((seller) => [seller.customFields.slug as string, seller.id])
);

let createdBusinesses = 0;
let updatedBusinesses = 0;
for (const business of demoBusinesses) {
	const id = sellerIdBySlug.get(business.slug);
	if (id) {
		await admin(`mutation ($input: UpdateSellerInput!) { updateSeller(input: $input) { id } }`, {
			input: { id, customFields: { businessKinds: business.businessKinds } }
		});
		updatedBusinesses++;
	} else {
		const created = await admin<{ createSeller: { id: string } }>(
			`mutation ($input: CreateSellerInput!) { createSeller(input: $input) { id } }`,
			{
				input: {
					name: business.name,
					customFields: { slug: business.slug, businessKinds: business.businessKinds }
				}
			}
		);
		sellerIdBySlug.set(business.slug, created.createSeller.id);
		createdBusinesses++;
	}
}

/** A demo business's seller id; every slug the data points at must be a demo business. */
function sellerId(slug: string): string {
	const id = sellerIdBySlug.get(slug);
	if (!id) throw new Error(`No seller for slug '${slug}'`);
	return id;
}

// Locations: delete each demo business's, then create them all from the file.
let deletedLocations = 0;
for (const business of demoBusinesses) {
	const actingSellerId = sellerId(business.slug);
	const { locations } = await admin<{ locations: { id: string }[] }>(
		`query ($sellerId: ID!) { locations(createdBySellerId: $sellerId) { id } }`,
		{ sellerId: actingSellerId }
	);
	for (const location of locations) {
		await admin(
			`mutation ($id: ID!, $actingSellerId: ID!) {
				deleteLocation(id: $id, actingSellerId: $actingSellerId) { result }
			}`,
			{ id: location.id, actingSellerId }
		);
		deletedLocations++;
	}
}

// The file's `key` isn't stored: it only links fulfillment options to places in the file.
for (const location of demoLocations) {
	await admin(
		`mutation ($input: CreateLocationInput!, $actingSellerId: ID!) {
			createLocation(input: $input, actingSellerId: $actingSellerId) { id }
		}`,
		{
			actingSellerId: sellerId(location.createdBySlug),
			input: {
				businessSellerId: location.businessSlug ? sellerId(location.businessSlug) : null,
				locationName: location.locationName,
				locationKind: location.locationKind,
				addressLine1: location.addressLine1,
				city: location.city,
				region: location.region,
				postalCode: location.postalCode,
				point: location.point,
				isMainLocationOfBusiness: location.isMainLocationOfBusiness,
				isShownOnPublicMap: location.isShownOnPublicMap,
				otherSellersCanUse: location.otherSellersCanUse
			}
		}
	);
}

console.log(
	`Businesses: ${createdBusinesses} created, ${updatedBusinesses} updated. ` +
		`Locations: ${deletedLocations} deleted, ${demoLocations.length} created.`
);

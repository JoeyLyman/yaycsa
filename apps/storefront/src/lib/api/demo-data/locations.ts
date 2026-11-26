import type { DemoLocation, LocationKind, OtherSellersCanUse } from './types.ts';

/** The fields most records share, so each line below holds only what differs. */
type Place = {
	key: string;
	name: string;
	kind: LocationKind;
	/** [longitude, latitude] */
	at: [number, number];
	city: string;
	address?: string;
	postalCode?: string;
};

/**
 * A business's own place. Created by the business itself; the first one listed for a
 * business is its main location (its pin on Explore, and what distance is measured to).
 */
function own(
	businessSlug: string,
	place: Place,
	isMain = true,
	otherSellersCanUse: OtherSellersCanUse = 'nobody'
): DemoLocation {
	return {
		key: place.key,
		createdBySlug: businessSlug,
		locationName: place.name,
		locationKind: place.kind,
		addressLine1: place.address,
		city: place.city,
		region: 'OR',
		postalCode: place.postalCode,
		point: { type: 'Point', coordinates: place.at },
		isMainLocationOfBusiness: isMain,
		isShownOnPublicMap: true,
		otherSellersCanUse
	};
}

/**
 * A spot a seller added for its pickups (a market, a CSA pickup): never its main location,
 * and usually open to other sellers too.
 */
function shared(
	createdBySlug: string,
	place: Place,
	otherSellersCanUse: OtherSellersCanUse
): DemoLocation {
	return {
		key: place.key,
		createdBySlug,
		locationName: place.name,
		locationKind: place.kind,
		addressLine1: place.address,
		city: place.city,
		region: 'OR',
		postalCode: place.postalCode,
		point: { type: 'Point', coordinates: place.at },
		isMainLocationOfBusiness: false,
		isShownOnPublicMap: true,
		otherSellersCanUse
	};
}

const gtf = 'gathering-together-farm';

/**
 * Every place on the demo map.
 *
 * Points come from OpenStreetMap (Nominatim) and the US Census geocoder, looked up 2026-11-22
 * from each business's address. Where a farm's own site gives no street address, the pin is at
 * its town ("town only" below). Portland CSA pickups are hosts' homes, so they sit on the
 * street or neighborhood, never an address (Joe, 2026-11-22).
 */
export const demoLocations: DemoLocation[] = [
	// Gathering Together Farm: the farm, farmstand and lunch restaurant share one place.
	own(gtf, {
		key: gtf,
		name: 'The farm',
		kind: 'farm',
		at: [-123.373359, 44.53177],
		city: 'Philomath',
		address: '25159 Grange Hall Rd',
		postalCode: '97370'
	}),

	// Corvallis
	own('del-alma', {
		key: 'del-alma',
		name: 'Del Alma',
		kind: 'restaurant',
		at: [-123.261148, 44.559741],
		city: 'Corvallis',
		address: '136 SW Washington Ave',
		postalCode: '97333'
	}),
	own('tacovino', {
		key: 'tacovino',
		name: 'TacoVino',
		kind: 'restaurant',
		at: [-123.259099, 44.564075],
		city: 'Corvallis',
		address: '151 NW Monroe Ave',
		postalCode: '97330'
	}),
	own('squirrels-tavern', {
		key: 'squirrels-tavern',
		name: "Squirrel's Tavern",
		kind: 'restaurant',
		at: [-123.260162, 44.564017],
		city: 'Corvallis',
		address: '100 SW 2nd St',
		postalCode: '97333'
	}),
	own('first-alternative-coop', {
		key: 'first-alternative-coop-south',
		name: 'South store',
		kind: 'store',
		at: [-123.264854, 44.553917],
		city: 'Corvallis',
		address: '1007 SE 3rd St',
		postalCode: '97333'
	}),
	own(
		'first-alternative-coop',
		{
			key: 'first-alternative-coop-north',
			name: 'North store',
			kind: 'store',
			at: [-123.282631, 44.578732],
			city: 'Corvallis',
			address: '2855 NW Grant Ave',
			postalCode: '97330'
		},
		false
	),
	own('market-of-choice', {
		key: 'market-of-choice',
		name: 'Corvallis store',
		kind: 'store',
		at: [-123.257279, 44.587928],
		city: 'Corvallis',
		address: '922 NW Circle Blvd',
		postalCode: '97330'
	}),

	// Portland
	own('tacovore', {
		key: 'tacovore',
		name: 'Tacovore',
		kind: 'restaurant',
		at: [-122.624646, 45.548442],
		city: 'Portland',
		address: '3707 NE Fremont St',
		postalCode: '97212'
	}),
	own('coquine', {
		key: 'coquine',
		name: 'Coquine',
		kind: 'restaurant',
		at: [-122.592382, 45.517049],
		city: 'Portland',
		address: '6839 SE Belmont St',
		postalCode: '97215'
	}),
	// Inside Providore Fine Foods (Joe, 2026-11-26); the Census matched the street address.
	own('rubinette', {
		key: 'rubinette',
		name: 'Rubinette',
		kind: 'restaurant',
		at: [-122.641938, 45.527228],
		city: 'Portland',
		address: '2340 NE Sandy Blvd',
		postalCode: '97232'
	}),
	own('tastebud', {
		key: 'tastebud',
		name: 'Tastebud',
		kind: 'restaurant',
		at: [-122.712622, 45.468394],
		city: 'Portland',
		address: '7783 SW Capitol Hwy',
		postalCode: '97219'
	}),
	own('higgins', {
		key: 'higgins',
		name: 'Higgins',
		kind: 'restaurant',
		at: [-122.682007, 45.515571],
		city: 'Portland',
		address: '1239 SW Broadway',
		postalCode: '97205'
	}),
	own('red-sauce-pizza', {
		key: 'red-sauce-pizza',
		name: 'Red Sauce Pizza',
		kind: 'restaurant',
		at: [-122.61523, 45.548394],
		city: 'Portland',
		address: '4641 NE Fremont St',
		postalCode: '97213'
	}),
	own('lovelys-fifty-fifty', {
		key: 'lovelys-fifty-fifty',
		name: "Lovely's Fifty Fifty",
		kind: 'restaurant',
		at: [-122.675725, 45.552922],
		city: 'Portland',
		address: '4039 N Mississippi Ave',
		postalCode: '97227'
	}),
	own('coopers-hall', {
		key: 'coopers-hall',
		name: 'Coopers Hall',
		kind: 'restaurant',
		at: [-122.659512, 45.519887],
		city: 'Portland',
		address: '404 SE 6th Ave',
		postalCode: '97214'
	}),
	// On request: GTF's Portland CSA picks up here.
	own(
		'g-love',
		{
			key: 'g-love',
			name: 'G-Love',
			kind: 'restaurant',
			at: [-122.694994, 45.534316],
			city: 'Portland',
			address: '1615 NW 21st Ave',
			postalCode: '97209'
		},
		true,
		'on_request'
	),
	own('shalom-yall', {
		key: 'shalom-yall',
		name: "Shalom Y'all",
		kind: 'restaurant',
		at: [-122.664558, 45.515229],
		city: 'Portland',
		address: '117 SE Taylor St',
		postalCode: '97214'
	}),
	own('yalla', {
		key: 'yalla',
		name: 'Yalla',
		kind: 'restaurant',
		at: [-122.713829, 45.467639],
		city: 'Portland',
		address: '7850 SW Capitol Hwy',
		postalCode: '97219'
	}),
	own('kens-artisan-pizza', {
		key: 'kens-artisan-pizza',
		name: "Ken's Artisan Pizza",
		kind: 'restaurant',
		at: [-122.637156, 45.520604],
		city: 'Portland',
		address: '304 SE 28th Ave',
		postalCode: '97214'
	}),
	own('harlow', {
		key: 'harlow',
		name: 'Harlow',
		kind: 'restaurant',
		at: [-122.625229, 45.504938],
		city: 'Portland',
		address: '3715 SE Division St',
		postalCode: '97202'
	}),
	own('baker-and-spice', {
		key: 'baker-and-spice',
		name: 'Baker & Spice',
		kind: 'restaurant',
		at: [-122.694973, 45.478069],
		city: 'Portland',
		address: '6330 SW Capitol Hwy',
		postalCode: '97239'
	}),
	own('grand-central-bakery', {
		key: 'grand-central-bakery',
		name: 'Hawthorne cafe',
		kind: 'restaurant',
		at: [-122.642624, 45.511872],
		city: 'Portland',
		address: '2230 SE Hawthorne Blvd',
		postalCode: '97214'
	}),
	own('obon', {
		key: 'obon',
		name: 'Obon Shokudo',
		kind: 'restaurant',
		at: [-122.660511, 45.517553],
		city: 'Portland',
		address: '720 SE Grand Ave',
		postalCode: '97214'
	}),
	own('multnomah-whiskey-library', {
		key: 'multnomah-whiskey-library',
		name: 'Multnomah Whiskey Library',
		kind: 'restaurant',
		at: [-122.683437, 45.520986],
		city: 'Portland',
		address: '1124 SW Alder St',
		postalCode: '97205'
	}),
	own('peoples-food-coop', {
		key: 'peoples-food-coop',
		name: "People's Food Co-op",
		kind: 'store',
		at: [-122.644917, 45.500851],
		city: 'Portland',
		address: '3029 SE 21st Ave',
		postalCode: '97202'
	}),
	own('alberta-coop', {
		key: 'alberta-coop',
		name: 'Alberta Co-op',
		kind: 'store',
		at: [-122.649534, 45.558942],
		city: 'Portland',
		address: '1500 NE Alberta St',
		postalCode: '97211'
	}),

	// Coast
	own('oceana-coop', {
		key: 'oceana-coop',
		name: 'Oceana Natural Foods Co-op',
		kind: 'store',
		at: [-124.051063, 44.635058],
		city: 'Newport',
		address: '159 SE 2nd St',
		postalCode: '97365'
	}),

	// Distributors
	own('organically-grown-company', {
		key: 'organically-grown-company-portland',
		name: 'Portland warehouse',
		kind: 'distributor',
		at: [-122.456905, 45.54499],
		city: 'Portland',
		address: '20078 NE Sandy Blvd',
		postalCode: '97230'
	}),
	own(
		'organically-grown-company',
		{
			key: 'organically-grown-company-eugene',
			name: 'Eugene warehouse',
			kind: 'distributor',
			at: [-123.158404, 44.091745],
			city: 'Eugene',
			address: '1800B Prairie Rd',
			postalCode: '97402'
		},
		false
	),
	// Town only: its site gives a phone and email but no address.
	own('gorge-farmer-collective', {
		key: 'gorge-farmer-collective',
		name: 'Gorge Farmer Collective',
		kind: 'distributor',
		at: [-121.5215, 45.7054],
		city: 'Hood River'
	}),
	own('our-table', {
		key: 'our-table',
		name: 'The farm and farm store',
		kind: 'farm',
		at: [-122.815918, 45.338958],
		city: 'Sherwood',
		address: '13390 SW Morgan Rd',
		postalCode: '97140'
	}),

	// Neighboring farms
	own('groundwork-organics', {
		key: 'groundwork-organics',
		name: 'The farm',
		kind: 'farm',
		at: [-123.150969, 44.14269],
		city: 'Junction City',
		address: '91360 River Rd'
	}),
	own('deck-family-farm', {
		key: 'deck-family-farm',
		name: 'The farm',
		kind: 'farm',
		at: [-123.347523, 44.223118],
		city: 'Junction City',
		address: '25362 High Pass Rd',
		postalCode: '97448'
	}),
	own('sunrise-organic-farm', {
		key: 'sunrise-organic-farm',
		name: 'The farm',
		kind: 'farm',
		at: [-123.099019, 44.658885],
		city: 'Albany',
		address: '429 North Nebergall Loop NE',
		postalCode: '97321'
	}),
	own('berkeys-blueberries', {
		key: 'berkeys-blueberries',
		name: 'The farm',
		kind: 'farm',
		at: [-122.869832, 44.517901],
		city: 'Lebanon',
		address: '32589 Berlin Rd',
		postalCode: '97355'
	}),
	own('anchor-ranch-farm', {
		key: 'anchor-ranch-farm',
		name: 'The farm',
		kind: 'farm',
		at: [-122.833414, 44.704473],
		city: 'Scio',
		address: '39463 OR-226',
		postalCode: '97374'
	}),
	own('fraga-farmstead-creamery', {
		key: 'fraga-farmstead-creamery',
		name: 'The farm',
		kind: 'farm',
		at: [-123.23928, 45.59528],
		city: 'Gales Creek',
		address: '54655 NW Old Wilson River Rd',
		postalCode: '97117'
	}),
	own('lady-lane-farm', {
		key: 'lady-lane-farm',
		name: 'The farm stand',
		kind: 'farm',
		at: [-122.598065, 45.22369],
		city: 'Mulino',
		address: 'S Mulino Rd',
		postalCode: '97042'
	}),
	own('kiyokawa-family-orchards', {
		key: 'kiyokawa-family-orchards',
		name: 'The orchard and farm stand',
		kind: 'farm',
		at: [-121.596455, 45.497004],
		city: 'Parkdale',
		address: '5625 Hutson Dr',
		postalCode: '97041'
	}),
	// Town only: Helvetia ("a 6th generation Century Farm in Helvetia"), Troutdale, Philomath (a P.O. box), Forest Grove.
	own('helvetia-creamery', {
		key: 'helvetia-creamery',
		name: 'The farm',
		kind: 'farm',
		at: [-122.917326, 45.595671],
		city: 'Helvetia'
	}),
	own('winters-farms', {
		key: 'winters-farms',
		name: 'The farm',
		kind: 'farm',
		at: [-122.387313, 45.539286],
		city: 'Troutdale'
	}),
	own('totum-farm', {
		key: 'totum-farm',
		name: 'The farm',
		kind: 'farm',
		at: [-123.367613, 44.540001],
		city: 'Philomath'
	}),
	own('westwind-gardens', {
		key: 'westwind-gardens',
		name: 'The farm',
		kind: 'farm',
		at: [-123.111055, 45.51904],
		city: 'Forest Grove'
	}),
	// Address from memory, not on its site; the Census matched it on Highway 20 between Corvallis and Albany.
	own('midway-farms', {
		key: 'midway-farms',
		name: 'The farm stand',
		kind: 'farm',
		at: [-123.180339, 44.63682],
		city: 'Albany',
		address: '6980 US-20',
		postalCode: '97321'
	}),

	// Farmers markets: one shared pin each, added by the first seller to use it.
	shared(
		gtf,
		{
			key: 'psu-farmers-market',
			name: 'PSU Farmers Market',
			kind: 'farmers_market',
			at: [-122.684854, 45.512273],
			city: 'Portland',
			address: 'SW Park Ave & Montgomery St',
			postalCode: '97201'
		},
		'anyone'
	),
	// Placed by hand at the cross streets the market lists (1st & Jackson).
	shared(
		gtf,
		{
			key: 'corvallis-farmers-market',
			name: 'Corvallis Saturday Farmers Market',
			kind: 'farmers_market',
			at: [-123.2582, 44.5652],
			city: 'Corvallis',
			address: 'NW 1st St & NW Jackson Ave'
		},
		'anyone'
	),
	shared(
		gtf,
		{
			key: 'beaverton-farmers-market',
			name: 'Beaverton Farmers Market',
			kind: 'farmers_market',
			at: [-122.805197, 45.484414],
			city: 'Beaverton',
			address: 'SW Hall Blvd & 5th St',
			postalCode: '97005'
		},
		'anyone'
	),
	// Town only: the market's exact spot wasn't found; this is Newport City Hall.
	shared(
		gtf,
		{
			key: 'newport-farmers-market',
			name: 'Newport Farmers Market',
			kind: 'farmers_market',
			at: [-124.053515, 44.63433],
			city: 'Newport'
		},
		'anyone'
	),
	shared(
		gtf,
		{
			key: 'hillsdale-farmers-market',
			name: 'Hillsdale Farmers Market',
			kind: 'farmers_market',
			at: [-122.693094, 45.479646],
			city: 'Portland',
			postalCode: '97239'
		},
		'anyone'
	),
	// Placed by hand at the cross streets the market lists (Water & Ferry).
	shared(
		'berkeys-blueberries',
		{
			key: 'albany-farmers-market',
			name: 'Albany Saturday Farmers Market',
			kind: 'farmers_market',
			at: [-123.1068, 44.6395],
			city: 'Albany',
			address: 'Water Ave & Ferry St'
		},
		'anyone'
	),
	shared(
		'groundwork-organics',
		{
			key: 'king-farmers-market',
			name: 'King Farmers Market',
			kind: 'farmers_market',
			at: [-122.658628, 45.557482],
			city: 'Portland',
			address: 'NE 7th Ave & Wygant St',
			postalCode: '97211'
		},
		'anyone'
	),
	shared(
		'groundwork-organics',
		{
			key: 'shemanski-farmers-market',
			name: 'Shemanski Park Farmers Market',
			kind: 'farmers_market',
			at: [-122.682125, 45.51737],
			city: 'Portland',
			address: 'SW Park Ave',
			postalCode: '97258'
		},
		'anyone'
	),

	// GTF's CSA pickups (gatheringtogetherfarm.com/pick-up-locations, read 2026-11-22).
	// NW Hills Community Church's address is from Joe (2026-11-26), matched by the Census.
	shared(
		gtf,
		{
			key: 'csa-nw-hills-community-church',
			name: 'NW Hills Community Church CSA pickup',
			kind: 'pickup_spot',
			at: [-123.287519, 44.593317],
			city: 'Corvallis',
			address: '3300 NW Walnut Blvd',
			postalCode: '97330'
		},
		'nobody'
	),
	shared(
		gtf,
		{
			key: 'csa-newport',
			name: 'Newport Wednesday CSA pickup',
			kind: 'pickup_spot',
			at: [-124.053442, 44.636755],
			city: 'Newport'
		},
		'nobody'
	),
	shared(
		gtf,
		{
			key: 'csa-spring-garden-park',
			name: 'Spring Garden Park CSA pickup',
			kind: 'pickup_spot',
			at: [-122.710888, 45.462638],
			city: 'Portland'
		},
		'nobody'
	),
	shared(
		gtf,
		{
			key: 'csa-ne-hassalo',
			name: 'NE Hassalo St CSA pickup',
			kind: 'pickup_spot',
			at: [-122.534765, 45.530413],
			city: 'Portland'
		},
		'nobody'
	),
	shared(
		gtf,
		{
			key: 'csa-sellwood-community-house',
			name: 'Sellwood Community House CSA pickup',
			kind: 'pickup_spot',
			at: [-122.651661, 45.464978],
			city: 'Portland',
			address: '1436 SE Spokane St',
			postalCode: '97202'
		},
		'nobody'
	),
	shared(
		gtf,
		{
			key: 'csa-se-25th',
			name: 'SE 25th Ave CSA pickup',
			kind: 'pickup_spot',
			at: [-122.640581, 45.492046],
			city: 'Portland'
		},
		'nobody'
	),
	shared(
		gtf,
		{
			key: 'csa-irvington',
			name: 'Irvington CSA pickup',
			kind: 'pickup_spot',
			at: [-122.648938, 45.541983],
			city: 'Portland'
		},
		'nobody'
	)
];

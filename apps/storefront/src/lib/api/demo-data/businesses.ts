import type { DemoBusiness } from './types.ts';

/** A Squarespace-hosted photo, asked for at a card-friendly width. */
function squarespace(url: string): string {
	return `${url}?format=750w`;
}

/** A Wix-hosted photo by its media file name (e.g. "279c2d_…~mv2.jpg"), cropped to 4:3. */
function wix(media: string): string {
	return `https://static.wixstatic.com/media/${media}/v1/fill/w_640,h_480,al_c,q_80/${media}`;
}

/**
 * Every demo business: GTF, the businesses it sells to, and real neighboring farms (Joe,
 * 2026-11-22). Photos are linked from each business's own website (read 2026-11-22), for
 * Joe to look at locally; none are copied into the repo. Show them with
 * `referrerpolicy="no-referrer"`: some sites (farmalbany.com) refuse photos asked for from
 * another site's page. All 113 links loaded as images on 2026-11-22.
 *
 * 70 more were added on 2026-12-20, after each business's first ones, from the same sites,
 * so its offers and people's reviews have photos of their own (photos.ts deals them out):
 * real photos only (no logos, ads, drawings or text), 500px+ wide, none a copy of another.
 * Four that weren't photos were dropped (Deck's logo, Market of Choice's logo card, two of
 * Lovely's drawings).
 *
 * Rubinette has no photos: its website is now a parked domain.
 */
export const demoBusinesses: DemoBusiness[] = [
	{
		slug: 'gathering-together-farm',
		name: 'Gathering Together Farm',
		businessKinds: ['farm', 'restaurant', 'store'],
		website: 'https://www.gatheringtogetherfarm.com',
		photos: [
			wix('279c2d_0bab1ebde41148719d2379f14db35b95~mv2.jpg'),
			wix('279c2d_8d3a5f93528746c59d0f1bdbdb9a4ff5~mv2.jpg'),
			wix('279c2d_5aa8f4a8d0e944c2b40e8e3dc0e28291.jpg'),
			wix('279c2d_50c4a509fa5e4723a08a59e124f3c6e3.jpg'),
			wix('279c2d_37aa0b82072d4e789a5125977d80bdf1~mv2.jpg'),
			wix('279c2d_a1ea659419644f7fa0fdcf3955436a84~mv2.jpg'),
			wix('279c2d_83cbd56a6a064916ad8f6be23fabcdfe~mv2.jpg'),
			wix('279c2d_47e47ece3c594f9a8c7caa3b66d31523.jpg'),
			wix('279c2d_39664170a9d44e25a3140a3b462b8656~mv2.jpg')
		]
	},

	// Restaurants
	{
		slug: 'del-alma',
		name: 'Del Alma',
		businessKinds: ['restaurant'],
		website: 'https://delalmarestaurant.com',
		photos: [
			'https://delalmarestaurant.com/wp-content/uploads/2015/02/front-680x400.jpg',
			'https://delalmarestaurant.com/wp-content/uploads/2016/05/750_2935-Edit-680x400.jpg',
			'https://delalmarestaurant.com/wp-content/uploads/2016/05/Rhubarb-Glass-Slider-750_3005-680x400.jpg',
			'https://delalmarestaurant.com/wp-content/uploads/2015/02/wine-680x400.jpg'
		]
	},
	{
		slug: 'tacovino',
		name: 'TacoVino',
		businessKinds: ['restaurant'],
		website: 'https://www.tacovinocorvallis.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6594844d63c0b04d05fa033b/d4518511-cb46-457c-90de-7a0bda9e8f1c/IMG_1585.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6594844d63c0b04d05fa033b/a776af4e-e9d8-49c6-99e5-be7284df3b6e/IMG_3091.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6594844d63c0b04d05fa033b/20fa338c-4508-4ca6-b75b-baec040d7b60/IMG_3942.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6594844d63c0b04d05fa033b/293ae056-f380-4720-9854-678f2ff28d35/IMG_0615.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6594844d63c0b04d05fa033b/fa8d7910-094d-4f72-a81c-3165d659a7a4/Little.dinghy.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6594844d63c0b04d05fa033b/5f8adafe-7eea-4bd3-a524-b0fd8446387b/IMG_3171.jpg'
			)
		]
	},
	{
		slug: 'squirrels-tavern',
		name: "Squirrel's Tavern",
		businessKinds: ['restaurant'],
		website: 'https://www.squirrelstavern.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/64ebda208ab8be2cbaa25234/ec44d6d0-1f6e-4872-bbfd-ed5071ae1e2f/squirrelmural.jpg'
			)
		]
	},
	{
		slug: 'tacovore',
		name: 'Tacovore',
		businessKinds: ['restaurant'],
		website: 'https://www.tacovore.com',
		// Its site draws everything with JavaScript, so no photos came through.
		photos: []
	},
	{
		slug: 'coquine',
		name: 'Coquine',
		businessKinds: ['restaurant'],
		website: 'https://www.coquinepdx.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5542f93ce4b07d3650b2fed8/1530335023106-3U5O220ZKNVNRTEEYKXV/Coquine+Space-1+2.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5542f93ce4b07d3650b2fed8/1530336905284-R2IQUZWYEUSR37ZXT53O/Coquine_030_creditCarlyDiaz.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5542f93ce4b07d3650b2fed8/1530347886177-HRA5YSO1QUY95KJ7SI5V/Coquine_041LR_creditCarlyDiaz.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5542f93ce4b07d3650b2fed8/1530348090485-SBFL4KLH7PK50N127EBX/Coquine_049_creditCarlyDiaz.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5542f93ce4b07d3650b2fed8/1530349374753-PU7MUVZMQTKPING2SDXQ/Coquine_054LR_creditCarlyDiaz.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5542f93ce4b07d3650b2fed8/1530349447345-VZO994D3LGT10RM8XMQH/Coquine_063LR_creditCarlyDiaz.jpg'
			)
		]
	},
	{
		slug: 'rubinette',
		name: 'Rubinette',
		businessKinds: ['restaurant'],
		photos: []
	},
	{
		slug: 'tastebud',
		name: 'Tastebud',
		businessKinds: ['restaurant'],
		website: 'https://www.tastebudpdx.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/640786d20d973b64f61cd46b/59e1c2e7-0610-4d31-bc2e-fec349974c5a/tom+pizza.jpeg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/640786d20d973b64f61cd46b/6b03cfac-c455-4c59-b36b-c6ea84d2ad19/home+2.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/640786d20d973b64f61cd46b/5595583b-f2ee-4cc2-bd0a-6e8bbaf9062a/IMG_7543.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/640786d20d973b64f61cd46b/9bce4173-0382-4112-926d-46c3a5be4550/peach+pizza.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/640786d20d973b64f61cd46b/9d164e0c-3edb-49b7-bb4e-012feb78697f/44fef6c2-c5b9-dd54-8831-521f94218dca.jpg'
			)
		]
	},
	{
		slug: 'higgins',
		name: 'Higgins',
		businessKinds: ['restaurant'],
		website: 'https://higginsportland.com',
		photos: [
			'https://higginsportland.com/wp-content/uploads/2020/07/about.jpg',
			'https://higginsportland.com/wp-content/uploads/2020/05/sign-1024x576.jpg'
		]
	},
	{
		slug: 'red-sauce-pizza',
		name: 'Red Sauce Pizza',
		businessKinds: ['restaurant'],
		website: 'https://redsaucepizza.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5b15ae809d5abbbefd91fd7e/1528152630062-TATH0G8AX4P24E0NP5TE/homepizzaview2.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5b15ae809d5abbbefd91fd7e/373c248a-2e17-47bb-ace2-6aefdcc09784/IMG_6818.jpg'
			)
		]
	},
	{
		slug: 'lovelys-fifty-fifty',
		name: "Lovely's Fifty Fifty",
		businessKinds: ['restaurant'],
		website: 'https://lovelys5050.com',
		photos: [
			// Its other two pictures were line drawings, not photos (dropped 2026-12-20).
			'https://static1.squarespace.com/static/6a2cc1f9b7494c628cc6076e/t/6a6ba3f103db2e396148fccf/1785439217226/LovelysFiftyFifty_Pizza_12.JPG?format=750w'
		]
	},
	{
		slug: 'coopers-hall',
		name: 'Coopers Hall',
		businessKinds: ['restaurant'],
		website: 'https://www.coopershall.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/668332d802727f548a68a997/0dfbfd47-aa70-486a-a70b-c470ba3f914c/CoopersHall-DinnerParty-RayaJadePhotography-2.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/668332d802727f548a68a997/35927e7b-15ad-4fab-933a-603f10980a96/CoopersHallWinery-Kegs.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/668332d802727f548a68a997/19a5d99b-fe99-463b-b944-0d96eef17c80/Shelly%2BOwen-Our+Wedding+451.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/668332d802727f548a68a997/66080ef8-c902-46af-b872-3339acdc2e29/Till+Death+Do+We+Adventure448_websize.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/668332d802727f548a68a997/2650d05b-7eac-40ad-a3c9-007e1f8ac8cc/CoopersHall-Taps.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/668332d802727f548a68a997/61f9ba04-2a00-41eb-939c-326edf2552c2/CoopersHall-AlexeliVineyard-PinotNoirGrapes--IlanaFreddye.jpg'
			)
		]
	},
	{
		slug: 'g-love',
		name: 'G-Love',
		businessKinds: ['restaurant'],
		website: 'https://www.g-lovepdx.com',
		photos: [
			'https://static.spotapps.co/web/g-lovepdx--com/custom/party/private_parties_top_image_2_2.jpg',
			'https://static.spotapps.co/web/g-lovepdx--com/custom/party_section_image_1.jpg',
			'https://static.spotapps.co/web/g-lovepdx--com/custom/party_section_image_2.jpg',
			'https://static.spotapps.co/web/g-lovepdx--com/custom/video_cover.jpg'
		]
	},
	{
		slug: 'shalom-yall',
		name: "Shalom Y'all",
		businessKinds: ['restaurant'],
		website: 'https://www.shalomyallpdx.com',
		photos: [
			wix('a7d7b2_8ccb46e52cae403a9fc2695891458125~mv2.jpg'),
			wix('a7d7b2_01126cf6feca4ca7a6645cce99bf42bc~mv2.jpg'),
			wix('a7d7b2_748f157c50354f4b93c5afd64b182221~mv2.jpg'),
			wix('a7d7b2_302af0cdf2974a5ea9dfac590d818b75~mv2.jpg'),
			wix('a7d7b2_e3a0c4e03fdd4b5ca20f4fb93af3e746~mv2.jpg')
		]
	},
	{
		slug: 'yalla',
		name: 'Yalla',
		businessKinds: ['restaurant'],
		website: 'https://www.yallapdx.com',
		photos: [
			wix('a7d7b2_32595bb7082946ca833962c7b4a1d5fa~mv2.jpg'),
			wix('a7d7b2_90dee739047f4b65b53ad58103c9e5d3~mv2.jpg'),
			wix('a7d7b2_560e9a94ea4246829e01e49b4cac39aa~mv2.jpg'),
			wix('a7d7b2_4e81b7d042c94998a0ffe570e855c8b5~mv2.jpg'),
			wix('a7d7b2_a1ebc48a1b75457fac7b4af0b0b73a0c~mv2.jpg'),
			wix('a7d7b2_06404f690e9544fba3b7e85ed37754d2~mv2.jpg')
		]
	},
	{
		slug: 'kens-artisan-pizza',
		name: "Ken's Artisan Pizza",
		businessKinds: ['restaurant'],
		website: 'https://kensartisanpizza.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/69fd26ebc409011b0a90b2b5/1778198264321-AOSBPTHTZ76QOY9VD907/pizzeria-inside-out-beauty-1765-copy-1200x800.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/69fd26ebc409011b0a90b2b5/1778198251811-2QEIJGJ8XD1TZ928CWYW/L1000298%252B2.jpg'
			)
		]
	},
	{
		slug: 'harlow',
		name: 'Harlow',
		businessKinds: ['restaurant'],
		website: 'https://www.harlowpdx.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/64c0897f5a8a8a3aa0d5e12d/ba37f529-f959-4d21-ba59-cdb33939eee6/856A8236-edited.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/64c0897f5a8a8a3aa0d5e12d/3827ad0b-d741-4d00-81ed-3072a2cb6377/856A8461.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/64c0897f5a8a8a3aa0d5e12d/5fc09f68-ccc7-4333-8dbd-82af3d984012/856A8455.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/64c0897f5a8a8a3aa0d5e12d/5e0b7110-d988-4dd9-9c4a-ae1548f84e40/honey.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/64c0897f5a8a8a3aa0d5e12d/72e7523b-e6b5-4bc6-b372-66f750000fdc/856A8408.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/64c0897f5a8a8a3aa0d5e12d/1797358886594-EA65R0OCGHCPLXUM5GOZ/image-asset.jpeg'
			)
		]
	},
	{
		slug: 'baker-and-spice',
		name: 'Baker & Spice',
		businessKinds: ['restaurant'],
		website: 'https://bakerandspicebakery.com',
		photos: [
			'https://bakerandspicebakery.com/wp-content/uploads/2025/06/close-up-woman-dusting-sugar-powder-strawberry-tart-684x1024.jpg',
			'https://bakerandspicebakery.com/wp-content/uploads/2025/06/delicious-white-whole-grain-bread-high-view-684x1024.jpg',
			'https://bakerandspicebakery.com/wp-content/uploads/2025/06/midsection-chef-sprinkling-powdered-sugar-croissants-bakery-683x1024.jpg'
		]
	},
	{
		slug: 'grand-central-bakery',
		name: 'Grand Central Bakery',
		businessKinds: ['restaurant'],
		website: 'https://www.grandcentralbakery.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/615b9d0d43b58041892c2244/3d1b4557-fdb0-4008-b17a-cfdbb9f3e2ea/Hawthorne_Hero.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/615b9d0d43b58041892c2244/964883bf-73c8-4b17-a9ab-733b5c616f3c/cinnamon-grand-central-bakery-cafe.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/615b9d0d43b58041892c2244/df44a8d1-6097-4d1b-8138-65b7493c4909/Interiors-grand-central-bakery-cafe.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/615b9d0d43b58041892c2244/01ea21a3-e6c0-4aa7-9fdb-205953ede5d0/10-26-Grand-Central-Holiday-270.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/615b9d0d43b58041892c2244/c4c0f529-7b08-437b-906f-09a275ff2eb7/10-26-Grand-Central-Holiday-115.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/615b9d0d43b58041892c2244/ca63350b-8c7e-481d-b6c8-65f61a6b8414/10-26-Grand-Central-Holiday-111.JPG'
			)
		]
	},
	{
		slug: 'obon',
		name: 'Obon Shokudo',
		businessKinds: ['restaurant'],
		website: 'https://www.obonpdx.com',
		photos: ['https://www.obonpdx.com/uploads/b/21836540-6975-11ea-9180-15f83cb962c7/combo-1.png']
	},
	{
		slug: 'multnomah-whiskey-library',
		name: 'Multnomah Whiskey Library',
		businessKinds: ['restaurant'],
		website: 'https://www.multnomahwhiskeylibrary.com',
		photos: [
			'https://www.multnomahwhiskeylibrary.com/wp-content/uploads/9DkPkA/2022/12/cropped-Untitled-design-46.jpg',
			'https://www.multnomahwhiskeylibrary.com/wp-content/uploads/9DkPkA/2023/01/Untitled-design-47.jpg',
			'https://www.multnomahwhiskeylibrary.com/wp-content/uploads/9DkPkA/2023/01/Untitled-design-48.jpg',
			'https://www.multnomahwhiskeylibrary.com/wp-content/uploads/9DkPkA/2023/01/Top-5-premium-Whiskey-brands-in-Oregon.jpeg',
			'https://www.multnomahwhiskeylibrary.com/wp-content/uploads/9DkPkA/2022/12/Untitled-design-52.jpg'
		]
	},

	// Stores
	{
		slug: 'first-alternative-coop',
		name: 'First Alternative Co-op',
		businessKinds: ['store'],
		website: 'https://firstalt.coop',
		photos: [
			'https://firstalt.coop/wp-content/uploads/2026/03/COMSA-3.jpg',
			'https://firstalt.coop/wp-content/uploads/2026/04/I-Love-My-Co-op-Because.-Man-with-kid-scaled.jpg',
			'http://firstalt.coop/wp-content/uploads/2023/12/Commonplace_Farm-OGC-scaled.jpg',
			'http://firstalt.coop/wp-content/uploads/2020/07/South-Store-North-Entrance-w-Monument-Sign-rgb-scaled.jpg',
			'http://firstalt.coop/wp-content/uploads/2023/11/Co-op-Shoppers-4-scaled.jpg'
		]
	},
	{
		slug: 'market-of-choice',
		name: 'Market of Choice',
		businessKinds: ['store'],
		website: 'https://www.marketofchoice.com',
		photos: [
			'https://static.marketofchoice.com/uploads/2026/03/Supper-Club.jpg',
			'https://static.marketofchoice.com/uploads/2025/12/MoC-Content-Tile.jpg',
			'https://static.marketofchoice.com/uploads/2026/11/moc_holiday_feast.webp',
			'https://static.marketofchoice.com/uploads/2024/03/produce-2.jpg'
		]
	},
	{
		slug: 'peoples-food-coop',
		name: "People's Food Co-op",
		businessKinds: ['store'],
		website: 'https://peoples.coop',
		photos: [
			'https://static1.squarespace.com/static/54bf27a0e4b01f6b0cb3d81c/t/5c5c707bfa0d606d797eaab3/1549561989222/store1.jpg?format=750w',
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/54bf27a0e4b01f6b0cb3d81c/1461012730755-TCVETGFFA9XABHXP3T78/spring-2016.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/54bf27a0e4b01f6b0cb3d81c/1651090783459-HRBGTLJOZAEUECUBO8BN/bulk+gravity+bins.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/54bf27a0e4b01f6b0cb3d81c/1666126540171-3NQUGZUDQAI5FQLRL4B2/mural_1200x.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/54bf27a0e4b01f6b0cb3d81c/1475425926624-IG3UZTGY74UFPT5RCMS4/hfcrowd_sitebanner.JPG'
			)
		]
	},
	{
		slug: 'alberta-coop',
		name: 'Alberta Co-op',
		businessKinds: ['store'],
		website: 'https://www.albertagrocery.coop',
		// Its homepage only had flyers and icons.
		photos: []
	},
	{
		slug: 'oceana-coop',
		name: 'Oceana Natural Foods Co-op',
		businessKinds: ['store'],
		website: 'https://www.oceanafoods.org',
		photos: [
			'https://www.oceanafoods.org/wp-content/uploads/2017/08/Oceana-Natural-Foods-014.jpg',
			'https://www.oceanafoods.org/wp-content/uploads/2017/08/oceana-2012-039.jpg',
			'https://www.oceanafoods.org/wp-content/uploads/2017/08/phone-pics-1139.jpg',
			'https://www.oceanafoods.org/wp-content/uploads/2017/08/home2.jpg'
		]
	},

	// Distributors
	{
		slug: 'organically-grown-company',
		name: 'Organically Grown Company',
		businessKinds: ['distributor'],
		website: 'https://www.organicgrown.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5f15d8f94a714761c64e0a1a/1737921928997-DNUUDDKBNWXZZ8IY7F9B/OGC_Truck_Warehouse.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5f15d8f94a714761c64e0a1a/1737921966958-7IV22MK3IS166VS6AB7F/OGC_Lettuce.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5f15d8f94a714761c64e0a1a/1737921980555-RXS8HUN8IL8NWUPJ6DTQ/OGC_Tomato_War.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/5f15d8f94a714761c64e0a1a/9a13b34a-1cc8-4185-bfe8-7bcfef643f37/Homepage%2BPhoto%2B-%2Bif%2BVideo%2Bdoesn_t%2Bload.jpg'
			)
		]
	},
	{
		slug: 'gorge-farmer-collective',
		name: 'Gorge Farmer Collective',
		businessKinds: ['distributor'],
		website: 'https://www.gorgefarmers.com',
		photos: [
			wix('ae372f_4ed4a44d9e454c92b29c4a770cc9f6ef~mv2.jpg'),
			wix('ae372f_ce618939e5544bcfbec9fbc8bf8dee64~mv2.jpg'),
			wix('ae372f_d5a1985e0e8c4904bb4578634b88f398~mv2.jpg'),
			wix('f9107e_8e418d9c9c01451ead99cff950186eeb~mv2.jpg'),
			wix('f9107e_b7de5d5961864d77bc72415eb51c6c9b~mv2.png'),
			wix('ae372f_bdc5ea9461824c94886afe59d7a19800~mv2.jpg'),
			wix('ae372f_24fce32099604f2c9ba4d8977d93165a~mv2.jpg'),
			wix('ae372f_36f9fd3cf4fb446c854f98f7390488f7~mv2.jpg'),
			wix('ae372f_84985a3cc39943aa80bc843240afac35~mv2.jpeg')
		]
	},
	{
		slug: 'our-table',
		name: 'Our Table Cooperative',
		businessKinds: ['farm', 'distributor'],
		website: 'https://www.ourtable.us',
		// Its homepage only had a CSA poster.
		photos: ['https://www.ourtable.us/uploads/1/7/0/6/17066100/8783616_1_orig.jpg']
	},

	// Neighboring farms
	{
		slug: 'groundwork-organics',
		name: 'Groundwork Organics',
		businessKinds: ['farm'],
		website: 'https://groundworkorganics.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/58a72b7637c581c34cc5d4b0/1575217159226-HIVAU6P7M57K29D3YEIV/IMG_6356.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/58a72b7637c581c34cc5d4b0/1547483222796-0QWTZ8I0IEWDSL9HT16A/_MG_3652.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/58a72b7637c581c34cc5d4b0/1547675130647-VJQ4N5880RUC8SDP49EM/IMG_0080.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/58a72b7637c581c34cc5d4b0/1547675104795-WZEDQAP50UOQT8GUU345/IMG_0143.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/58a72b7637c581c34cc5d4b0/1547675169358-SHJY1DR3C241IC4L0U0X/IMG_0218.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/58a72b7637c581c34cc5d4b0/1547675169838-OENZNA0ISCBA0S602J43/IMG_0478.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/58a72b7637c581c34cc5d4b0/1547675289731-YHFZAOREMCTGNULRQETR/IMG_0905.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/58a72b7637c581c34cc5d4b0/1547675315648-6HVYH7I0VKV8RCQ1D9AY/IMG_2475.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/58a72b7637c581c34cc5d4b0/1547675272512-PKRFWONPQLDZOE4LKJ0L/IMG_2497.JPG'
			)
		]
	},
	{
		slug: 'deck-family-farm',
		name: 'Deck Family Farm',
		businessKinds: ['farm'],
		website: 'https://deckfamilyfarm.com',
		// Its logo was first here; it's left out now that there are photos (2026-12-20).
		photos: [
			wix('8986ea_96728725ee2b4228b6180e71979847ee~mv2.jpg'),
			wix('8986ea_19e4a14cfe634379920f8dbee7f97e70~mv2.jpg'),
			wix('8986ea_7089520754074af8b8da0d418060c547~mv2.jpg'),
			wix('8986ea_70cd752bb23b4fc18cb74a44da7bc2a6~mv2.png'),
			wix('8986ea_92c26e7e74f748fd8015050744032081~mv2.png')
		]
	},
	{
		slug: 'sunrise-organic-farm',
		name: 'Sunrise Organic Farm',
		businessKinds: ['farm'],
		website: 'https://farmalbany.com',
		photos: [
			'https://farmalbany.com/_d30c7d-img/2ba856e83ed8d886d73918ff.jpg',
			'https://farmalbany.com/_d30c7d-img/c90085483b7cef0458798900.jpg',
			'https://farmalbany.com/_d30c7d-img/83f8bdb3a29ce94c75dc6876.jpg',
			'https://farmalbany.com/_d30c7d-img/17bfc1ad0c3cc90a575b4553.jpg'
		]
	},
	{
		slug: 'berkeys-blueberries',
		name: "Berkey's Blueberries",
		businessKinds: ['farm'],
		website: 'https://www.berkeysblueberries.com',
		photos: [
			'https://www.berkeysblueberries.com/wp-content/uploads/2019/03/IMG_330912972-1.jpg',
			'https://www.berkeysblueberries.com/wp-content/uploads/2019/03/IMG_1063-1.jpg',
			'https://www.berkeysblueberries.com/wp-content/uploads/2019/03/378.jpg'
		]
	},
	{
		slug: 'anchor-ranch-farm',
		name: 'Anchor Ranch Farm',
		businessKinds: ['farm'],
		website: 'https://www.anchorranchfarm.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/59be9ec0f9a61e0f65bc349c/1552413104694-P7UMKIKUC0D7QHZMROEO/Chk+tractor+for+newsletter.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/59be9ec0f9a61e0f65bc349c/1552285079456-AHQURESBUUX47ECH433G/Geese.jpg'
			)
		]
	},
	{
		slug: 'fraga-farmstead-creamery',
		name: 'Fraga Farmstead Creamery',
		businessKinds: ['farm'],
		website: 'https://fragafarm.com',
		photos: [
			'https://cdn.shopify.com/s/files/1/0675/0024/5208/files/DSC_4607.jpg?v=1781744164&width=800',
			'https://cdn.shopify.com/s/files/1/0675/0024/5208/files/fraga-farm-cheeses.jpg?v=1700707944&width=800',
			'https://fragafarm.com/cdn/shop/files/DSC_4764.jpg?v=1748458259&width=800',
			'https://cdn.shopify.com/s/files/1/0675/0024/5208/files/Ingredients_Small_Balms_Fraga.png',
			'https://fragafarm.com/cdn/shop/collections/fraga-farms-goats-milk-caramels-gift-box.jpg',
			'https://fragafarm.com/cdn/shop/files/lise-with-goats-extended.jpg'
		]
	},
	{
		slug: 'lady-lane-farm',
		name: 'Lady Lane Farm',
		businessKinds: ['farm'],
		website: 'https://ladylanefarm.com',
		photos: [
			'https://img1.wsimg.com/isteam/ip/081dcbaa-c235-4776-b633-ae7737c3e39e/Klassy%202019%20label.JPG',
			'https://img1.wsimg.com/isteam/ip/081dcbaa-c235-4776-b633-ae7737c3e39e/blob-9201be0.png',
			'https://img1.wsimg.com/isteam/ip/081dcbaa-c235-4776-b633-ae7737c3e39e/garry%20cheese-d55cc90.jpg'
		]
	},
	{
		slug: 'kiyokawa-family-orchards',
		name: 'Kiyokawa Family Orchards',
		businessKinds: ['farm'],
		website: 'https://kiyokawafamilyorchards.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/602abdc3f6b7c4321ae37a76/4ea32df0-a14a-4038-b0de-5d1df095a0c6/Mt.Hood%26Apples.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/602abdc3f6b7c4321ae37a76/80881991-8bfc-4ff8-b4ce-ee95f6377d97/Farm+Stand1.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/602abdc3f6b7c4321ae37a76/0e34e3f8-d718-4ea4-9c2a-8fb482cd65a6/DSC_0681.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/602abdc3f6b7c4321ae37a76/bad26b0b-d77c-47fd-8ba8-8da8ac974907/DSC_0710.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/602abdc3f6b7c4321ae37a76/403ea3cf-966c-4871-9bf5-99af80c75882/DSC_0754.JPG'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/602abdc3f6b7c4321ae37a76/8f68b340-4944-4841-a2ab-77a56b5e75a5/Gingergold.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/602abdc3f6b7c4321ae37a76/dda20508-bd92-4e4f-90cc-4030427cd709/236821476_5797223753685687_2058563370553898405_n+%282%29.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/602abdc3f6b7c4321ae37a76/f3256ecc-093c-4f42-9f24-c5ac5203722a/IMG_6596+%282%29.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/602abdc3f6b7c4321ae37a76/ecc7a8f6-2019-4b15-a451-cc7ea1adc98c/IMG_9113.JPG'
			)
		]
	},
	{
		slug: 'helvetia-creamery',
		name: 'Helvetia Creamery',
		businessKinds: ['farm'],
		website: 'https://helvetiacreamery.com',
		photos: [
			'https://i0.wp.com/helvetiacreamery.com/wp-content/uploads/2015/08/cropped-img_03241.jpg?fit=1200%2C734&ssl=1',
			'https://i0.wp.com/helvetiacreamery.com/wp-content/uploads/2017/06/img_2950-2.jpg?resize=620%2C247&ssl=1'
		]
	},
	{
		slug: 'winters-farms',
		name: 'Winters Farms',
		businessKinds: ['farm'],
		website: 'https://www.wintersfarms.com',
		photos: [
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6022e25fd68c554b7f538e17/1617925424538-A7M3P8WHKJP8VIPMWQK4/Winters-Farms-tractor-view.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6022e25fd68c554b7f538e17/1617926581302-O70CA9OIQYWOB5SICNEO/Winters-Farms-blackberries.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6022e25fd68c554b7f538e17/1618524400947-IJ0C9D9F47NIG2DBSPFR/Winters-Farms-Chris-Marven-brothers.jpeg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6022e25fd68c554b7f538e17/1617926188426-DYWLLIZEIL902VILCY81/Winters-Farms-dad-pack.jpg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6022e25fd68c554b7f538e17/1626534924003-1CSINJZLYURJ6A8CR27D/image-asset.jpeg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6022e25fd68c554b7f538e17/1625937800722-51T418GGXZACFID8ZA3Z/image-asset.jpeg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6022e25fd68c554b7f538e17/1625326984504-4EXJMPT7CGFNPIP3E5JR/image-asset.jpeg'
			),
			squarespace(
				'https://images.squarespace-cdn.com/content/v1/6022e25fd68c554b7f538e17/1624721502141-HQMPKZO7VXHQMUK33NMY/image-asset.jpeg'
			)
		]
	},
	{
		slug: 'totum-farm',
		name: 'Totum Farm',
		businessKinds: ['farm'],
		website: 'https://totumfarm.com',
		photos: [
			'https://totumfarm.com/cdn/shop/files/IMG_0871_2_800x.jpg?v=1658883255',
			'https://totumfarm.com/cdn/shop/files/IMG_6606_800x.jpg?v=1633363324',
			'https://totumfarm.com/cdn/shop/files/IMG_0001_800x.JPG?v=1615924699',
			'https://totumfarm.com/cdn/shop/files/IMG_4324_2048x.jpg',
			'https://totumfarm.com/cdn/shop/collections/IMG_0147_grande.jpg'
		]
	},
	{
		slug: 'midway-farms',
		name: 'Midway Farms',
		businessKinds: ['farm'],
		website: 'https://midwayfarmsoregon.com',
		photos: [
			'https://midwayfarmsoregon.com/wp-content/uploads/2026/01/4N1A8033.jpg',
			'https://i0.wp.com/midwayfarmsoregon.com/wp-content/uploads/2024/01/20190923_180501.jpg?resize=800%2C600&ssl=1',
			'https://i0.wp.com/midwayfarmsoregon.com/wp-content/uploads/2025/08/4N1A8655.jpg?resize=683%2C1024&ssl=1',
			'https://i0.wp.com/midwayfarmsoregon.com/wp-content/uploads/2024/10/IMG_7302.jpg?resize=683%2C1024&ssl=1',
			'https://midwayfarmsoregon.com/wp-content/uploads/2024/10/IMG_6794.jpg',
			'https://i0.wp.com/midwayfarmsoregon.com/wp-content/uploads/2025/01/Sailor-8-24-70.jpg',
			'https://i0.wp.com/midwayfarmsoregon.com/wp-content/uploads/2024/04/PXL_20240412_234358828.jpg',
			'https://i0.wp.com/midwayfarmsoregon.com/wp-content/uploads/2024/04/PXL_20240412_233828366.jpg',
			'https://i0.wp.com/midwayfarmsoregon.com/wp-content/uploads/2025/02/4N1A2922.jpg'
		]
	},
	{
		slug: 'westwind-gardens',
		name: 'Westwind Gardens',
		businessKinds: ['farm'],
		website: 'https://www.westwindgardens.biz',
		photos: [
			'https://www.westwindgardens.biz/wp-content/uploads/2017/01/cropped-Slide-pepper-barn.jpg',
			'https://www.westwindgardens.biz/wp-content/uploads/2013/02/team-picture-aboutpage.jpg'
		]
	}
];

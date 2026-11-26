import { PluginCommonModule, VendurePlugin } from '@vendure/core';

import { adminApiExtensions, shopApiExtensions } from './api/api-extensions';
import { LocationAdminResolver } from './api/location-admin.resolver';
import { LocationShopResolver, ShopSellerLocationsResolver } from './api/location-shop.resolver';
import { Location } from './entities/location.entity';
import { AddressLookupService } from './services/address-lookup.service';
import { LocationService } from './services/location.service';

/**
 * Where businesses are: farms, restaurants, stores, markets, pickup spots, stored as
 * PostGIS geography and served as GeoJSON. Spec:
 * apps/docs/library/yaycsa/plugins/location-plugin.md.
 *
 * Must be listed after MarketplacePlugin: it extends ShopSeller and reads
 * Seller.customFields.businessKinds, both registered there.
 */
@VendurePlugin({
    imports: [PluginCommonModule],
    entities: [Location],
    providers: [LocationService, AddressLookupService],
    compatibility: '^3.0.0',
    adminApiExtensions: {
        schema: adminApiExtensions,
        resolvers: [LocationAdminResolver],
    },
    shopApiExtensions: {
        schema: shopApiExtensions,
        resolvers: [LocationShopResolver, ShopSellerLocationsResolver],
    },
})
export class LocationPlugin {}

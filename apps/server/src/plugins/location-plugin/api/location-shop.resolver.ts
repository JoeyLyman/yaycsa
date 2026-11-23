import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { Allow, Ctx, Permission, RequestContext } from '@vendure/core';

import type { ShopSeller } from '../../marketplace-plugin/shop-seller';
import { GeoPointInput, LocationService, NearbySort } from '../services/location.service';

/** Shop API (public): sellers near a point. */
@Resolver()
export class LocationShopResolver {
    constructor(private locationService: LocationService) {}

    @Query()
    @Allow(Permission.Public)
    nearbySellers(
        @Ctx() ctx: RequestContext,
        @Args() args: { near: GeoPointInput; sort: NearbySort; withinMeters?: number; take?: number },
    ) {
        return this.locationService.findNearbySellers(ctx, args.near, args.sort, args.withinMeters, args.take);
    }
}

/** ShopSeller.locations: a business's locations shown on the public map. */
@Resolver('ShopSeller')
export class ShopSellerLocationsResolver {
    constructor(private locationService: LocationService) {}

    @ResolveField()
    locations(@Ctx() ctx: RequestContext, @Parent() seller: ShopSeller) {
        return this.locationService.findPublicForBusiness(ctx, seller.id);
    }
}

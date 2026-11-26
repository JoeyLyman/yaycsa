import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { Allow, Ctx, Permission, RequestContext } from '@vendure/core';

import type { ShopSeller } from '../../marketplace-plugin/shop-seller';
import { AddressLookupService } from '../services/address-lookup.service';
import { GeoPointInput, LocationService, NearbySellersFilter } from '../services/location.service';

/** Shop API (public): businesses near a point, and the address lookup. */
@Resolver()
export class LocationShopResolver {
    constructor(
        private locationService: LocationService,
        private addressLookupService: AddressLookupService,
    ) {}

    @Query()
    @Allow(Permission.Public)
    nearbySellers(@Ctx() ctx: RequestContext, @Args() args: { near: GeoPointInput } & NearbySellersFilter) {
        const { near, ...filter } = args;
        return this.locationService.findNearbySellers(ctx, near, filter);
    }

    @Query()
    @Allow(Permission.Public)
    lookupAddress(@Ctx() ctx: RequestContext, @Args() args: { text: string; near?: GeoPointInput | null }) {
        return this.addressLookupService.lookup(ctx, args.text, args.near);
    }
}

/** ShopSeller.locations: the locations a seller added that are shown on the public map. */
@Resolver('ShopSeller')
export class ShopSellerLocationsResolver {
    constructor(private locationService: LocationService) {}

    @ResolveField()
    locations(@Ctx() ctx: RequestContext, @Parent() seller: ShopSeller) {
        return this.locationService.findPublicCreatedBy(ctx, seller.id);
    }
}

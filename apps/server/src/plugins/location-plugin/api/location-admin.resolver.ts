import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Allow, Ctx, ID, Permission, RequestContext, Transaction } from '@vendure/core';

import { CreateLocationInput, LocationService, UpdateLocationInput } from '../services/location.service';

/**
 * Admin API, called by the storefront's seller admin proxy as superadmin. The proxy says
 * which seller is acting (actingSellerId); this service enforces that only a location's
 * creator can change it.
 */
@Resolver()
export class LocationAdminResolver {
    constructor(private locationService: LocationService) {}

    @Query()
    @Allow(Permission.ReadCatalog)
    locations(@Ctx() ctx: RequestContext, @Args() args: { createdBySellerId: ID; includeDeleted?: boolean }) {
        return this.locationService.findCreatedBy(ctx, args.createdBySellerId, args.includeDeleted ?? false);
    }

    @Mutation()
    @Transaction()
    @Allow(Permission.CreateCatalog)
    createLocation(@Ctx() ctx: RequestContext, @Args() args: { input: CreateLocationInput; actingSellerId: ID }) {
        return this.locationService.create(ctx, args.input, args.actingSellerId);
    }

    @Mutation()
    @Transaction()
    @Allow(Permission.UpdateCatalog)
    updateLocation(@Ctx() ctx: RequestContext, @Args() args: { input: UpdateLocationInput; actingSellerId: ID }) {
        return this.locationService.update(ctx, args.input, args.actingSellerId);
    }

    @Mutation()
    @Transaction()
    @Allow(Permission.DeleteCatalog)
    deleteLocation(@Ctx() ctx: RequestContext, @Args() args: { id: ID; actingSellerId: ID }) {
        return this.locationService.softDelete(ctx, args.id, args.actingSellerId);
    }
}

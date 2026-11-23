import { Injectable } from '@nestjs/common';
import {
    ID,
    idsAreEqual,
    RequestContext,
    Seller,
    TransactionalConnection,
    UserInputError,
} from '@vendure/core';
import { IsNull, Point } from 'typeorm';

import { toShopSeller, type ShopSeller } from '../../marketplace-plugin/shop-seller';
import { Location, LocationKind, OtherSellersCanUse } from '../entities/location.entity';

/** A GeoJSON Point as the API takes it: { type: "Point", coordinates: [longitude, latitude] }. */
export interface GeoPointInput {
    type: string;
    coordinates: number[];
}

/** The fields a seller sets on a location (create: required ones must be there). */
interface LocationFields {
    businessSellerId?: ID | null;
    businessNameWhenNoSellerId?: string | null;
    locationName?: string;
    locationKind?: LocationKind;
    addressLine1?: string | null;
    addressLine2?: string | null;
    city?: string | null;
    region?: string | null;
    postalCode?: string | null;
    countryCode?: string | null;
    point?: GeoPointInput;
    isMainLocationOfBusiness?: boolean;
    isShownOnPublicMap?: boolean;
    otherSellersCanUse?: OtherSellersCanUse;
}

export interface CreateLocationInput extends LocationFields {
    locationName: string;
    locationKind: LocationKind;
    point: GeoPointInput;
}

export interface UpdateLocationInput extends LocationFields {
    id: ID;
}

/** How nearbySellers orders and picks sellers. Only "closest farms" until pickups point at locations. */
export type NearbySort = 'CLOSEST_FARM';

export interface NearbySeller {
    seller: ShopSeller;
    location: Location;
    distanceMeters: number;
}

/** The optional text fields: '' or spaces count as empty (stored as null). */
const OPTIONAL_TEXT_FIELDS = [
    'businessNameWhenNoSellerId',
    'addressLine1',
    'addressLine2',
    'city',
    'region',
    'postalCode',
    'countryCode',
] as const;

/** nearbySellers returns this many unless asked for fewer; never more than NEARBY_MAX. */
const NEARBY_DEFAULT = 50;
const NEARBY_MAX = 200;

@Injectable()
export class LocationService {
    constructor(private connection: TransactionalConnection) {}

    /** The locations a seller created, newest first (their own list, including private ones). */
    findCreatedBy(ctx: RequestContext, createdBySellerId: ID, includeDeleted = false): Promise<Location[]> {
        return this.connection.getRepository(ctx, Location).find({
            where: { createdBySellerId, ...(includeDeleted ? {} : { deletedAt: IsNull() }) },
            relations: ['createdBySeller', 'businessSeller'],
            order: { createdAt: 'DESC' },
        });
    }

    /** A business's locations shown on the public map: main location first, then by name. */
    findPublicForBusiness(ctx: RequestContext, businessSellerId: ID): Promise<Location[]> {
        return this.connection.getRepository(ctx, Location).find({
            where: { businessSellerId, isShownOnPublicMap: true, deletedAt: IsNull() },
            relations: ['createdBySeller', 'businessSeller'],
            order: { isMainLocationOfBusiness: 'DESC', locationName: 'ASC' },
        });
    }

    async create(ctx: RequestContext, input: CreateLocationInput, actingSellerId: ID): Promise<Location> {
        await this.assertSellerExists(ctx, actingSellerId, 'actingSellerId');
        const location = new Location({
            createdBySellerId: actingSellerId,
            businessSellerId: null,
            businessNameWhenNoSellerId: null,
            addressLine1: null,
            addressLine2: null,
            city: null,
            region: null,
            postalCode: null,
            countryCode: null,
            isMainLocationOfBusiness: false,
            isShownOnPublicMap: true,
            otherSellersCanUse: 'nobody',
            deletedAt: null,
        });
        await this.applyFields(ctx, location, input, actingSellerId);
        const saved = await this.connection.getRepository(ctx, Location).save(location);
        return this.findOneOrThrow(ctx, saved.id);
    }

    async update(ctx: RequestContext, input: UpdateLocationInput, actingSellerId: ID): Promise<Location> {
        const location = await this.findEditable(ctx, input.id, actingSellerId);
        await this.applyFields(ctx, location, input, actingSellerId);
        await this.connection.getRepository(ctx, Location).save(location);
        return this.findOneOrThrow(ctx, location.id);
    }

    /** Soft delete: orders and pickup options may still point at it. */
    async softDelete(
        ctx: RequestContext,
        id: ID,
        actingSellerId: ID,
    ): Promise<{ result: 'DELETED' | 'NOT_DELETED'; message?: string }> {
        const location = await this.findEditable(ctx, id, actingSellerId);
        location.deletedAt = new Date();
        await this.connection.getRepository(ctx, Location).save(location);
        return { result: 'DELETED' };
    }

    /**
     * Sellers near a point, closest first, with the location the distance is measured to.
     * CLOSEST_FARM: sellers whose businessKinds include farm, measured to their main
     * location (public, not deleted).
     */
    async findNearbySellers(
        ctx: RequestContext,
        near: GeoPointInput,
        sort: NearbySort,
        withinMeters?: number | null,
        take?: number | null,
    ): Promise<NearbySeller[]> {
        if (sort !== 'CLOSEST_FARM') {
            throw new UserInputError(`Unknown sort '${sort as string}'`);
        }
        const [longitude, latitude] = this.toPoint(near, 'near').coordinates;
        if (withinMeters != null && withinMeters <= 0) {
            throw new UserInputError('withinMeters must be more than 0');
        }
        const limit = Math.min(Math.max(take ?? NEARBY_DEFAULT, 1), NEARBY_MAX);
        // The point to measure from, as PostGIS geography (meters).
        const nearSql = 'CAST(ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326) AS geography)';

        const query = this.connection
            .getRepository(ctx, Location)
            .createQueryBuilder('location')
            .innerJoinAndSelect('location.businessSeller', 'businessSeller')
            .leftJoinAndSelect('location.createdBySeller', 'createdBySeller')
            .addSelect(`ST_Distance(location.point, ${nearSql})`, 'distance_meters')
            .where('location.isMainLocationOfBusiness = true')
            .andWhere('location.isShownOnPublicMap = true')
            .andWhere('location.deletedAt IS NULL')
            .andWhere('businessSeller.deletedAt IS NULL')
            // businessKinds is stored as a JSON list in a text column.
            .andWhere('CAST(businessSeller.customFields.businessKinds AS jsonb) @> CAST(:kinds AS jsonb)', {
                kinds: JSON.stringify(['farm']),
            })
            .setParameters({ longitude, latitude })
            .orderBy('distance_meters', 'ASC')
            .limit(limit);
        if (withinMeters != null) {
            query.andWhere(`ST_DWithin(location.point, ${nearSql}, :withinMeters)`, { withinMeters });
        }

        const { entities, raw } = await query.getRawAndEntities<{ distance_meters: string | number }>();
        return entities.map((location, index) => ({
            seller: toShopSeller(location.businessSeller as Seller),
            location,
            distanceMeters: Number(raw[index].distance_meters),
        }));
    }

    private async findOneOrThrow(ctx: RequestContext, id: ID): Promise<Location> {
        const location = await this.connection.getRepository(ctx, Location).findOne({
            where: { id },
            relations: ['createdBySeller', 'businessSeller'],
        });
        if (!location) {
            throw new UserInputError(`Location '${id as string}' not found`);
        }
        return location;
    }

    /** A location the acting seller may change: not deleted, and created by them. */
    private async findEditable(ctx: RequestContext, id: ID, actingSellerId: ID): Promise<Location> {
        const location = await this.connection
            .getRepository(ctx, Location)
            .findOne({ where: { id, deletedAt: IsNull() } });
        if (!location) {
            throw new UserInputError(`Location '${id as string}' not found`);
        }
        if (!idsAreEqual(location.createdBySellerId, actingSellerId)) {
            throw new UserInputError('Only the seller that created this location can change it');
        }
        return location;
    }

    /**
     * Copy the given fields onto the location and check the result. A field left out
     * (undefined) stays as it is; null clears an optional one.
     */
    private async applyFields(
        ctx: RequestContext,
        location: Location,
        input: LocationFields,
        actingSellerId: ID,
    ): Promise<void> {
        const hasText = (value: string | null | undefined) => !!value?.trim();
        if (input.businessSellerId != null && hasText(input.businessNameWhenNoSellerId)) {
            throw new UserInputError(
                'Give businessSellerId or businessNameWhenNoSellerId, not both: with a Seller record, the name comes from it',
            );
        }

        if (input.businessSellerId !== undefined) {
            if (input.businessSellerId != null) {
                await this.assertSellerExists(ctx, input.businessSellerId, 'businessSellerId');
            }
            location.businessSellerId = input.businessSellerId;
        }
        for (const field of OPTIONAL_TEXT_FIELDS) {
            if (input[field] !== undefined) location[field] = input[field]?.trim() || null;
        }
        if (input.locationName !== undefined) {
            const locationName = input.locationName.trim();
            if (!locationName) throw new UserInputError('locationName is required');
            location.locationName = locationName;
        }
        if (input.locationKind !== undefined) location.locationKind = input.locationKind;
        if (input.point !== undefined) location.point = this.toPoint(input.point, 'point');
        if (input.isMainLocationOfBusiness != null) {
            location.isMainLocationOfBusiness = input.isMainLocationOfBusiness;
        }
        if (input.isShownOnPublicMap != null) location.isShownOnPublicMap = input.isShownOnPublicMap;
        if (input.otherSellersCanUse != null) location.otherSellersCanUse = input.otherSellersCanUse;

        // With a Seller record, the business's name comes from it: no copy kept here.
        if (location.businessSellerId != null) location.businessNameWhenNoSellerId = null;
        if (location.countryCode) {
            if (!/^[A-Za-z]{2}$/.test(location.countryCode)) {
                throw new UserInputError('countryCode must be two letters, e.g. US');
            }
            location.countryCode = location.countryCode.toUpperCase();
        }
        if (location.isMainLocationOfBusiness) {
            await this.assertCanBeMainLocation(ctx, location, actingSellerId);
        }
    }

    /**
     * A main location is a business's own pick: only the business itself can mark one
     * (so nobody can take another business's main spot), and it can have only one.
     */
    private async assertCanBeMainLocation(
        ctx: RequestContext,
        location: Location,
        actingSellerId: ID,
    ): Promise<void> {
        if (location.businessSellerId == null || !idsAreEqual(location.businessSellerId, actingSellerId)) {
            throw new UserInputError(
                "Only a business's own location can be its main location (businessSellerId must be the acting seller)",
            );
        }
        const currentMain = await this.connection.getRepository(ctx, Location).findOne({
            where: { businessSellerId: location.businessSellerId, isMainLocationOfBusiness: true, deletedAt: IsNull() },
        });
        if (currentMain && (location.id == null || !idsAreEqual(currentMain.id, location.id))) {
            throw new UserInputError(
                `This business already has a main location ("${currentMain.locationName}"). Unmark it first.`,
            );
        }
    }

    private async assertSellerExists(ctx: RequestContext, id: ID, field: string): Promise<void> {
        const seller = await this.connection
            .getRepository(ctx, Seller)
            .findOne({ where: { id, deletedAt: IsNull() }, select: ['id'] });
        if (!seller) {
            throw new UserInputError(`${field}: seller '${id as string}' not found`);
        }
    }

    /** Check a GeoJSON Point from the API and return it as stored (only type and coordinates). */
    private toPoint(input: GeoPointInput, field: string): Point {
        const [longitude, latitude] = input.coordinates;
        const valid =
            input.type === 'Point' &&
            input.coordinates.length === 2 &&
            Number.isFinite(longitude) &&
            Number.isFinite(latitude) &&
            Math.abs(longitude) <= 180 &&
            Math.abs(latitude) <= 90;
        if (!valid) {
            throw new UserInputError(
                `${field} must be a GeoJSON Point: { type: "Point", coordinates: [longitude, latitude] }`,
            );
        }
        return { type: 'Point', coordinates: [longitude, latitude] };
    }
}

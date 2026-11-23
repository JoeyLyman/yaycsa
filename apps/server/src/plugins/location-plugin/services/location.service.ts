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

import { BusinessKind, toShopSeller, type ShopSeller } from '../../marketplace-plugin/shop-seller';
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

/** A rectangle on the map, edges in degrees (GraphQL GeoBoundsInput). */
export interface GeoBoundsInput {
    west: number;
    south: number;
    east: number;
    north: number;
}

/** Which sellers nearbySellers returns (all optional). */
export interface NearbySellersFilter {
    /** Only businesses that are any of these; all businesses when left out. */
    kinds?: BusinessKind[] | null;
    /** Only main locations inside this rectangle. */
    inBounds?: GeoBoundsInput | null;
    /** Only main locations this close. */
    withinMeters?: number | null;
    /** How many, closest first. */
    take?: number | null;
}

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
    findCreatedBy(ctx: RequestContext, createdBySellerId: ID): Promise<Location[]> {
        return this.connection.getRepository(ctx, Location).find({
            where: { createdBySellerId },
            relations: ['createdBySeller', 'businessSeller'],
            order: { createdAt: 'DESC' },
        });
    }

    /** A business's locations shown on the public map: main location first, then by name. */
    findPublicForBusiness(ctx: RequestContext, businessSellerId: ID): Promise<Location[]> {
        return this.connection.getRepository(ctx, Location).find({
            where: { businessSellerId, isShownOnPublicMap: true },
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

    /** Delete for good. Nothing points at locations yet (pickup options will: build step 5). */
    async delete(
        ctx: RequestContext,
        id: ID,
        actingSellerId: ID,
    ): Promise<{ result: 'DELETED' | 'NOT_DELETED'; message?: string }> {
        const location = await this.findEditable(ctx, id, actingSellerId);
        await this.connection.getRepository(ctx, Location).remove(location);
        return { result: 'DELETED' };
    }

    /**
     * Businesses near a point, closest first, each with the location the distance is measured
     * to: its main location (public ones only). "Closest farms" is kinds: ['farm'].
     */
    async findNearbySellers(
        ctx: RequestContext,
        near: GeoPointInput,
        filter: NearbySellersFilter = {},
    ): Promise<NearbySeller[]> {
        const [longitude, latitude] = this.toPoint(near, 'near').coordinates;
        const { kinds, inBounds, withinMeters, take } = filter;
        if (kinds?.length === 0) return [];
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
            .andWhere('businessSeller.deletedAt IS NULL')
            .setParameters({ longitude, latitude })
            .orderBy('distance_meters', 'ASC')
            .limit(limit);
        if (kinds) {
            // businessKinds is stored as a JSON list in a text column: any of the given kinds.
            query.andWhere(
                'jsonb_exists_any(CAST(businessSeller.customFields.businessKinds AS jsonb), CAST(:kinds AS text[]))',
                { kinds },
            );
        }
        if (inBounds) {
            const { west, south, east, north } = this.toBounds(inBounds);
            // Compared as flat longitude/latitude, the same rectangle the map shows.
            query.andWhere(
                'ST_Intersects(CAST(location.point AS geometry), ST_MakeEnvelope(:west, :south, :east, :north, 4326))',
                { west, south, east, north },
            );
        }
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

    /** A location the acting seller may change: one they created. */
    private async findEditable(ctx: RequestContext, id: ID, actingSellerId: ID): Promise<Location> {
        const location = await this.connection.getRepository(ctx, Location).findOne({ where: { id } });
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
            where: { businessSellerId: location.businessSellerId, isMainLocationOfBusiness: true },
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

    /** Check a map rectangle from the API: west of east, south of north, within the globe. */
    private toBounds(input: GeoBoundsInput): GeoBoundsInput {
        const { west, south, east, north } = input;
        const valid =
            [west, south, east, north].every(Number.isFinite) &&
            west >= -180 &&
            east <= 180 &&
            south >= -90 &&
            north <= 90 &&
            west < east &&
            south < north;
        if (!valid) {
            throw new UserInputError(
                'inBounds must be { west, south, east, north } in degrees, with west < east and south < north',
            );
        }
        return { west, south, east, north };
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

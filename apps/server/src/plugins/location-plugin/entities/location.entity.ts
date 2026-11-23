import { DeepPartial, EntityId, ID, Seller, VendureEntity } from '@vendure/core';
import { Column, Entity, Index, ManyToOne, Point } from 'typeorm';

/** What kind of place a location is. Describes the place, not what it is to one seller. */
export const LOCATION_KINDS = [
    'farm',
    'restaurant',
    'store',
    'distributor',
    'farmers_market',
    'farmstand',
    'pickup_spot',
] as const;
export type LocationKind = (typeof LOCATION_KINDS)[number];

/** Whether other sellers can pick a location, e.g. as their own pickup spot. */
export type OtherSellersCanUse = 'nobody' | 'anyone' | 'on_request';

/**
 * A place: a farm, a restaurant, a market, a pickup spot. See
 * apps/docs/library/yaycsa/plugins/location-plugin.md.
 *
 * Links point one way, from the location to sellers: the Seller stores no location ids.
 * Not channel-aware: locations are public, and ownership is in the `…SellerId` fields.
 */
@Entity()
// A business has at most one main location (deleted ones don't count).
@Index('IDX_location_one_main_per_business', ['businessSellerId'], {
    unique: true,
    where: `"isMainLocationOfBusiness" = true AND "deletedAt" IS NULL`,
})
export class Location extends VendureEntity {
    constructor(input?: DeepPartial<Location>) {
        super(input);
    }

    /** The business that created this location. Only it can edit or delete it. */
    @ManyToOne(() => Seller)
    createdBySeller: Seller;

    @Index()
    @EntityId()
    createdBySellerId: ID;

    /** The business at this place, when it has a Seller record. */
    @ManyToOne(() => Seller, { nullable: true })
    businessSeller: Seller | null;

    @Index()
    @EntityId({ nullable: true })
    businessSellerId: ID | null;

    /** The business's name when it has no Seller record. Always empty when businessSellerId is set. */
    @Column({ type: 'varchar', nullable: true })
    businessNameWhenNoSellerId: string | null;

    /** This place's own name: "The farm", "Saturday market stall". */
    @Column({ type: 'varchar' })
    locationName: string;

    @Column({ type: 'varchar' })
    locationKind: LocationKind;

    @Column({ type: 'varchar', nullable: true })
    addressLine1: string | null;

    @Column({ type: 'varchar', nullable: true })
    addressLine2: string | null;

    @Column({ type: 'varchar', nullable: true })
    city: string | null;

    /** State or province, e.g. "OR". */
    @Column({ type: 'varchar', nullable: true })
    region: string | null;

    @Column({ type: 'varchar', nullable: true })
    postalCode: string | null;

    /** Two-letter country code, e.g. "US". */
    @Column({ type: 'varchar', nullable: true })
    countryCode: string | null;

    /**
     * Where it is: a GeoJSON Point, coordinates [longitude, latitude]. Stored as PostGIS
     * geography, so distances come out in meters; TypeORM reads and writes it as GeoJSON.
     */
    @Index({ spatial: true })
    @Column({ type: 'geography', spatialFeatureType: 'Point', srid: 4326 })
    point: Point;

    /** The pin that stands for the business on the map, and the one "closest farms" measures to. */
    @Column({ type: 'boolean', default: false })
    isMainLocationOfBusiness: boolean;

    /** Off: only its creator sees it (e.g. a customer's home delivery address). */
    @Column({ type: 'boolean', default: true })
    isShownOnPublicMap: boolean;

    @Column({ type: 'varchar', default: 'nobody' })
    otherSellersCanUse: OtherSellersCanUse;

    /** Soft delete: orders and pickup options may still point at it. */
    @Column({ type: 'timestamptz', nullable: true })
    deletedAt: Date | null;
}

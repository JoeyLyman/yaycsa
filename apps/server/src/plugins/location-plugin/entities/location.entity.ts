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
 * Sellers make their own locations (Joe, 2026-11-26): each one links to a seller only by
 * who created it (`createdBySellerId`), and the Seller stores no location ids. A seller's
 * locations are its own places (its farm, its store) and the spots it added for pickups
 * (a market, a CSA pickup).
 * Not channel-aware: locations are public, and ownership is in `createdBySellerId`.
 * Deleting is permanent: nothing points at locations yet. Once pickup options do, a
 * location in use can't be deleted (orders keep their own copy of the address).
 */
@Entity()
// A seller has at most one main location.
@Index('IDX_location_one_main_per_seller', ['createdBySellerId'], {
    unique: true,
    where: `"isMainLocationOfBusiness" = true`,
})
export class Location extends VendureEntity {
    constructor(input?: DeepPartial<Location>) {
        super(input);
    }

    /** The seller that created this location. Only it can edit or delete it. */
    @ManyToOne(() => Seller)
    createdBySeller: Seller;

    @Index()
    @EntityId()
    createdBySellerId: ID;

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

    /**
     * The pin that stands for its seller's business on the map, and the one distances
     * ("closest farms") are measured to. At most one per seller.
     */
    @Column({ type: 'boolean', default: false })
    isMainLocationOfBusiness: boolean;

    /** Off: only its creator sees it (e.g. a customer's home delivery address). */
    @Column({ type: 'boolean', default: true })
    isShownOnPublicMap: boolean;

    @Column({ type: 'varchar', default: 'nobody' })
    otherSellersCanUse: OtherSellersCanUse;
}

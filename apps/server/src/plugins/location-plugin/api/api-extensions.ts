import gql from 'graphql-tag';

const commonTypes = gql`
    "What kind of place a location is (the place itself, not what it is to one seller)."
    enum LocationKind {
        farm
        restaurant
        store
        distributor
        farmers_market
        farmstand
        pickup_spot
    }

    "Whether other sellers can pick a location, e.g. as their own pickup spot."
    enum OtherSellersCanUse {
        nobody
        anyone
        on_request
    }

    "A GeoJSON Point: coordinates are [longitude, latitude]."
    type GeoPoint {
        type: String!
        coordinates: [Float!]!
    }

    "A GeoJSON Point: type is \\"Point\\", coordinates are [longitude, latitude]."
    input GeoPointInput {
        type: String!
        coordinates: [Float!]!
    }

    type Location implements Node {
        id: ID!
        createdAt: DateTime!
        updatedAt: DateTime!
        "The business that created it; only it can edit it. Pins show it (\\"Added by …\\")."
        createdBySeller: Seller!
        "The business at this place, when it has a Seller record."
        businessSeller: Seller
        "The business's name when it has no Seller record."
        businessNameWhenNoSellerId: String
        locationName: String!
        locationKind: LocationKind!
        addressLine1: String
        addressLine2: String
        city: String
        region: String
        postalCode: String
        countryCode: String
        point: GeoPoint!
        isMainLocationOfBusiness: Boolean!
        isShownOnPublicMap: Boolean!
        otherSellersCanUse: OtherSellersCanUse!
        deletedAt: DateTime
    }
`;

export const adminApiExtensions = gql`
    ${commonTypes}

    input CreateLocationInput {
        businessSellerId: ID
        businessNameWhenNoSellerId: String
        locationName: String!
        locationKind: LocationKind!
        addressLine1: String
        addressLine2: String
        city: String
        region: String
        postalCode: String
        countryCode: String
        point: GeoPointInput!
        "Only for the acting seller's own place (businessSellerId = actingSellerId)."
        isMainLocationOfBusiness: Boolean
        "Default true."
        isShownOnPublicMap: Boolean
        "Default nobody."
        otherSellersCanUse: OtherSellersCanUse
    }

    "Leave a field out to keep it; null clears an optional one."
    input UpdateLocationInput {
        id: ID!
        businessSellerId: ID
        businessNameWhenNoSellerId: String
        locationName: String
        locationKind: LocationKind
        addressLine1: String
        addressLine2: String
        city: String
        region: String
        postalCode: String
        countryCode: String
        point: GeoPointInput
        isMainLocationOfBusiness: Boolean
        isShownOnPublicMap: Boolean
        otherSellersCanUse: OtherSellersCanUse
    }

    extend type Query {
        "The locations a seller created, newest first."
        locations(createdBySellerId: ID!, includeDeleted: Boolean): [Location!]!
    }

    extend type Mutation {
        "actingSellerId: the seller doing this, who becomes the creator."
        createLocation(input: CreateLocationInput!, actingSellerId: ID!): Location!
        "Only the location's creator (actingSellerId) can change it."
        updateLocation(input: UpdateLocationInput!, actingSellerId: ID!): Location!
        "Soft delete. Only the location's creator (actingSellerId) can delete it."
        deleteLocation(id: ID!, actingSellerId: ID!): DeletionResponse!
    }
`;

export const shopApiExtensions = gql`
    ${commonTypes}

    """
    CLOSEST_FARM: farms (businessKinds has farm) by distance to their main location.
    The two pickup sorts come once pickup options point at locations.
    """
    enum NearbySort {
        CLOSEST_FARM
    }

    type NearbySeller {
        seller: ShopSeller!
        "The location the distance is measured to."
        location: Location!
        distanceMeters: Float!
    }

    extend type ShopSeller {
        "The business's locations shown on the public map."
        locations: [Location!]!
    }

    extend type Query {
        "Closest first. take: how many (default 50, at most 200)."
        nearbySellers(near: GeoPointInput!, sort: NearbySort!, withinMeters: Int, take: Int): [NearbySeller!]!
    }
`;

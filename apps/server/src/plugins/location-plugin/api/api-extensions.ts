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
        "The seller that created it, its only link to a seller; only it can edit it. Pins show it (\\"Added by …\\")."
        createdBySeller: Seller!
        locationName: String!
        locationKind: LocationKind!
        addressLine1: String
        addressLine2: String
        city: String
        region: String
        postalCode: String
        countryCode: String
        point: GeoPoint!
        "The pin for its seller's business, and what distances are measured to. At most one per seller."
        isMainLocationOfBusiness: Boolean!
        isShownOnPublicMap: Boolean!
        otherSellersCanUse: OtherSellersCanUse!
    }
`;

export const adminApiExtensions = gql`
    ${commonTypes}

    input CreateLocationInput {
        locationName: String!
        locationKind: LocationKind!
        addressLine1: String
        addressLine2: String
        city: String
        region: String
        postalCode: String
        countryCode: String
        point: GeoPointInput!
        "Default false. A seller has at most one."
        isMainLocationOfBusiness: Boolean
        "Default true."
        isShownOnPublicMap: Boolean
        "Default nobody."
        otherSellersCanUse: OtherSellersCanUse
    }

    "Leave a field out to keep it; null clears an optional one."
    input UpdateLocationInput {
        id: ID!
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
        locations(createdBySellerId: ID!): [Location!]!
    }

    extend type Mutation {
        "actingSellerId: the seller doing this, who becomes the creator."
        createLocation(input: CreateLocationInput!, actingSellerId: ID!): Location!
        "Only the location's creator (actingSellerId) can change it."
        updateLocation(input: UpdateLocationInput!, actingSellerId: ID!): Location!
        "Deletes it for good. Only the location's creator (actingSellerId) can delete it."
        deleteLocation(id: ID!, actingSellerId: ID!): DeletionResponse!
    }
`;

export const shopApiExtensions = gql`
    ${commonTypes}

    "A rectangle on the map, edges in degrees, e.g. the visible part of the map."
    input GeoBoundsInput {
        west: Float!
        south: Float!
        east: Float!
        north: Float!
    }

    type NearbySeller {
        seller: ShopSeller!
        "The location the distance is measured to: the business's main location."
        location: Location!
        distanceMeters: Float!
    }

    "A rectangle on the map, edges in degrees."
    type GeoBounds {
        west: Float!
        south: Float!
        east: Float!
        north: Float!
    }

    "A place the address lookup suggests: a town, a street or an address."
    type AddressSuggestion {
        "What to show first: \\"Corvallis, OR\\" for a town, \\"25159 Grange Hall Road\\" for an address."
        label: String!
        "What to show under it, where it is: the town of an address, the state of a town (\\"Oregon\\"), the country of a state."
        detail: String!
        "What it is, in Geoapify's words: city, street, building, postcode, …"
        kind: String!
        point: GeoPoint!
        "The area it covers (a town, a postcode), to fit the map to; null for a single spot."
        bounds: GeoBounds
    }

    extend type ShopSeller {
        "The locations this seller added that are shown on the public map: its own places and its pickup spots, main one first."
        locations: [Location!]!
    }

    extend type Query {
        """
        Businesses by distance from near to their main location (public ones only), closest first.
        kinds: only businesses that are any of these; all businesses when left out. "Closest
        farms" is kinds: [farm]. inBounds: only main locations inside this rectangle (Explore's
        map). withinMeters: only this close. take: how many (default 50, at most 200).
        """
        nearbySellers(
            near: GeoPointInput!
            kinds: [BusinessKind!]
            inBounds: GeoBoundsInput
            withinMeters: Int
            take: Int
        ): [NearbySeller!]!

        """
        Towns and addresses matching what someone typed (Geoapify), in the US, closest to near
        first (e.g. the map's center). Empty for fewer than 2 letters, and when the lookup is
        unavailable or the visitor has made too many lookups in the last minute.
        """
        lookupAddress(text: String!, near: GeoPointInput): [AddressSuggestion!]!
    }
`;

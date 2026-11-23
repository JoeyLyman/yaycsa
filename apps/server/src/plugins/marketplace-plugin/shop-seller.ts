import { ID, Seller } from '@vendure/core';

// Kept apart from marketplace.service.ts, which imports MarketplacePlugin: other plugins
// import these, and going through the service would load MarketplacePlugin before its
// service (a circular import that leaves the plugin's providers undefined).

/** What kind of business a seller is (Seller.customFields.businessKinds); several allowed. */
export const BUSINESS_KINDS = ['farm', 'store', 'restaurant', 'distributor'] as const;
export type BusinessKind = (typeof BUSINESS_KINDS)[number];

/** A seller as the Shop API shows it (GraphQL type ShopSeller). */
export interface ShopSeller {
    id: ID;
    name: string;
    slug: string | null;
    /** Empty until the business says what it is. */
    businessKinds: BusinessKind[];
}

/** A Seller as the Shop API shows it. */
export function toShopSeller(seller: Seller): ShopSeller {
    return {
        id: seller.id,
        name: seller.name,
        slug: seller.customFields.slug ?? null,
        businessKinds: (seller.customFields.businessKinds ?? []) as BusinessKind[],
    };
}

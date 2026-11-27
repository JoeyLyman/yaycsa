import { Injectable } from '@nestjs/common';
import { Logger, RequestContext } from '@vendure/core';

import type { GeoBoundsInput, GeoPointInput } from './location.service';

const loggerCtx = 'AddressLookup';

/** A place the address lookup suggests: a town, a street or an address (GraphQL AddressSuggestion). */
export interface AddressSuggestion {
    /** What to show first: "Corvallis, OR" for a town, "25159 Grange Hall Road" for an address. */
    label: string;
    /**
     * What to show under it, where it is: the town of an address ("Corvallis, OR"), the
     * state of a town ("Oregon"), the town of a neighborhood, the country of a state.
     */
    detail: string;
    /** What it is, in Geoapify's words: city, street, building, postcode, … */
    kind: string;
    /** Where it is, as GeoJSON. */
    point: { type: 'Point'; coordinates: [number, number] };
    /** The area it covers (a town, a postcode), so the map can fit it; null for one spot. */
    bounds: GeoBoundsInput | null;
}

/** One result from Geoapify's autocomplete (format=json), only the fields used here. */
interface GeoapifyResult {
    result_type?: string;
    name?: string;
    city?: string;
    state?: string;
    state_code?: string;
    country?: string;
    address_line1?: string;
    lon: number;
    lat: number;
    bbox?: { lon1: number; lat1: number; lon2: number; lat2: number };
}

/** Kinds of result that cover an area, so the map fits their box instead of zooming to a dot. */
const AREA_KINDS = new Set(['city', 'county', 'state', 'postcode', 'suburb', 'district']);

/** Shortest text worth looking up; shorter just costs credits. */
const MIN_TEXT_LENGTH = 2;
/** Longest text sent on: nobody types a 200-letter address. */
const MAX_TEXT_LENGTH = 200;
/** How many suggestions to ask for. */
const SUGGESTION_COUNT = 5;

/** How long an answer is reused for the same text and nearby map, so retyping costs nothing. */
const CACHE_MS = 10 * 60 * 1000;
/** Most answers kept; the oldest go first. */
const CACHE_MAX = 500;

/**
 * How many lookups one visitor (by IP) may make per minute. Typing sends one about every
 * 300ms at most, so this is generous for a person and stops a script from burning the
 * free plan's 3,000 daily credits.
 */
const PER_MINUTE_PER_VISITOR = 60;

/** How long to wait for Geoapify before giving up (an empty answer). */
const TIMEOUT_MS = 4000;

/**
 * Address lookups through Geoapify's autocomplete (features/maps.md: towns and addresses only;
 * business names are YAYCSA's own search). Runs on the server, next to the key
 * (GEOAPIFY_API_KEY), so browsers never see it.
 *
 * The Census fallback for addresses Geoapify only matches to the road comes later, with
 * placing a seller's own pin; Explore only moves the map, which doesn't need it.
 */
@Injectable()
export class AddressLookupService {
    /** Recent answers by text and rounded map position, with when each was fetched. */
    private cache = new Map<string, { at: number; suggestions: AddressSuggestion[] }>();

    /** Each visitor's lookup times in the last minute, by IP. */
    private recentByVisitor = new Map<string, number[]>();

    /** True once the missing key has been logged, so the log isn't flooded. */
    private warnedNoKey = false;

    /**
     * Suggestions for what someone typed, closest to `near` first (the map's center), in the
     * US. Empty for too-short text, when the visitor is over the limit, or if Geoapify fails:
     * a search box shouldn't show errors while you type.
     */
    async lookup(ctx: RequestContext, text: string, near?: GeoPointInput | null): Promise<AddressSuggestion[]> {
        const trimmed = text.trim().slice(0, MAX_TEXT_LENGTH);
        if (trimmed.length < MIN_TEXT_LENGTH) return [];

        const key = process.env.GEOAPIFY_API_KEY;
        if (!key) {
            if (!this.warnedNoKey) Logger.warn('GEOAPIFY_API_KEY is not set: address lookups are off', loggerCtx);
            this.warnedNoKey = true;
            return [];
        }

        const [lon, lat] = near?.coordinates ?? [];
        const hasNear = Number.isFinite(lon) && Number.isFinite(lat);
        // Round the map position (~10 km) so small map moves reuse the same answer.
        const cacheKey = `${trimmed.toLowerCase()}|${hasNear ? `${lon.toFixed(1)},${lat.toFixed(1)}` : ''}`;
        const cached = this.cache.get(cacheKey);
        if (cached && Date.now() - cached.at < CACHE_MS) return cached.suggestions;

        if (!this.allowVisitor(ctx)) {
            Logger.verbose('A visitor went over the address lookup limit', loggerCtx);
            return [];
        }

        const params = new URLSearchParams({
            text: trimmed,
            format: 'json',
            filter: 'countrycode:us',
            limit: String(SUGGESTION_COUNT),
            lang: 'en',
            apiKey: key,
        });
        if (hasNear) params.set('bias', `proximity:${lon},${lat}`);

        try {
            const response = await fetch(`https://api.geoapify.com/v1/geocode/autocomplete?${params}`, {
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
            if (!response.ok) {
                Logger.warn(`Geoapify answered ${response.status}`, loggerCtx);
                return [];
            }
            const body = (await response.json()) as { results?: GeoapifyResult[] };
            const suggestions = (body.results ?? []).map(toSuggestion);
            this.remember(cacheKey, suggestions);
            return suggestions;
        } catch (error) {
            Logger.warn(`Geoapify lookup failed: ${String(error)}`, loggerCtx);
            return [];
        }
    }

    /** True if this visitor is under the per-minute limit (and counts this lookup). */
    private allowVisitor(ctx: RequestContext): boolean {
        const visitor = ctx.req?.ip ?? 'unknown';
        const now = Date.now();
        const recent = (this.recentByVisitor.get(visitor) ?? []).filter((at) => now - at < 60_000);
        if (recent.length >= PER_MINUTE_PER_VISITOR) {
            this.recentByVisitor.set(visitor, recent);
            return false;
        }
        recent.push(now);
        this.recentByVisitor.set(visitor, recent);
        // Forget visitors who have gone quiet, so the map doesn't grow forever.
        if (this.recentByVisitor.size > 10_000) {
            for (const [ip, times] of this.recentByVisitor) {
                if (times.every((at) => now - at >= 60_000)) this.recentByVisitor.delete(ip);
            }
        }
        return true;
    }

    /** Keep an answer, dropping the oldest once there are too many. */
    private remember(cacheKey: string, suggestions: AddressSuggestion[]) {
        this.cache.set(cacheKey, { at: Date.now(), suggestions });
        if (this.cache.size > CACHE_MAX) {
            const oldest = this.cache.keys().next().value;
            if (oldest !== undefined) this.cache.delete(oldest);
        }
    }
}

/**
 * Where an area is, for the line under it (like Apple Maps' "City · Oregon, US"): a state's
 * country, a neighborhood's town, and the state of anything else (a town, county, postcode).
 */
function areaDetail(kind: string, result: GeoapifyResult, town: string): string {
    if (kind === 'state') return result.country ?? '';
    if (kind === 'suburb' || kind === 'district') return town || (result.state ?? '');
    return result.state ?? '';
}

/**
 * Geoapify's result as a suggestion: towns read "Corvallis, OR" with their state under them;
 * addresses show their town under them.
 */
function toSuggestion(result: GeoapifyResult): AddressSuggestion {
    const kind = result.result_type ?? 'unknown';
    const isArea = AREA_KINDS.has(kind);
    const town = [result.city, result.state_code].filter(Boolean).join(', ');
    const placeName = result.name ?? result.city ?? result.address_line1 ?? '';
    const label = isArea
        ? [placeName, result.state_code].filter(Boolean).join(', ')
        : (result.address_line1 ?? placeName);
    const box = result.bbox;
    return {
        label,
        detail: isArea ? areaDetail(kind, result, town) : town,
        kind,
        point: { type: 'Point', coordinates: [result.lon, result.lat] },
        bounds:
            isArea && box
                ? {
                      west: Math.min(box.lon1, box.lon2),
                      south: Math.min(box.lat1, box.lat2),
                      east: Math.max(box.lon1, box.lon2),
                      north: Math.max(box.lat1, box.lat2),
                  }
                : null,
    };
}

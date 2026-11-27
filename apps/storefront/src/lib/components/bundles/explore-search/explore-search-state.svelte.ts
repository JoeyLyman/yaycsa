import { explorePlaces, exploreSuggestions } from '#lib/api/shop/explore.remote.ts';
import type { ExploreSuggestion, ExploreSuggestionSections } from '#lib/api/shop/explore-types.ts';

/** No suggestions. */
const noSections: ExploreSuggestionSections = { businesses: [], locations: [], products: [] };

/** How long typing must pause (ms) before suggestions are asked for. */
const PAUSE_MS = 200;

/** The fewest letters that get suggestions. */
const MIN_LETTERS = 2;

/** The fewest letters the address lookup is asked about (explorePlaces' own limit). */
const PLACE_MIN_LETTERS = 3;

/**
 * Explore's search suggestions as you type (design/explore.md, "Search"): YAYCSA's own
 * (businesses, markets and pickup spots, products) first, then places from the address
 * lookup, which arrive a moment later. One is highlighted (the first, until the arrow keys
 * move it); Enter picks it.
 *
 * Only the latest request counts: answers for text that has since changed are dropped.
 */
export class ExploreSearchState {
	/** YAYCSA's own suggestions for `shownFor`. Raw: replaced whole on each answer. */
	sections = $state.raw<ExploreSuggestionSections>(noSections);

	/** Towns and addresses for (about) `shownFor`, from the address lookup. */
	places = $state.raw<ExploreSuggestion[]>([]);

	/**
	 * True while the address lookup is working on the latest text, so the Places section can
	 * show its title and a spinner before its answer arrives (Joe, 2026-11-27). False for
	 * text too short to look up.
	 */
	placesLoading = $state(false);

	/** The text (trimmed) the suggestions shown are for; '' when none are shown. */
	shownFor = $state('');

	/** Which suggestion is highlighted, as an index into `items`. */
	active = $state(0);

	/** Every suggestion in the order shown (and arrowed through): YAYCSA's sections, then places. */
	items = $derived([
		...this.sections.businesses,
		...this.sections.locations,
		...this.sections.products,
		...this.places
	]);

	/** The map's center when asked, to rank suggestions closest first. */
	#center: () => [number, number];

	/** Counts requests, so an answer can tell whether a newer one has started. */
	#latest = 0;

	/** The pause before asking, restarted by each keystroke. */
	#timer: ReturnType<typeof setTimeout> | undefined;

	constructor(center: () => [number, number]) {
		this.#center = center;
	}

	/** Ask for suggestions for `text` once typing pauses; fewer than 2 letters clears them. */
	update(text: string) {
		clearTimeout(this.#timer);
		const trimmed = text.trim();
		if (trimmed.length < MIN_LETTERS) {
			this.clear();
			return;
		}
		const request = ++this.#latest;
		this.#timer = setTimeout(() => void this.#load(trimmed, request), PAUSE_MS);
	}

	/** Load both kinds of suggestions; YAYCSA's show as soon as they're back. */
	async #load(text: string, request: number) {
		const center = this.#center();
		const looksUpPlaces = text.length >= PLACE_MIN_LETTERS;
		this.placesLoading = looksUpPlaces;
		const places = looksUpPlaces ? explorePlaces({ text, center }) : Promise.resolve([]);
		try {
			const own = await exploreSuggestions({ text, center });
			if (request !== this.#latest) return;
			this.sections = own;
			this.shownFor = text;
			this.active = 0;
			// Too short to look up: drop the places of a longer text typed before.
			if (!looksUpPlaces) this.places = [];
		} catch (error) {
			console.error('Search suggestions failed:', error);
		}
		try {
			const found = await places;
			if (request === this.#latest) this.places = found;
		} catch (error) {
			console.error('Address lookup failed:', error);
		} finally {
			if (request === this.#latest) this.placesLoading = false;
		}
	}

	/**
	 * The suggestion Enter should pick for `text`: the highlighted one if the suggestions shown
	 * are for this text, otherwise (typed and pressed Enter before they came back) the first
	 * one, asked for right away. undefined when nothing matches.
	 */
	async pick(text: string): Promise<ExploreSuggestion | undefined> {
		const trimmed = text.trim();
		if (trimmed.length < MIN_LETTERS) return undefined;
		if (trimmed === this.shownFor && this.items.length > 0) return this.items[this.active];
		clearTimeout(this.#timer);
		const request = ++this.#latest;
		const center = this.#center();
		const [own, places] = await Promise.all([
			exploreSuggestions({ text: trimmed, center }),
			explorePlaces({ text: trimmed, center })
		]);
		if (request === this.#latest) {
			this.sections = own;
			this.places = places;
			this.placesLoading = false;
			this.shownFor = trimmed;
			this.active = 0;
		}
		return [...own.businesses, ...own.locations, ...own.products, ...places][0];
	}

	/** Move the highlight down (1) or up (-1), wrapping around. */
	move(step: 1 | -1) {
		const count = this.items.length;
		if (count === 0) return;
		this.active = (this.active + step + count) % count;
	}

	/** Drop every suggestion (and any request on its way). */
	clear() {
		clearTimeout(this.#timer);
		this.#latest++;
		this.sections = noSections;
		this.places = [];
		this.placesLoading = false;
		this.shownFor = '';
		this.active = 0;
	}
}

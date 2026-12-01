'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { CatalogFamily, CatalogShape, CatalogSize } from '@/lib/modelCatalogTypes';

// ─── filter options ──────────────────────────────────────────────────────────

export type Band = { id: string; label: string; min: number; max: number };

/** AUD. min is included, max is not. */
export const PRICE_BANDS: Band[] = [
  { id: '0', label: 'Under $500', min: 0, max: 500 },
  { id: '500', label: '$500 to $999', min: 500, max: 1000 },
  { id: '1000', label: '$1,000 to $1,499', min: 1000, max: 1500 },
  { id: '1500', label: '$1,500 to $1,999', min: 1500, max: 2000 },
  { id: '2000', label: '$2,000 to $2,999', min: 2000, max: 3000 },
  { id: '3000', label: '$3,000 and up', min: 3000, max: Infinity },
];

/** Feet along the longest side, rounded to the nearest foot. */
export const LENGTH_BANDS: Band[] = [
  { id: '0', label: 'Under 7 ft (2.1 m), mini', min: 0, max: 7 },
  { id: '7', label: '7 to 9 ft (2.1 to 2.9 m)', min: 7, max: 10 },
  { id: '10', label: '10 to 11 ft (3 to 3.5 m)', min: 10, max: 12 },
  { id: '12', label: '12 to 13 ft (3.6 to 4.1 m)', min: 12, max: 14 },
  { id: '14', label: '14 to 15 ft (4.2 to 4.7 m)', min: 14, max: 16 },
  { id: '16', label: '16 ft (4.8 m) and up', min: 16, max: Infinity },
];

export const SHAPES: Array<{ id: CatalogShape; label: string }> = [
  { id: 'round', label: 'Round' },
  { id: 'rectangle', label: 'Rectangle' },
  { id: 'square', label: 'Square' },
  { id: 'oval', label: 'Oval' },
];

export type SortKey = 'featured' | 'price' | 'price-desc' | 'size' | 'size-desc' | 'weight' | 'warranty';
export const SORTS: Array<{ id: SortKey; label: string }> = [
  { id: 'featured', label: 'Featured' },
  { id: 'price', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'size', label: 'Size: small to large' },
  { id: 'size-desc', label: 'Size: large to small' },
  { id: 'weight', label: 'Highest weight limit' },
  { id: 'warranty', label: 'Longest frame warranty' },
];

export type View = 'cards' | 'table' | 'map';
export const MAX_COMPARE = 4;
/** Clear space on each side, in metres. Most brands ask for 1.5 m; some say 1 m or 2 m. */
export const GAPS = [1, 1.5, 2, 2.5] as const;
export const DEFAULT_GAP = 1.5;

export interface Filters {
  q: string;
  /** Yard in metres. */
  yardL: number | null;
  yardW: number | null;
  gap: number;
  /** Heaviest jumper in kg. */
  weight: number | null;
  shape: string[];
  ground: string[];
  price: string[];
  length: string[];
  spring: string[];
  brand: string[];
  /** Meets AS 4989:2015. */
  std: boolean;
  warranty: boolean;
  /** Keep sizes whose brand doesn't publish a figure that's being filtered on. */
  unknown: boolean;
  sort: SortKey;
  view: View;
  compare: string[];
  open: string | null;
  show: number;
}

export const PAGE_SIZE = 24;
const LISTS = ['shape', 'ground', 'price', 'length', 'spring', 'brand', 'compare'] as const;
const FLAGS = ['std', 'warranty', 'unknown'] as const;

function positive(value: string | null, max: number): number | null {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 10) / 10, max) : null;
}

function parse(search: string): Filters {
  const params = new URLSearchParams(search);
  const list = (key: string) => params.get(key)?.split('~').filter(Boolean) ?? [];
  const sort = params.get('sort') as SortKey;
  const view = params.get('view') as View;
  const gap = Number(params.get('gap'));
  return {
    q: params.get('q') ?? '',
    yardL: positive(params.get('yardL'), 60),
    yardW: positive(params.get('yardW'), 60),
    gap: (GAPS as readonly number[]).includes(gap) ? gap : DEFAULT_GAP,
    weight: positive(params.get('weight'), 300),
    shape: list('shape'),
    ground: list('ground'),
    price: list('price'),
    length: list('length'),
    spring: list('spring'),
    brand: list('brand'),
    std: params.has('std'),
    warranty: params.has('warranty'),
    unknown: params.has('unknown'),
    sort: SORTS.some((s) => s.id === sort) ? sort : 'featured',
    view: view === 'table' || view === 'map' ? view : 'cards',
    compare: list('compare').slice(0, MAX_COMPARE),
    open: params.get('open'),
    show: positive(params.get('show'), 1000) ?? PAGE_SIZE,
  };
}

function serialize(filters: Filters, currentSearch: string): string {
  // Start from the current query so campaign parameters stay in the URL.
  const params = new URLSearchParams(currentSearch);
  const put = (key: string, value: string | null) => (value ? params.set(key, value) : params.delete(key));
  put('q', filters.q);
  put('yardL', filters.yardL ? String(filters.yardL) : null);
  put('yardW', filters.yardW ? String(filters.yardW) : null);
  put('gap', filters.gap !== DEFAULT_GAP ? String(filters.gap) : null);
  put('weight', filters.weight ? String(filters.weight) : null);
  for (const key of LISTS) put(key, filters[key].join('~'));
  for (const key of FLAGS) put(key, filters[key] ? '1' : null);
  put('sort', filters.sort !== 'featured' ? filters.sort : null);
  put('view', filters.view !== 'cards' ? filters.view : null);
  put('open', filters.open);
  put('show', filters.show > PAGE_SIZE ? String(filters.show) : null);
  return params.toString();
}

// ─── the URL as the store, so every view can be shared and Back works ────────

let pending: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

/** Each window gets its own history entry, so Back closes it instead of leaving the page. */
export type WindowKind = 'details' | 'filters' | 'compare';
let openWindowKind: WindowKind | null = null;
/** The search as last seen, for carrying changes made inside a window back to the page. */
let lastSearch = '';
let pagePath = '';
let goingBack = false;
let afterClose: (() => void) | undefined;

function notify() {
  listeners.forEach((listener) => listener());
}

function snapshot(): string {
  return pending ?? window.location.search;
}

function urlFor(search: string): string {
  return `${window.location.pathname}${search ? `?${search.replace(/^\?/, '')}` : ''}${window.location.hash}`;
}

function historyWindow(): WindowKind | null {
  return (window.history.state as { modelsWindow?: WindowKind } | null)?.modelsWindow ?? null;
}

function write(search: string) {
  pending = search;
  lastSearch = search;
  notify();
  // Browsers limit how often history can change; wait for a pause in typing.
  clearTimeout(timer);
  timer = setTimeout(flush, 200);
}

function flush() {
  clearTimeout(timer);
  if (pending === null) return;
  const search = pending;
  pending = null;
  window.history.replaceState(window.history.state, '', urlFor(search));
}

function onPop() {
  if (window.location.pathname !== pagePath) return;
  const closed = openWindowKind;
  const carried = lastSearch;
  clearTimeout(timer);
  pending = null;
  openWindowKind = historyWindow();
  goingBack = false;
  const after = afterClose;
  afterClose = undefined;
  if (closed && !openWindowKind) {
    // Back from a window: keep the filters and compare list as they were left.
    // Delayed like any other write, so it lands after Next's own history update.
    write(serialize({ ...parse(carried), open: null }, carried));
    if (after) setTimeout(after, 60);
    return;
  }
  lastSearch = window.location.search;
  notify();
}

function openWindow(kind: WindowKind, change: Partial<Filters> = {}) {
  flush();
  const now = window.location.search;
  const search = serialize({ ...parse(now), ...change }, now);
  const state = { ...window.history.state, modelsWindow: kind };
  if (historyWindow()) window.history.replaceState(state, '', urlFor(search));
  else window.history.pushState(state, '', urlFor(search));
  openWindowKind = kind;
  lastSearch = search;
  notify();
}

/** `after` runs once the window is gone and the page is back in its place. */
function closeWindow(after?: () => void) {
  if (goingBack) return;
  if (historyWindow()) {
    goingBack = true;
    afterClose = after;
    window.history.back();
    return;
  }
  openWindowKind = null;
  const now = snapshot();
  write(serialize({ ...parse(now), open: null }, now));
  if (after) setTimeout(after, 60);
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    openWindowKind = historyWindow();
    lastSearch = window.location.search;
    pagePath = window.location.pathname;
    goingBack = false;
    window.addEventListener('popstate', onPop);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    window.removeEventListener('popstate', onPop);
    clearTimeout(timer);
    pending = null;
    openWindowKind = null;
  };
}

export function useFilters() {
  const search = useSyncExternalStore(subscribe, snapshot, () => '');
  const windowKind = useSyncExternalStore(subscribe, () => openWindowKind, () => null);
  const filters = useMemo(() => parse(search), [search]);
  const update = useCallback((change: Partial<Filters>) => {
    const now = snapshot();
    const filterChange = Object.keys(change).some((key) => !['show', 'compare', 'open', 'view'].includes(key));
    const next = { ...parse(now), ...(filterChange ? { show: PAGE_SIZE } : {}), ...change };
    write(serialize(next, now));
  }, []);
  return { filters, update, windowKind, openWindow, closeWindow };
}

export const NO_FILTERS: Partial<Filters> = {
  q: '', yardL: null, yardW: null, gap: DEFAULT_GAP, weight: null, shape: [], ground: [], price: [], length: [],
  spring: [], brand: [], std: false, warranty: false, unknown: false,
};

// ─── matching ────────────────────────────────────────────────────────────────

export type Facet = 'q' | 'yard' | 'weight' | 'shape' | 'ground' | 'price' | 'length' | 'spring' | 'brand' | 'std' | 'warranty';
export type Entry = { family: CatalogFamily; size: CatalogSize };
type Verdict = boolean | 'unknown';

export function roundedFt(size: CatalogSize): number | null {
  return size.lengthCm === null ? null : Math.round(size.lengthCm / 30.48);
}

function inBand(bands: Band[], ids: string[], value: number): boolean {
  return bands.some((band) => ids.includes(band.id) && value >= band.min && value < band.max);
}

/** Clear metres left on the tightest side, or null without a yard or a footprint. */
export function clearMetres(size: CatalogSize, yardL: number | null, yardW: number | null): number | null {
  if (!yardL || !yardW || size.lengthCm === null || size.widthCm === null) return null;
  const long = Math.max(yardL, yardW);
  const short = Math.min(yardL, yardW);
  return Math.min((long - size.lengthCm / 100) / 2, (short - size.widthCm / 100) / 2);
}

function check(facet: Facet, { family, size }: Entry, f: Filters): Verdict {
  switch (facet) {
    case 'q': {
      const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
      if (words.length === 0) return true;
      const text = `${family.brand} ${family.name} ${size.model} ${size.label} ${size.shape}`.toLowerCase();
      const compact = text.replace(/\s+/g, '');
      return words.every((word) => text.includes(word) || compact.includes(word));
    }
    case 'yard': {
      if (!f.yardL || !f.yardW) return true;
      const clear = clearMetres(size, f.yardL, f.yardW);
      // A small allowance so 1.49 m of clearance from rounded specs still counts as 1.5 m.
      return clear === null ? 'unknown' : clear >= f.gap - 0.005;
    }
    case 'weight':
      if (!f.weight) return true;
      return size.weightKg === null ? 'unknown' : size.weightKg >= f.weight;
    case 'shape':
      return f.shape.length === 0 || f.shape.includes(size.shape);
    case 'ground':
      return f.ground.length === 0 || f.ground.includes(size.ground);
    case 'price':
      if (f.price.length === 0) return true;
      return size.price === null ? 'unknown' : inBand(PRICE_BANDS, f.price, size.price);
    case 'length': {
      if (f.length.length === 0) return true;
      const ft = roundedFt(size);
      return ft === null ? 'unknown' : inBand(LENGTH_BANDS, f.length, ft);
    }
    case 'spring':
      return f.spring.length === 0 || f.spring.includes(size.springless ? 'springless' : 'springs');
    case 'brand':
      return f.brand.length === 0 || f.brand.includes(family.brand);
    case 'std':
      return !f.std || size.standard === 'meets';
    case 'warranty':
      if (!f.warranty) return true;
      return size.frameYears === null ? 'unknown' : size.frameYears >= 10;
  }
}

const FACETS: Facet[] = ['q', 'yard', 'weight', 'shape', 'ground', 'price', 'length', 'spring', 'brand', 'std', 'warranty'];

export function verdict(entry: Entry, f: Filters, skip?: Facet): Verdict {
  let unknown = false;
  for (const facet of FACETS) {
    if (facet === skip) continue;
    const result = check(facet, entry, f);
    if (result === false) return false;
    if (result === 'unknown') unknown = true;
  }
  return unknown ? 'unknown' : true;
}

export function passes(entry: Entry, f: Filters, skip?: Facet): boolean {
  const result = verdict(entry, f, skip);
  return result === true || (result === 'unknown' && f.unknown);
}

/** How many trampolines each option would show, with the other filters applied. */
export function facetCounts(entries: Entry[], f: Filters, facet: Facet, keys: (entry: Entry) => string[]): Map<string, number> {
  const families = new Map<string, Set<string>>();
  for (const entry of entries) {
    if (!passes(entry, f, facet)) continue;
    for (const key of keys(entry)) {
      if (!families.has(key)) families.set(key, new Set());
      families.get(key)!.add(entry.family.id);
    }
  }
  return new Map([...families].map(([key, set]) => [key, set.size]));
}

// ─── results ─────────────────────────────────────────────────────────────────

export type Result = { family: CatalogFamily; matching: CatalogSize[]; pick: CatalogSize };

export const compareNullable = (a: number | null, b: number | null, direction: 1 | -1) => {
  if (a === b) return 0;
  if (a === null || b === null) return a === null ? 1 : -1;
  return (a - b) * direction;
};

export const SORT_VALUES: Record<Exclude<SortKey, 'featured'>, { value: (size: CatalogSize) => number | null; direction: 1 | -1 }> = {
  price: { value: (s) => s.price, direction: 1 },
  'price-desc': { value: (s) => s.price, direction: -1 },
  size: { value: (s) => s.lengthCm, direction: 1 },
  'size-desc': { value: (s) => s.lengthCm, direction: -1 },
  weight: { value: (s) => s.weightKg, direction: -1 },
  warranty: { value: (s) => s.frameYears, direction: -1 },
};

/** Which size a card opens on: the one the sort is about, the largest that fits the yard, or the cheapest. */
function pickSize(matching: CatalogSize[], f: Filters): CatalogSize {
  const by = f.sort !== 'featured' ? SORT_VALUES[f.sort] : f.yardL && f.yardW ? SORT_VALUES['size-desc'] : SORT_VALUES.price;
  return [...matching].sort((a, b) => compareNullable(by.value(a), by.value(b), by.direction))[0];
}

/**
 * The default order: one trampoline from each brand, then a second from each,
 * so no brand fills the first screen. Full-size models with a photo come first.
 */
function mixBrands(results: Result[], brandOrder: (brand: string) => number = () => 0): Result[] {
  const rank = (r: Result) => ((r.pick.lengthCm ?? 0) >= 210 ? 0 : 2) + (r.pick.image ? 0 : 1);
  const byBrand = new Map<string, Result[]>();
  for (const result of results) byBrand.set(result.family.brand, [...(byBrand.get(result.family.brand) ?? []), result]);
  const ranked = [...byBrand.values()].flatMap((list) =>
    [...list]
      .sort((a, b) => rank(a) - rank(b) || b.matching.length - a.matching.length)
      .map((result, round) => ({ result, round })),
  );
  return ranked
    .sort((a, b) => Math.floor(rank(a.result) / 2) - Math.floor(rank(b.result) / 2) || a.round - b.round || brandOrder(a.result.family.brand) - brandOrder(b.result.family.brand) || a.result.family.brand.localeCompare(b.result.family.brand))
    .map(({ result }) => result);
}

// Brands with promo codes lead each round of the featured order.
const LEAD_PARTNERS = ['Vuly', 'Springfree', 'GeeTramp', 'Lifespan Kids'];
const partnerRank = (brand: string) => {
  const i = LEAD_PARTNERS.indexOf(brand);
  return i < 0 ? LEAD_PARTNERS.length : i;
};

/**
 * The default order, "Featured": trampolines from partner brands (any size with an
 * affiliate link) first, mixed across those brands, then everything else mixed.
 */
function featuredOrder(results: Result[]): Result[] {
  const isPartner = (r: Result) => r.family.sizes.some((size) => size.sponsored);
  return [
    ...mixBrands(results.filter(isPartner), partnerRank),
    ...mixBrands(results.filter((r) => !isPartner(r))),
  ];
}

export function buildResults(families: CatalogFamily[], f: Filters): Result[] {
  const results = families.flatMap((family) => {
    const matching = family.sizes.filter((size) => passes({ family, size }, f));
    return matching.length ? [{ family, matching, pick: pickSize(matching, f) }] : [];
  });
  if (f.sort === 'featured') return featuredOrder(results);
  const by = SORT_VALUES[f.sort];
  return results.sort((a, b) => compareNullable(by.value(a.pick), by.value(b.pick), by.direction));
}

// ─── active filters, for the removable chips ─────────────────────────────────

export type ActiveFilter = { key: string; label: string; clear: Partial<Filters> };

export function activeFilters(f: Filters): ActiveFilter[] {
  const out: ActiveFilter[] = [];
  if (f.q) out.push({ key: 'q', label: `“${f.q}”`, clear: { q: '' } });
  if (f.yardL && f.yardW) out.push({ key: 'yard', label: `Fits a ${f.yardL} × ${f.yardW} m yard`, clear: { yardL: null, yardW: null } });
  if (f.weight) out.push({ key: 'weight', label: `Weight limit ${f.weight} kg or more`, clear: { weight: null } });
  const lists: Array<['shape' | 'ground' | 'price' | 'length' | 'spring' | 'brand', (id: string) => string | undefined]> = [
    ['price', (id) => PRICE_BANDS.find((b) => b.id === id)?.label],
    ['length', (id) => LENGTH_BANDS.find((b) => b.id === id)?.label],
    ['shape', (id) => SHAPES.find((s) => s.id === id)?.label],
    ['ground', (id) => (id === 'in-ground' ? 'In-ground' : 'Above-ground')],
    ['spring', (id) => (id === 'springless' ? 'Springless' : 'With springs')],
    ['brand', (id) => id],
  ];
  for (const [key, label] of lists) {
    for (const id of f[key]) {
      out.push({ key: `${key}:${id}`, label: label(id) ?? id, clear: { [key]: f[key].filter((other) => other !== id) } });
    }
  }
  if (f.warranty) out.push({ key: 'warranty', label: '10-year frame warranty or longer', clear: { warranty: false } });
  if (f.std) out.push({ key: 'std', label: 'Meets AS 4989:2015', clear: { std: false } });
  return out;
}

export function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((other) => other !== id) : [...list, id];
}

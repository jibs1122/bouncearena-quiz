import { TRAMPOLINES, type Trampoline } from '@/data/trampolines';
import { basisKey, weightBasis, weightBasisLabel } from '@/lib/weightBasis';
import { isAffiliateRow } from '@/lib/affiliate';
import { brandSlug, modelImage } from '@/lib/brands';
import { comparePageHref, getComparePages, resolveSideRows } from '@/lib/comparePages';
import { compareSizeLabel, groupKey, groupRows, isFromPrice, productUrl } from '@/lib/compareShared';
import type { CatalogFamily, CatalogLink, CatalogShape, CatalogSize } from '@/lib/modelCatalogTypes';

// Builds the /models/ catalogue from data/trampolines.ts, which has one row per
// size. Rows are grouped the same way as the brand and comparison pages
// (groupRows), and each size becomes an option on one entry.

const IN_GROUND = /in-?ground/i;

function catalogShape(shape: string): CatalogShape {
  const value = shape.trim().toLowerCase();
  if (value.startsWith('rect')) return 'rectangle';
  if (value === 'round' || value === 'oval' || value === 'square') return value;
  return 'other';
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Both sides of the overall footprint in cm, longest first. */
function dimensions(t: Trampoline): { lengthCm: number | null; widthCm: number | null } {
  const sides = [t.overallLenCm, t.overallWidCm].filter((n): n is number => n !== null && n > 0);
  if (sides.length === 2) return { lengthCm: Math.max(...sides), widthCm: Math.min(...sides) };
  const round = ['round', 'square'].includes(t.shape.trim().toLowerCase());
  if (round && t.overallDiamCm) return { lengthCm: t.overallDiamCm, widthCm: t.overallDiamCm };
  // A few rows give only the size name: "8 x 11 ft", "2.4 m x 4 m".
  const named = t.size.match(/(\d+(?:\.\d+)?)\s*(ft|m)?\s*[x×]\s*(\d+(?:\.\d+)?)\s*(ft|m)\b/i);
  if (named) {
    const unit = (named[4] ?? named[2]).toLowerCase() === 'm' ? 100 : 30.48;
    const [a, b] = [parseFloat(named[1]) * unit, parseFloat(named[3]) * unit];
    return { lengthCm: Math.round(Math.max(a, b)), widthCm: Math.round(Math.min(a, b)) };
  }
  const single = t.size.match(/^(\d+(?:\.\d+)?)\s*(ft|m)\b/i);
  if (single && round) {
    const cm = Math.round(parseFloat(single[1]) * (single[2].toLowerCase() === 'm' ? 100 : 30.48));
    return { lengthCm: cm, widthCm: cm };
  }
  return { lengthCm: t.overallDiamCm ?? null, widthCm: null };
}

function rowId(t: Trampoline): string {
  return slugify([t.brand, t.model, t.size].join(' '));
}

function toSize(t: Trampoline): CatalogSize {
  const { lengthCm, widthCm } = dimensions(t);
  return {
    id: rowId(t),
    label: compareSizeLabel(t),
    model: t.model,
    shape: catalogShape(t.shape),
    lengthCm,
    widthCm,
    ground: IN_GROUND.test(t.model) ? 'in-ground' : 'above-ground',
    springLabel: (t.springSystem ?? '').replace(/;.*$/, ''),
    springless: t.springless,
    springCount: t.springCount,
    heightCm: t.totalHeightCm,
    weightKg: t.maxWeightKg,
    weightBasis: weightBasisLabel([t]),
    weightBasisKey: basisKey(weightBasis(t)),
    brand: t.brand,
    combinedWeightKg: t.combinedWeightKg,
    frameYears: t.warrantyFrameYrs,
    matYears: t.warrantyMatYrs,
    netYears: t.warrantyNetYrs,
    partsYears: t.warrantyPartsYrs,
    standard: t.auStdStatus,
    price: t.priceAud,
    fromPrice: t.priceAud !== null && isFromPrice(t),
    typical: null,
    url: productUrl(t, false),
    affiliateUrl: productUrl(t, true),
    sponsored: isAffiliateRow(t),
    image: modelImage(t.brand, t.model),
  };
}

/** Published model comparisons, keyed by the spec rows each side covers. */
function comparisonLinks(): Map<Trampoline, CatalogLink[]> {
  const byRow = new Map<Trampoline, CatalogLink[]>();
  for (const page of getComparePages()) {
    if (page.type !== 'model') continue;
    for (const side of page.sides) {
      let rows: Trampoline[] = [];
      try {
        rows = resolveSideRows(side);
      } catch {
        continue;
      }
      for (const row of rows) {
        const list = byRow.get(row) ?? [];
        if (!list.some((link) => link.href === comparePageHref(page.slug))) {
          list.push({ href: comparePageHref(page.slug), label: page.title });
        }
        byRow.set(row, list);
      }
    }
  }
  return byRow;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const MIN_FOR_MEDIAN = 6;

/** Sizes compared for the median: same shape, same length to the nearest foot, same ground type. */
function priceGroup(size: CatalogSize): string | null {
  if (size.lengthCm === null || size.lengthCm < 150 || size.shape === 'other') return null;
  return [size.shape, Math.round(size.lengthCm / 30.48), size.ground === 'in-ground' ? 'in' : 'above'].join('|');
}

const area = (size: CatalogSize) => (size.lengthCm ?? 0) * (size.widthCm ?? size.lengthCm ?? 0);

/** Every trampoline in data/trampolines.ts, one entry per model and installation type, with its sizes. */
export function buildCatalog(): CatalogFamily[] {
  const links = comparisonLinks();
  const families = new Map<string, CatalogFamily>();

  const usedIds = new Set<string>();

  for (const group of groupRows(TRAMPOLINES)) {
    for (const row of group.variants) {
      const size = toSize(row);
      // Ids go in the URL (compare=, open=), so keep them unique even if two rows share a name and size.
      for (let n = 2; usedIds.has(size.id); n++) size.id = `${rowId(row)}-${n}`;
      usedIds.add(size.id);
      // In-ground is read from the model name, so the model key already separates it.
      const id = slugify(groupKey(row));
      let family = families.get(id);
      if (!family) {
        family = {
          id,
          brand: group.brand,
          brandHref: `/brands/${brandSlug(group.brand)}/`,
          name: group.model,
          links: [],
          sizes: [],
        };
        families.set(id, family);
      }
      family.sizes.push(size);
      for (const link of links.get(row) ?? []) {
        if (!family.links.some((existing) => existing.href === link.href)) family.links.push(link);
      }
    }
  }

  const all = [...families.values()];
  const groups = new Map<string, number[]>();
  for (const size of all.flatMap((f) => f.sizes)) {
    const key = priceGroup(size);
    if (key && size.price !== null && !size.fromPrice) groups.set(key, [...(groups.get(key) ?? []), size.price]);
  }
  for (const family of all) {
    family.sizes.sort((a, b) => area(a) - area(b) || (a.price ?? 0) - (b.price ?? 0));
    for (const size of family.sizes) {
      const key = priceGroup(size);
      const prices = key ? groups.get(key) : undefined;
      if (key && prices && prices.length >= MIN_FOR_MEDIAN) {
        const [shape, ft, ground] = key.split('|');
        size.typical = {
          price: median(prices),
          count: prices.length,
          label: `${ft} ft ${shape}${ground === 'in' ? ' in-ground' : ''}`,
        };
      }
    }
  }
  return all;
}

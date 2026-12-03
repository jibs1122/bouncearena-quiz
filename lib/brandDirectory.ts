import type { Trampoline } from '@/data/trampolines';
import { weightBasisLabel } from '@/lib/weightBasis';
import { getAllBrands, getBrandRows } from '@/lib/brands';
import { comparePageBrands, getComparePages } from '@/lib/comparePages';
import {
  australianStandardSummary,
  groupPriceRange,
  groupRows,
  isFromPrice,
  longestFootprintCm,
} from '@/lib/compareShared';

export type BrandShape = 'round' | 'oval' | 'square' | 'rectangle';

/** One row of the brands directory, summed up from the brand's sizes in data/trampolines.ts. */
export type BrandRow = {
  name: string;
  slug: string;
  href: string;
  /** One factual sentence from lib/brands.ts. */
  blurb: string;
  /** Model families, grouped the same way as the brand and compare pages. */
  models: number;
  sizes: number;
  /** Lowest and highest listed AUD price across the brand's sizes. */
  minPrice: number | null;
  maxPrice: number | null;
  /** True when every listed price is a model-family "from" price. */
  fromPricesOnly: boolean;
  /** True when at least one listed price is a model-family "from" price. */
  hasFromPrice: boolean;
  /** Shortest and longest overall footprint (longest side), in cm. */
  minLengthCm: number | null;
  maxLengthCm: number | null;
  /** Highest listed per-user weight limit, in kg. */
  topWeightKg: number | null;
  /** How the top weight figure was set, e.g. "Meets AS 4989:2015". */
  topWeightBasis: string | null;
  /** Longest listed frame warranty, in years. */
  topFrameYears: number | null;
  shapes: BrandShape[];
  springless: 'all' | 'some' | 'none';
  inGround: boolean;
  /** AS 4989:2015 status across the brand's sizes. */
  as4989: {
    meets: number;
    doesNotMeet: number;
    notConfirmed: number;
    total: number;
    /** Short label for tables and cards, e.g. "All sizes", "3 of 5 sizes", "Not confirmed". */
    short: string;
    /** Longer label from australianStandardSummary. */
    label: string;
  };
  /** Number of published comparison pages featuring this brand. */
  comparisons: number;
};

const SHAPE_ORDER: BrandShape[] = ['round', 'oval', 'square', 'rectangle'];

function max(values: Array<number | null>): number | null {
  const known = values.filter((value): value is number => value !== null);
  return known.length > 0 ? Math.max(...known) : null;
}

function min(values: Array<number | null>): number | null {
  const known = values.filter((value): value is number => value !== null);
  return known.length > 0 ? Math.min(...known) : null;
}

function as4989(rows: Trampoline[]): BrandRow['as4989'] {
  const summary = australianStandardSummary(rows);
  const short =
    summary.total > 0 && summary.meets === summary.total
      ? 'All sizes'
      : summary.meets > 0
        ? `${summary.meets} of ${summary.total} sizes`
        : summary.total > 0 && summary.doesNotMeet === summary.total
          ? 'Does not meet'
          : 'Not confirmed';
  return {
    meets: summary.meets,
    doesNotMeet: summary.doesNotMeet,
    notConfirmed: summary.notConfirmed,
    total: summary.total,
    short,
    label: summary.label,
  };
}

const isInGround = (row: Trampoline) => /in-?ground/i.test(row.model);

export function buildBrandDirectory(): BrandRow[] {
  const coverage = new Map<string, number>();
  for (const page of getComparePages()) {
    for (const name of comparePageBrands(page)) {
      coverage.set(name, (coverage.get(name) ?? 0) + 1);
    }
  }

  return getAllBrands()
    .map((brand) => ({ brand, rows: getBrandRows(brand.name) }))
    .filter(({ rows }) => rows.length > 0)
    .map(({ brand, rows }) => {
      const price = groupPriceRange(rows);
      const priced = rows.filter((row) => row.priceAud !== null);
      const lengths = rows.map(longestFootprintCm);
      const springlessCount = rows.filter((row) => row.springless).length;
      const shapes = new Set(rows.map((row) => row.shape.toLowerCase()));

      return {
        name: brand.name,
        slug: brand.slug,
        href: `/brands/${brand.slug}/`,
        blurb: brand.blurb,
        models: groupRows(rows).length,
        sizes: rows.length,
        minPrice: price?.low ?? null,
        maxPrice: price?.high ?? null,
        fromPricesOnly: priced.length > 0 && priced.every(isFromPrice),
        hasFromPrice: priced.some(isFromPrice),
        minLengthCm: min(lengths),
        maxLengthCm: max(lengths),
        topWeightKg: max(rows.map((row) => row.maxWeightKg)),
        topWeightBasis: topWeightBasis(rows),
        topFrameYears: max(rows.map((row) => row.warrantyFrameYrs)),
        shapes: SHAPE_ORDER.filter((shape) => shapes.has(shape)),
        springless:
          springlessCount === 0 ? 'none' : springlessCount === rows.length ? 'all' : 'some',
        inGround: rows.some(isInGround),
        as4989: as4989(rows),
        comparisons: coverage.get(brand.name) ?? 0,
      } satisfies BrandRow;
    });
}

function topWeightBasis(rows: Trampoline[]): string | null {
  const top = max(rows.map((row) => row.maxWeightKg));
  if (top === null) return null;
  // Describe one size that carries the top figure, preferring one listed as meeting AS 4989:2015.
  const atTop = rows.filter((row) => row.maxWeightKg === top);
  return weightBasisLabel([atTop.find((row) => row.auStdStatus === 'meets') ?? atTop[0]]);
}

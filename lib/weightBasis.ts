import type { Trampoline } from '@/data/trampolines';

/**
 * How a model's per-jumper weight figure was set, so figures set different ways
 * are never ranked against each other. One rule for every brand:
 * - "as4989": the size is listed as meeting AS 4989:2015, which sets the
 *   per-jumper limit with a static test at five times that weight.
 * - "named": the brand cites another standard (ASTM, EN 71, CE...). The figure
 *   is still the brand's own; we name what it cites.
 * - "brand": the brand's own figure, with no standard we can attach to it.
 *
 * Standards named come from each brand's own site (checked 30 Nov 2026, see
 * research/weight-ratings-2026-11-30.md). Move these to the data sheet when it
 * gets a column for them.
 */

export type WeightBasis =
  | { kind: 'as4989' }
  | { kind: 'named'; standards: string }
  | { kind: 'brand' };

type StandardRule = { brand: string; model?: RegExp; standards: string };

const NAMED_STANDARDS: StandardRule[] = [
  // acon24.com: "All trampolines with nets are CE and ASTM certified".
  { brand: 'ACON', standards: 'ASTM and CE' },
  // berg.com product specs: "CE label Yes", "GS mark (TÜV) Yes".
  { brand: 'BERG', standards: 'CE and GS (TÜV)' },
  // jumpflex.com.au: "Built to … ASTM & CE"; support FAQ lists ASTM F381-16 and EN71.
  { brand: 'Jumpflex', standards: 'ASTM F381 and EN 71' },
  // lifespankids.com.au product pages.
  { brand: 'Lifespan Kids', model: /BounceZone/i, standards: 'AS/NZS 8124 (a toy standard)' },
  { brand: 'Lifespan Kids', model: /HyperJump 3/i, standards: 'EN 71-14' },
  { brand: 'Lifespan Kids', model: /Hoppy/i, standards: 'AS 4989-2006' },
  // plumplay.com.au: "safety tested to recognised standards (EN71-1/2/3/14)".
  { brand: 'Plum', standards: 'EN 71-14' },
];

export function weightBasis(row: Trampoline): WeightBasis {
  if (row.auStdStatus === 'meets') return { kind: 'as4989' };
  const rule = NAMED_STANDARDS.find(
    (entry) => entry.brand === row.brand && (!entry.model || entry.model.test(row.model)),
  );
  return rule ? { kind: 'named', standards: rule.standards } : { kind: 'brand' };
}

export function basisKey(basis: WeightBasis): string {
  return basis.kind === 'named' ? `named:${basis.standards}` : basis.kind;
}

// Draft wording. Goes through copydesk with the rest of the weight copy.
export const WEIGHT_BASIS_TEXT = {
  meetsAll: 'All sizes meet AS 4989:2015',
  meetsOne: 'Meets AS 4989:2015',
  meetsSome: 'Some sizes meet AS 4989:2015',
  brand: "Brand's own figure",
  named: (standards: string) => `Brand's own figure; cites ${standards}`,
};

/** One short line saying how the per-jumper figure for these rows was set. */
export function weightBasisLabel(rows: Trampoline[]): string {
  const bases = rows.map(weightBasis);
  const meets = bases.filter((basis) => basis.kind === 'as4989').length;

  if (meets === rows.length) return rows.length === 1 ? WEIGHT_BASIS_TEXT.meetsOne : WEIGHT_BASIS_TEXT.meetsAll;
  if (meets > 0) return WEIGHT_BASIS_TEXT.meetsSome;

  const named = [...new Set(bases.flatMap((basis) => (basis.kind === 'named' ? [basis.standards] : [])))];
  return named.length === 1 && bases.every((basis) => basis.kind === 'named')
    ? WEIGHT_BASIS_TEXT.named(named[0])
    : WEIGHT_BASIS_TEXT.brand;
}

/**
 * Whether per-jumper figures for these rows can be ranked against each other:
 * all listed as meeting AS 4989:2015, or all from one brand with one basis.
 */
export function weightsComparable(rows: Trampoline[]): boolean {
  if (rows.length < 2) return true;
  const keys = new Set(rows.map((row) => basisKey(weightBasis(row))));
  if (keys.size !== 1) return false;
  if (keys.has('as4989')) return true;
  return new Set(rows.map((row) => row.brand)).size === 1;
}

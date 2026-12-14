/**
 * Builds copydesk briefs for compare pages and brand intros from data/trampolines.ts.
 * Facts and layout notes only: the prose is written by copydesk.
 *
 *   npx tsx scripts/copydesk-briefs.ts <out-dir> [--batches 4] [--skip slug,slug] [--only slug,slug]
 *
 * --only writes just those compare pages, drafts included (run with NODE_ENV=development
 * so drafts load), and no brand briefs.
 *
 * Writes <out-dir>/compare-<n>/<slug>.md (split across n batch folders so they can
 * run in parallel) and <out-dir>/brands/<brand-slug>.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { getComparePages, resolveSides } from '@/lib/comparePages';
import { BRANDS, getBrandRows } from '@/lib/brands';
import { groupRows, compareSizeLabel, type GroupedTrampoline } from '@/lib/compareShared';
import { weightBasis } from '@/lib/weightBasis';
import type { Trampoline } from '@/data/trampolines';

const args = process.argv.slice(2);
const outDir = args[0];
if (!outDir) throw new Error('usage: copydesk-briefs.ts <out-dir> [--batches n] [--skip a,b]');
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const batches = Number(opt('batches') ?? 4);
const skip = new Set((opt('skip') ?? '').split(',').filter(Boolean));
const only = new Set((opt('only') ?? '').split(',').filter(Boolean));

const aud = (n: number) => `$${n.toLocaleString('en-AU')}`;
const uniq = <T,>(xs: T[]) => [...new Set(xs)];
const range = (xs: Array<number | null | undefined>, fmt: (n: number) => string) => {
  const v = xs.filter((x): x is number => typeof x === 'number');
  if (!v.length) return null;
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  return lo === hi ? fmt(lo) : `${fmt(lo)} to ${fmt(hi)}`;
};
const source = (rows: Trampoline[]) =>
  uniq(rows.map((r) => (r.sourceUrl ?? '').replace(/\?.*$/, '').replace(/^https?:\/\/(www\.)?/, '')).filter(Boolean))
    .slice(0, 3)
    .join('; ');

function weightLine(rows: Trampoline[]): string {
  const parts: string[] = [];
  const byBasis = new Map<string, Trampoline[]>();
  for (const r of rows) {
    const b = weightBasis(r);
    const key = b.kind === 'as4989' ? 'set under AS 4989:2015' : b.kind === 'named' ? `the brand's own figure, citing ${b.standards}` : "the brand's own figure, no standard named";
    byBasis.set(key, [...(byBasis.get(key) ?? []), r]);
  }
  const several = byBasis.size > 1;
  for (const [basis, rs] of byBasis) {
    const rated = rs.filter((r) => r.maxWeightKg != null);
    const w = range(rated.map((r) => r.maxWeightKg), (n) => `${n} kg`);
    const missing = rs.filter((r) => r.maxWeightKg == null).map(compareSizeLabel);
    if (w) parts.push(`${w} per jumper${several ? ` on ${rated.map(compareSizeLabel).join(', ')}` : ''} (${basis})`);
    if (missing.length) parts.push(`no per-jumper figure published for ${missing.join(', ')}`);
  }
  return parts.join('; ');
}

function standardLine(rows: Trampoline[]): string {
  const meets = rows.filter((r) => r.auStdStatus === 'meets');
  if (meets.length === rows.length) return 'every size listed as meeting AS 4989:2015';
  if (!meets.length) return 'not listed as meeting AS 4989:2015';
  const not = rows.filter((r) => r.auStdStatus !== 'meets').map(compareSizeLabel);
  return `listed as meeting AS 4989:2015 except ${not.join(', ')}, which ${not.length === 1 ? 'is' : 'are'} not confirmed`;
}

function groupFact(g: GroupedTrampoline): string {
  const rows = g.variants;
  const first = rows[0];
  const shapes = uniq(rows.map((r) => r.shape.toLowerCase())).join(' and ');
  const sizes = rows.map(compareSizeLabel).join(', ');
  const price = range(rows.map((r) => r.priceAud), aud);
  const springs = range(rows.map((r) => r.springCount), (n) => `${n}`);
  const w = (k: keyof Trampoline, label: string) => {
    const v = range(rows.map((r) => r[k] as number | null), (n) => `${n}`);
    if (!v) return `${label} not listed`;
    const missing = rows.filter((r) => r[k] == null).map(compareSizeLabel);
    const unit = v === '1' ? 'year' : 'years';
    return `${label} ${v} ${unit}${missing.length ? ` (not listed for ${missing.join(', ')})` : ''}`;
  };
  const bits = [
    `${shapes}, ${(first.springSystem ?? "spring system not listed").toLowerCase()}`,
    `sizes: ${sizes}`,
    price ? `regular price ${price}` : null,
    springs ? `${springs} springs` : null,
    weightLine(rows),
    standardLine(rows),
    `warranty: ${w('warrantyFrameYrs', 'frame')}, ${w('warrantyMatYrs', 'mat')}, ${w('warrantyNetYrs', 'net')}`,
  ].filter(Boolean);
  return `- ${first.brand} ${first.model}: ${bits.join('; ')}. (source: ${source(rows)})`;
}

function brandAbout(brandName: string): string | null {
  const b = BRANDS.find((x) => x.name === brandName);
  return b ? `- About ${b.name} (site copy, may be reworded): ${b.blurb} (source: lib/brands.ts)` : null;
}

const COMPARE_NOTES = `Output, in this order and nothing else:
Line 1: "Description:" followed by a plain summary of what the page compares, under 160 characters.
Line 2: "Meta:" followed by a meta description of under 155 characters.
Then the opening prose, 2 or 3 short paragraphs, no heading, no H1.
Then an H2 "Quick verdict" with one to three sentences saying which reader each side fits, each tied to a fact (price, shape, size, spring type, standard, warranty). Not which is better.
Then an H2 "Full spec comparison". Under it write at most one sentence, and only for a caveat the table can't show, such as one listed under Caveats. If there is none, write nothing under the heading. A table follows; do not write one.
No links anywhere. Do not mention promo codes; the page template places them.
Under 250 words of prose in total, often less. Write prices as "about $X".
Keep sizes out of the opening unless the point is about size.
Do not suggest more than one person jumping at once. Don't rank per-jumper weight figures that weren't set the same way (see the basis given with each figure).
Do not mention stock, availability, owner reviews or testing.
Say a size is "listed as meeting" AS 4989:2015, never that it "meets" it. A claim about "every" model or size must hold for each one in the facts, including where a figure is not listed.`;

function compareBrief(page: ReturnType<typeof getComparePages>[number]): string {
  const [a, b] = resolveSides(page);
  const factsFor = (side: typeof a) => {
    const lines = [`### ${side.label}`];
    const about = brandAbout(side.rows[0].brand);
    if (about && page.type === 'brand') lines.push(about);
    for (const g of groupRows(side.rows)) lines.push(groupFact(g));
    return lines.join('\n');
  };
  const sameBrand = a.rows[0].brand === b.rows[0].brand;
  const question =
    page.type === 'brand'
      ? `What does each brand offer that the other doesn't, and what does the price difference between ${a.label} and ${b.label} buy?`
      : sameBrand
        ? `What does the dearer of the ${a.label} and ${b.label} add, and who needs it?`
        : `For a family choosing between the ${a.label} and the ${b.label}, which differences decide it?`;
  const caveats = [...a.rows, ...b.rows]
    .filter((r) => r.staticWeightKg != null && r.maxWeightKg == null)
    .map((r) => `${r.brand} lists a ${r.staticWeightKg} kg static frame rating on the ${r.model} ${compareSizeLabel(r)} and no per-jumper figure. The static figure is a frame test, not a limit for jumpers.`);
  return [
    'Type: compare',
    'Site: au',
    `Subject: ${a.label} vs ${b.label} (${page.type} compare page, bouncearena.com.au/compare/${page.slug}/)`,
    `Question: ${question}`,
    'Reader: a parent in Australia comparing the two before buying; a spec table with every size sits below the prose',
    '',
    '## Facts',
    'Prices are regular prices listed on the brand or retailer site, sale prices excluded, checked 1 December 2026.',
    '',
    factsFor(a),
    '',
    factsFor(b),
    ...(caveats.length ? ['', '### Caveats', ...caveats.map((c) => `- ${c}`)] : []),
    '',
    '## Notes',
    COMPARE_NOTES,
    '',
  ].join('\n');
}

function brandBrief(slug: string): string {
  const b = BRANDS.find((x) => x.slug === slug)!;
  const rows = getBrandRows(b.name);
  return [
    'Type: microcopy for a brand page intro (two separate sentences)',
    'Site: au',
    `Subject: ${b.name} brand page intro, bouncearena.com.au/brands/${b.slug}/`,
    `Question: Who is ${b.name}, and what warranty does it give?`,
    `Reader: a parent who has landed on the ${b.name} brand page and wants to know who the brand is before scanning the models`,
    '',
    '## Facts',
    `- Current blurb (site copy; its facts can be used, its wording should not be kept): ${b.blurb} (source: lib/brands.ts)`,
    `- Current warranty sentence (site copy; same): ${b.warranty} (source: lib/brands.ts)`,
    'Range in Australia, regular prices checked 1 December 2026:',
    ...groupRows(rows).map(groupFact),
    '',
    '## Notes',
    'The page prints a generated sentence between the blurb and the warranty sentence giving the number of models and sizes, the shapes, the largest size, and which models are listed as meeting AS 4989:2015. Don\'t repeat sizes, model counts or the standard.',
    'Output exactly two sections:',
    '### blurb',
    `One full sentence with a subject, under 35 words: who ${b.name} is and what kind of trampolines it sells here.`,
    '### warranty',
    'One or two sentences, under 40 words, stating the warranty. Never use "cover" or "covered" for warranty.',
    'No links. No prices. Do not mention stock, availability, owner reviews or testing.',
    '',
  ].join('\n');
}

const pages = getComparePages().filter((p) =>
  only.size ? only.has(p.slug) : p.publishStatus === 'ready' && !skip.has(p.slug),
);
if (only.size && pages.length !== only.size) {
  const found = new Set(pages.map((p) => p.slug));
  throw new Error(`--only: not found ${[...only].filter((s) => !found.has(s)).join(', ')} (drafts need NODE_ENV=development)`);
}
pages.forEach((p, i) => {
  const dir = path.join(outDir, `compare-${(i % batches) + 1}`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${p.slug}.md`), compareBrief(p));
});
const brandDir = path.join(outDir, 'brands');
if (!only.size) fs.mkdirSync(brandDir, { recursive: true });
const brandSlugs = only.size ? [] : BRANDS.map((b) => b.slug).filter((s) => !skip.has(`brand:${s}`) && getBrandRows(BRANDS.find((b) => b.slug === s)!.name).length);
for (const s of brandSlugs) fs.writeFileSync(path.join(brandDir, `${s}.md`), brandBrief(s));
console.log(`${pages.length} compare briefs in ${batches} batches, ${brandSlugs.length} brand briefs -> ${outDir}`);

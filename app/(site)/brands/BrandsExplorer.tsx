'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import BrandLogoAvatar from '@/components/BrandLogoAvatar';
import NewBadge, { isNewBrand } from '@/components/NewBadge';
import type { BrandRow, BrandShape } from '@/lib/brandDirectory';
import { useUrlParams } from '@/lib/useUrlParams';

type Row = BrandRow;

type QuickPick = { id: string; label: string; test: (row: Row) => boolean };
const QUICK_PICKS: QuickPick[] = [
  { id: 'springless', label: 'Springless', test: (row) => row.springless !== 'none' },
  { id: 'in-ground', label: 'In-ground', test: (row) => row.inGround },
  { id: 'rectangle', label: 'Rectangle', test: (row) => row.shapes.includes('rectangle') },
  { id: 'under-500', label: 'Starts under $500', test: (row) => row.minPrice !== null && row.minPrice < 500 },
  { id: 'warranty', label: '10-year frame warranty', test: (row) => (row.topFrameYears ?? 0) >= 10 },
  { id: 'as4989', label: 'Meets AS 4989', test: (row) => row.as4989.meets > 0 },
];

type SortKey = 'name' | 'models' | 'price' | 'weight' | 'warranty';
const SORTS: Array<{ id: SortKey; label: string; value?: (row: Row) => number | null; direction?: 1 | -1 }> = [
  { id: 'name', label: 'Name: A to Z' },
  { id: 'models', label: 'Most models', value: (row) => row.models, direction: -1 },
  { id: 'price', label: 'Lowest starting price', value: (row) => row.minPrice, direction: 1 },
  { id: 'weight', label: 'Highest weight limit', value: (row) => row.topWeightKg, direction: -1 },
  { id: 'warranty', label: 'Longest frame warranty', value: (row) => row.topFrameYears, direction: -1 },
];

const VIEWS = [
  { id: 'cards', label: 'Cards' },
  { id: 'table', label: 'Table' },
] as const;

const SHAPE_NAMES: Record<BrandShape, string> = { round: 'Round', oval: 'Oval', square: 'Square', rectangle: 'Rectangle' };

function ShapeIcon({ shape, className = 'h-4 w-4' }: { shape: BrandShape; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth={1.6}>
      {shape === 'round' && <circle cx="10" cy="10" r="7" />}
      {shape === 'oval' && <ellipse cx="10" cy="10" rx="9" ry="5.5" />}
      {shape === 'square' && <rect x="3" y="3" width="14" height="14" rx="1.5" />}
      {shape === 'rectangle' && <rect x="1" y="4.5" width="18" height="11" rx="1.5" />}
    </svg>
  );
}

function Pill({ pressed, onClick, children, count }: { pressed: boolean; onClick: () => void; children: ReactNode; count?: number }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} disabled={count === 0 && !pressed}
      className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors disabled:opacity-40 ${
        pressed ? 'border-[#17302e] bg-[#17302e] text-white' : 'border-black/15 bg-white text-black/80 hover:border-black/40'
      }`}>
      {children}
      {count !== undefined && <span className={pressed ? 'text-white/70' : 'text-black/55'}>{count}</span>}
    </button>
  );
}

const aud = (value: number) => `$${value.toLocaleString('en-AU')}`;

function years(value: number | null): string {
  if (value === null) return 'Not listed';
  return `${value} ${value === 1 ? 'year' : 'years'}`;
}

const feet = (cm: number) => Math.round(cm / 30.48);
const metres = (cm: number) => (cm / 100).toFixed(1);

function lengthsFt(row: Row): string {
  if (row.minLengthCm === null || row.maxLengthCm === null) return 'Not listed';
  const [low, high] = [feet(row.minLengthCm), feet(row.maxLengthCm)];
  return low === high ? `${low} ft` : `${low} to ${high} ft`;
}

function lengthsM(row: Row): string | null {
  if (row.minLengthCm === null || row.maxLengthCm === null) return null;
  const [low, high] = [metres(row.minLengthCm), metres(row.maxLengthCm)];
  return low === high ? `${low} m` : `${low} to ${high} m`;
}

function priceRange(row: Row): string | null {
  if (row.minPrice === null) return null;
  if (row.fromPricesOnly || row.maxPrice === null || row.maxPrice === row.minPrice) {
    return row.hasFromPrice ? `From ${aud(row.minPrice)}` : aud(row.minPrice);
  }
  return `${aud(row.minPrice)} to ${aud(row.maxPrice)}`;
}

function weight(row: Row): string {
  return row.topWeightKg === null ? 'Not listed' : `${row.topWeightKg} kg`;
}

function features(row: Row): string[] {
  return [
    row.springless === 'all' ? 'Springless' : row.springless === 'some' ? 'Springless models' : null,
    row.inGround ? 'In-ground option' : null,
    row.as4989.meets > 0 ? `AS 4989: ${row.as4989.short.toLowerCase()}` : null,
  ].filter((item): item is string => item !== null);
}

function BrandCard({ row, priority }: { row: Row; priority: boolean }) {
  const price = priceRange(row);
  const featureList = features(row);
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-black/10 bg-white transition-shadow hover:shadow-[0_8px_30px_rgba(23,48,46,0.10)]">
      <Link href={row.href} className="group flex items-center gap-4 border-b border-black/[0.07] p-4">
        {isNewBrand(row.name) && <NewBadge className="pointer-events-none absolute left-2 top-2 z-10 shadow-sm" />}
        <BrandLogoAvatar name={row.name} width={88} height={64} priority={priority} imageClassName="p-2" />
        <span className="min-w-0">
          <h2 className="text-lg font-semibold leading-tight text-black group-hover:underline">{row.name}</h2>
          <span className="mt-1 block text-sm text-black/65">
            {row.models} {row.models === 1 ? 'model' : 'models'}, {row.sizes} {row.sizes === 1 ? 'size' : 'sizes'}
          </span>
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4 pt-3">
        <p className="text-xl font-bold text-black">
          {price ?? <span className="text-[15px] font-medium text-black/60">No price listed</span>}
        </p>
        <p className="mt-1.5 line-clamp-3 text-sm leading-6 text-black/65">{row.blurb}</p>

        <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-black/[0.07] pt-3 text-xs">
          <div>
            <dt className="text-black/55">Sizes</dt>
            <dd className="mt-0.5 font-medium text-black/85">
              {lengthsFt(row)}
              {lengthsM(row) && <span className="block font-normal text-black/55">{lengthsM(row)}</span>}
            </dd>
          </div>
          <div><dt className="text-black/55">Top weight limit</dt><dd className="mt-0.5 font-medium text-black/85">{weight(row)}{row.topWeightBasis && <span className="mt-0.5 block text-[11px] font-normal leading-snug text-black/50">{row.topWeightBasis}</span>}</dd></div>
          <div><dt className="text-black/55">Longest frame warranty</dt><dd className="mt-0.5 font-medium text-black/85">{years(row.topFrameYears)}</dd></div>
        </dl>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-black/65">
          {row.shapes.length > 0 && (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {row.shapes.map((shape) => (
                <span key={shape} className="flex items-center gap-1">
                  <ShapeIcon shape={shape} className="h-4 w-4 text-black/55" />
                  <span>{SHAPE_NAMES[shape]}</span>
                </span>
              ))}
            </span>
          )}
          {featureList.length > 0 && <span>{featureList.join(' · ')}</span>}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <Link href={row.href} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-[#247f7a] px-3 text-sm font-semibold text-white transition-colors hover:bg-[#1c6662]">
            View brand<span className="sr-only">: {row.name}</span>
          </Link>
          {row.comparisons > 0 && (
            <Link href={`/compare/?a=${row.slug}`} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-black/15 px-3 text-sm font-medium text-black/80 hover:border-black/40">
              {row.comparisons} {row.comparisons === 1 ? 'comparison' : 'comparisons'}<span className="sr-only"> with {row.name}</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

const COLUMNS = ['Brand', 'Price range', 'Models', 'Sizes', 'Top weight limit', 'Longest frame warranty', 'Shapes', 'Springless', 'In-ground', 'AS 4989'];

function BrandTable({ rows }: { rows: Row[] }) {
  const cell = 'border-b border-black/[0.06] px-2.5 py-2 group-hover:bg-[#f9fbfb]';
  return (
    <div className="overflow-x-auto rounded-2xl border border-black/10 max-lg:max-h-[max(320px,calc(100dvh-170px))] max-lg:overflow-y-auto" tabIndex={0} role="region" aria-label="Brand table">
      <table className="w-full min-w-[960px] border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            {COLUMNS.map((label, i) => (
              <th key={label} scope="col" className={`sticky top-0 border-b border-black/10 bg-[#f4f8f7] px-2.5 py-2 text-left text-xs font-semibold text-black/70 ${i === 0 ? 'left-0 z-20 sm:min-w-[180px]' : 'z-10'}`}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.slug} className="group">
              <th scope="row" className="sticky left-0 z-10 border-b border-black/[0.06] bg-white px-2.5 py-2 text-left font-normal group-hover:bg-[#f9fbfb]">
                <Link href={row.href} className="flex min-h-11 items-center gap-2.5">
                  <BrandLogoAvatar name={row.name} width={44} height={36} imageClassName="p-1" className="rounded-lg" />
                  <span className="font-semibold text-[#1c6662] underline underline-offset-2">{row.name}</span>
                </Link>
              </th>
              <td className={`${cell} font-medium`}>{priceRange(row) ?? <span className="text-black/50">Not listed</span>}</td>
              <td className={`${cell} tabular-nums`}>{row.models}</td>
              <td className={cell}>
                {lengthsFt(row)}
                {lengthsM(row) && <span className="block text-xs text-black/55">{lengthsM(row)}</span>}
              </td>
              <td className={cell}>{weight(row)}{row.topWeightBasis && <span className="mt-0.5 block text-[11px] leading-snug text-black/50">{row.topWeightBasis}</span>}</td>
              <td className={cell}>{years(row.topFrameYears)}</td>
              <td className={cell}>
                <span className="flex gap-1">
                  {row.shapes.map((shape) => (
                    <span key={shape} title={SHAPE_NAMES[shape]}>
                      <ShapeIcon shape={shape} className="h-4 w-4 text-black/60" />
                      <span className="sr-only">{SHAPE_NAMES[shape]}</span>
                    </span>
                  ))}
                </span>
              </td>
              <td className={cell}>
                {row.springless === 'all' ? 'All' : row.springless === 'some' ? 'Some' : <span className="text-black/40">No</span>}
              </td>
              <td className={cell}>{row.inGround ? 'Yes' : <span className="text-black/40">No</span>}</td>
              <td className={cell}>
                {row.as4989.meets > 0 ? row.as4989.short : <span className="text-black/50">{row.as4989.short}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function BrandsExplorer({ rows }: { rows: Row[] }) {
  const [params, set] = useUrlParams();
  const query = params.get('q') ?? '';
  const picks = (params.get('f') ?? '').split(',').filter((id) => QUICK_PICKS.some((pick) => pick.id === id));
  const sort = SORTS.find((option) => option.id === params.get('sort')) ?? SORTS[0];
  const view = params.get('view') === 'table' ? 'table' : 'cards';

  const matchesQuery = (row: Row) => !query.trim() || row.name.toLowerCase().includes(query.trim().toLowerCase());
  const passes = (row: Row, ids: string[]) => matchesQuery(row) && ids.every((id) => QUICK_PICKS.find((pick) => pick.id === id)!.test(row));

  // About a dozen rows, so no memo.
  const results = rows.filter((row) => passes(row, picks));
  const { value, direction = 1 } = sort;
  if (value) {
    results.sort((a, b) => {
      const [x, y] = [value(a), value(b)];
      if (x === y) return a.name.localeCompare(b.name);
      if (x === null || y === null) return x === null ? 1 : -1;
      return (x - y) * direction;
    });
  } else {
    results.sort((a, b) => a.name.localeCompare(b.name));
  }

  const togglePick = (id: string) => {
    const next = picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id];
    set({ f: next.join(',') || null });
  };
  const clearAll = () => set({ q: null, f: null });
  const active = picks.length > 0 || query.trim() !== '';

  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-12 sm:px-8 lg:px-10">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-[1.3] basis-40 sm:flex-1 sm:basis-52">
          <span className="sr-only">Search brands</span>
          <svg aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-3.5 h-5 w-5 text-black/45" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="9" cy="9" r="5.5" /><path d="m13.2 13.2 3.3 3.3" /></svg>
          <input type="search" value={query} onChange={(event) => set({ q: event.currentTarget.value || null })} placeholder="Brand name"
            className="h-12 w-full rounded-xl border border-black/20 bg-white pl-10 pr-2 text-base text-black placeholder:text-black/50" />
        </label>
        <label className="min-w-0 flex-1 basis-40 sm:flex-none">
          <span className="sr-only">Sort</span>
          <select value={sort.id} onChange={(event) => set({ sort: event.currentTarget.value === 'name' ? null : event.currentTarget.value })}
            className="h-12 w-full rounded-xl border border-black/20 bg-white px-3 text-base font-medium sm:text-sm">
            {SORTS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <div role="group" aria-label="View" className="hidden h-12 rounded-xl bg-black/[0.05] p-1 sm:flex">
          {VIEWS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => set({ view: id === 'cards' ? null : id })}
              className={`rounded-lg px-3 text-sm font-medium transition-colors ${view === id ? 'bg-white text-black shadow-sm' : 'text-black/65 hover:text-black'}`}>{label}</button>
          ))}
        </div>
      </div>

      <div role="group" aria-label="Quick filters" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {QUICK_PICKS.map((pick) => {
          const on = picks.includes(pick.id);
          const count = on ? undefined : rows.filter((row) => passes(row, [...picks, pick.id])).length;
          return <Pill key={pick.id} pressed={on} count={count} onClick={() => togglePick(pick.id)}>{pick.label}</Pill>;
        })}
      </div>

      {sort.id === 'weight' && (
        // Draft wording. Goes through copydesk with the rest of the weight copy.
        <p className="mt-3 rounded-xl bg-[#f4f8f7] px-4 py-2.5 text-sm text-black/75">
          Weight limits come from each brand and aren&apos;t all set by the same test, so a higher figure isn&apos;t always a stronger trampoline.{' '}
          <Link href="/trampoline-weight-limits/" className="font-medium text-[#1c6662] underline underline-offset-2">How weight limits work</Link>
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-4">
        <p aria-live="polite" className="mr-1 text-sm text-black/70">
          <span className="font-semibold text-black">{results.length} {results.length === 1 ? 'brand' : 'brands'}</span>
        </p>
        {active && <button type="button" onClick={clearAll} className="min-h-11 px-1 text-xs text-black/65 underline underline-offset-2 hover:text-black">Clear all</button>}
      </div>

      <div className="mt-3 sm:mt-4">
        {results.length === 0 ? (
          <div className="rounded-2xl border border-black/10 px-6 py-12 text-center">
            <p className="text-lg font-semibold">No brands match all of these filters</p>
            <div className="mt-4 flex justify-center"><Pill pressed={false} onClick={clearAll}>Clear all filters</Pill></div>
          </div>
        ) : view === 'table' ? (
          <>
            <div className="sm:hidden">
              <ul className="grid gap-5">{results.map((row, i) => <li key={row.slug} className="grid"><BrandCard row={row} priority={i < 2} /></li>)}</ul>
            </div>
            <div className="hidden sm:block"><BrandTable rows={results} /></div>
          </>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.map((row, i) => <li key={row.slug} className="grid"><BrandCard row={row} priority={i < 4} /></li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

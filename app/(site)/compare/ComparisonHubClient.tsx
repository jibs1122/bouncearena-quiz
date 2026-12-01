'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState, type ReactNode } from 'react';
import BrandLogoAvatar from '@/components/BrandLogoAvatar';
import type { HubBrand, HubBrandComparison, HubBrandRef, HubModelComparison } from '@/lib/compareHub';
import { useUrlParams } from '@/lib/useUrlParams';

type ComparisonHubClientProps = {
  brands: HubBrand[];
  brandComparisons: HubBrandComparison[];
  modelComparisons: HubModelComparison[];
  popular: HubBrandComparison[];
};

const PAGE_SIZE = 12;

type TypeFilter = 'all' | 'brand' | 'model';

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function matchesSearch(text: string, query: string): boolean {
  const terms = normalizeText(query).split(' ').filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = normalizeText(text);
  return terms.every((term) => haystack.includes(term));
}

/** One brand: pages that include it. Two brands: pages with both and no other brand. */
function matchesBrands(brands: HubBrandRef[], selected: string[]): boolean {
  if (selected.length === 0) return true;
  const slugs = new Set(brands.map((brand) => brand.slug));
  if (selected.length === 1) return slugs.has(selected[0]);
  return selected.every((slug) => slugs.has(slug)) && [...slugs].every((slug) => selected.includes(slug));
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function LogoTile({ name, size = 56 }: { name: string; size?: number }) {
  return (
    <span aria-hidden="true" className="flex shrink-0">
      <BrandLogoAvatar name={name} width={size} height={size} imageClassName="p-1.5" />
    </span>
  );
}

function Vs({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold uppercase text-black/60 ring-1 ring-black/10 ${className}`}>
      vs
    </span>
  );
}

function DraftBadge() {
  return (
    <span className="ml-2 inline-block rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 align-middle text-[10px] font-semibold text-amber-700">
      Draft
    </span>
  );
}

function Pill({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-black/15 bg-white px-4 text-sm font-medium text-black/80 transition-colors hover:border-black/40">
      {children}
    </button>
  );
}

export function BrandComparisonCard({ comparison }: { comparison: HubBrandComparison }) {
  return (
    <Link href={comparison.href} className="group flex h-full flex-col rounded-2xl border border-black/10 bg-white p-4 transition-shadow hover:shadow-[0_8px_30px_rgba(23,48,46,0.10)]">
      <span className="flex items-center gap-2">
        <LogoTile name={comparison.brands[0].name} size={64} />
        <Vs />
        <LogoTile name={comparison.brands[1].name} size={64} />
      </span>
      <h3 className="mt-3 text-[15px] font-semibold leading-snug text-black group-hover:underline">
        {comparison.title}
        {comparison.isDraft && <DraftBadge />}
      </h3>
      <p className="mt-1 line-clamp-2 text-sm leading-6 text-black/65">{comparison.intro}</p>
      <span className="mt-auto pt-3 text-sm font-semibold text-[#1c6662] underline underline-offset-2">Read comparison</span>
    </Link>
  );
}

function ModelComparisonCard({ comparison }: { comparison: HubModelComparison }) {
  const brandLine = comparison.brands.map((brand) => brand.name).join(' vs ');
  return (
    <Link href={comparison.href} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-black/10 bg-white transition-shadow hover:shadow-[0_8px_30px_rgba(23,48,46,0.10)]">
      <span className="relative grid aspect-[2/1] grid-cols-2 border-b border-black/[0.07] bg-white">
        {comparison.sides.map((side, i) => (
          <span key={i} className="relative">
            {side.image ? (
              <Image src={side.image} alt="" fill sizes="(min-width: 1280px) 160px, (min-width: 640px) 22vw, 46vw" className="object-contain p-3" />
            ) : side.brand ? (
              <span className="flex h-full items-center justify-center p-4"><LogoTile name={side.brand} size={64} /></span>
            ) : null}
          </span>
        ))}
        <Vs className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
      </span>
      <span className="flex flex-1 flex-col p-4 pt-3">
        {brandLine && <span className="text-xs font-semibold text-black/60">{brandLine}</span>}
        <h3 className="mt-0.5 text-[15px] font-semibold leading-snug text-black group-hover:underline">
          {comparison.title}
          {comparison.isDraft && <DraftBadge />}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-6 text-black/65">{comparison.description}</p>
      </span>
    </Link>
  );
}

function BrandSelect({ id, label, value, options, onChange }: {
  id: string;
  label: string;
  value: string;
  options: Array<{ brand: HubBrand; count: number }>;
  onChange: (slug: string) => void;
}) {
  const brand = options.find((entry) => entry.brand.slug === value)?.brand;
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="block text-xs text-black/60">{label}</label>
      <div className="mt-1 flex items-center gap-2 rounded-xl border border-black/20 bg-white p-1.5 pr-0">
        {brand ? (
          <LogoTile name={brand.name} size={40} />
        ) : (
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f4f8f7] text-lg text-black/30">?</span>
        )}
        <select id={id} value={value} onChange={(event) => onChange(event.currentTarget.value)}
          className="h-11 min-w-0 flex-1 bg-transparent pr-3 text-base font-semibold text-black outline-none">
          <option value="">Any brand</option>
          {options.map(({ brand: entry, count }) => (
            <option key={entry.slug} value={entry.slug}>{entry.name} ({count})</option>
          ))}
        </select>
      </div>
    </div>
  );
}

function Section({ title, count, children, shown, onMore }: {
  title: string; count: number; children: ReactNode; shown: number; onMore: () => void;
}) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="text-xl font-bold text-black">
        {title} <span className="text-base font-normal text-black/55">{count}</span>
      </h2>
      <div className="mt-3">{children}</div>
      {count > shown && (
        <div className="mt-6 text-center">
          <p className="mb-3 text-sm text-black/60">Showing {shown} of {count}</p>
          <button type="button" onClick={onMore} className="min-h-12 rounded-xl border border-black/20 px-8 text-sm font-semibold hover:border-black/50">Show more</button>
        </div>
      )}
    </section>
  );
}

export default function ComparisonHubClient({ brands, brandComparisons, modelComparisons, popular }: ComparisonHubClientProps) {
  const [params, set] = useUrlParams();
  const brandSlugs = new Set(brands.map((brand) => brand.slug));
  const a = brandSlugs.has(params.get('a') ?? '') ? params.get('a')! : '';
  const b = a && brandSlugs.has(params.get('b') ?? '') && params.get('b') !== a ? params.get('b')! : '';
  const query = params.get('q') ?? '';
  const typeParam = params.get('type');
  const type: TypeFilter = typeParam === 'brand' || typeParam === 'model' ? typeParam : 'all';
  const filterKey = [a, b, query, type].join('|');
  const [shown, setShown] = useState({ key: filterKey, brand: PAGE_SIZE, model: PAGE_SIZE });
  const limits = shown.key === filterKey ? shown : { key: filterKey, brand: PAGE_SIZE, model: PAGE_SIZE };
  const more = (kind: 'brand' | 'model') => setShown({ ...limits, [kind]: limits[kind] + PAGE_SIZE * 2 });

  const selected = useMemo(() => [a, b].filter(Boolean), [a, b]);
  const nameOf = (slug: string) => brands.find((brand) => brand.slug === slug)?.name ?? slug;

  // How many pages (brand or model) cover each pair of brands.
  const pairCounts = useMemo(() => {
    const counts = new Map<string, Map<string, number>>();
    for (const comparison of [...brandComparisons, ...modelComparisons]) {
      for (const x of comparison.brands) {
        for (const y of comparison.brands) {
          if (x.slug === y.slug) continue;
          const row = counts.get(x.slug) ?? new Map<string, number>();
          row.set(y.slug, (row.get(y.slug) ?? 0) + 1);
          counts.set(x.slug, row);
        }
      }
    }
    return counts;
  }, [brandComparisons, modelComparisons]);

  const firstOptions = brands.map((brand) => ({ brand, count: brand.totalCount }));
  // The second brand only offers brands that share a comparison with the first.
  const secondOptions = a
    ? brands
      .filter((brand) => brand.slug !== a && (pairCounts.get(a)?.has(brand.slug) || brand.slug === b))
      .map((brand) => ({ brand, count: pairCounts.get(a)?.get(brand.slug) ?? 0 }))
    : firstOptions;

  const brandMatches = useMemo(() => brandComparisons.filter((comparison) =>
    matchesBrands(comparison.brands, selected) &&
    matchesSearch(`${comparison.title} ${comparison.labelA} ${comparison.labelB} ${comparison.intro}`, query)),
  [brandComparisons, selected, query]);

  const modelMatches = useMemo(() => modelComparisons.filter((comparison) =>
    matchesBrands(comparison.brands, selected) &&
    matchesSearch(`${comparison.title} ${comparison.description} ${comparison.labels.join(' ')} ${comparison.brands.map((brand) => brand.name).join(' ')}`, query)),
  [modelComparisons, selected, query]);

  const direct = selected.length === 2
    ? brandComparisons.find((comparison) => matchesBrands(comparison.brands, selected))
    : undefined;
  const showBrand = type !== 'model';
  const showModel = type !== 'brand';
  const total = (showBrand ? brandMatches.length : 0) + (showModel ? modelMatches.length : 0);

  const chips: Array<{ key: string; label: string; clear: Record<string, string | null> }> = [
    ...selected.map((slug) => ({ key: slug, label: nameOf(slug), clear: slug === a ? { a: b || null, b: null } : { a, b: null } })),
    ...(type !== 'all' ? [{ key: 'type', label: type === 'brand' ? 'Brand vs brand' : 'Model vs model', clear: { type: null } }] : []),
    ...(query.trim() ? [{ key: 'q', label: `“${query.trim()}”`, clear: { q: null } }] : []),
  ];

  const types: Array<{ id: TypeFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: brandMatches.length + modelMatches.length },
    { id: 'brand', label: 'Brands', count: brandMatches.length },
    { id: 'model', label: 'Models', count: modelMatches.length },
  ];

  const changeFirst = (slug: string) => {
    if (!slug) {
      set({ a: b || null, b: null });
      return;
    }
    const keepB = b && pairCounts.get(slug)?.has(b) ? b : null;
    set({ a: slug, b: keepB });
  };

  return (
    <>
      <div className="mx-auto max-w-[1360px] px-4 pb-16 pt-4 sm:px-8 sm:pt-6 lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-2 text-sm text-black/60">
          <Link href="/" className="inline-flex min-h-11 items-center transition-colors hover:text-black">Home</Link>
          <span aria-hidden="true">/</span>
          <span className="text-black/70">Compare</span>
        </nav>
        <h1 className="text-3xl font-bold tracking-tight text-black sm:text-4xl">Compare trampoline brands and models</h1>
        <p className="mt-2 text-black/70">
          {plural(brandComparisons.length, 'brand comparison')} and {plural(modelComparisons.length, 'model comparison')}.<span className="hidden sm:inline"> Each one sets two trampolines or two brands side by side on price, size, warranty and the Australian Standard.</span>
        </p>

        <section aria-labelledby="matchup-heading" className="mt-5 grid gap-4 rounded-3xl bg-[#eaf3f1] p-4 sm:p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-8">
          <div>
            <h2 id="matchup-heading" className="text-xl font-bold text-black">Pick two brands</h2>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
              <BrandSelect id="brand-a" label="First brand" value={a} options={firstOptions} onChange={changeFirst} />
              <Vs className="mx-auto sm:mb-3" />
              <BrandSelect id="brand-b" label="Second brand" value={b} options={secondOptions}
                onChange={(slug) => set(a ? { b: slug || null } : { a: slug || null })} />
            </div>
          </div>

          <div aria-live="polite" className="rounded-2xl bg-white p-4 sm:p-5">
            {direct ? (
              <div>
                <div className="flex items-center gap-3">
                  <span className="flex shrink-0 items-center gap-2">
                    <LogoTile name={direct.brands[0].name} size={48} />
                    <Vs />
                    <LogoTile name={direct.brands[1].name} size={48} />
                  </span>
                  <span className="min-w-0 text-base font-semibold leading-snug text-black">{direct.title}</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  {modelMatches.length > 0 && (
                    <span className="text-sm text-black/65">{plural(modelMatches.length, 'model comparison')} for these two below</span>
                  )}
                  <Link href={direct.href} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#247f7a] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1c6662] sm:w-auto">
                    Read comparison
                  </Link>
                </div>
              </div>
            ) : selected.length === 2 ? (
              <div>
                <p className="text-sm text-black/75">
                  {modelMatches.length > 0
                    ? `No brand comparison for ${nameOf(a)} and ${nameOf(b)} yet. ${plural(modelMatches.length, 'model comparison')} below.`
                    : `No comparison for ${nameOf(a)} and ${nameOf(b)} yet. See each brand on its own:`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selected.map((slug) => (
                    <Pill key={slug} onClick={() => set({ a: slug, b: null })}>
                      {nameOf(slug)} comparisons
                    </Pill>
                  ))}
                </div>
              </div>
            ) : selected.length === 1 ? (
              <div className="flex items-center gap-4">
                <LogoTile name={nameOf(a)} size={48} />
                <p className="text-sm text-black/75">
                  <span className="font-semibold text-black">{nameOf(a)}</span>: {plural(brandMatches.length, 'brand comparison')} and {plural(modelMatches.length, 'model comparison')}. Pick a second brand to narrow it down.
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-semibold text-black">Popular comparisons</p>
                <ul className="mt-2 grid gap-x-4 sm:grid-cols-2">
                  {popular.map((comparison) => (
                    <li key={comparison.slug}>
                      <Link href={comparison.href} className="group flex min-h-12 items-center gap-2.5 border-b border-black/[0.07] text-sm font-medium text-black/85">
                        <span aria-hidden="true" className="flex -space-x-1.5">
                          {comparison.brands.map((brand) => (
                            <span key={brand.slug} className="flex rounded-lg ring-2 ring-white">
                              <BrandLogoAvatar name={brand.name} width={32} height={32} className="rounded-lg" imageClassName="p-0.5" />
                            </span>
                          ))}
                        </span>
                        <span className="group-hover:underline">{comparison.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        <div className="mt-5 flex flex-wrap items-center gap-2 sm:mt-6">
          <label className="relative min-w-0 flex-1 basis-56">
            <span className="sr-only">Search comparisons</span>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-3.5 h-5 w-5 text-black/45" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="9" cy="9" r="5.5" /><path d="m13.2 13.2 3.3 3.3" /></svg>
            <input type="search" value={query} onChange={(event) => set({ q: event.currentTarget.value || null })} placeholder="Brand or model, e.g. Ultra 2"
              className="h-12 w-full rounded-xl border border-black/20 bg-white pl-10 pr-2 text-base text-black placeholder:text-black/50" />
          </label>
          <div role="group" aria-label="Comparison type" className="flex flex-1 rounded-xl bg-black/[0.05] p-1 sm:flex-none">
            {types.map(({ id, label, count }) => (
              <button key={id} type="button" aria-pressed={type === id} onClick={() => set({ type: id === 'all' ? null : id })}
                className={`min-h-11 flex-auto rounded-lg px-3 text-sm font-medium transition-colors ${type === id ? 'bg-white text-black shadow-sm' : 'text-black/65 hover:text-black'}`}>
                {label} <span className={type === id ? 'text-black/55' : 'text-black/45'}>{count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-4">
          <p aria-live="polite" className="mr-1 text-sm text-black/70">
            <span className="font-semibold text-black">{plural(total, 'comparison')}</span>
          </p>
          {chips.map((chip) => (
            <button key={chip.key} type="button" onClick={() => set(chip.clear)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#eaf3f1] px-3 text-xs font-medium text-[#17302e] hover:bg-[#d5e9e6]">
              {chip.label}<span aria-hidden="true">×</span><span className="sr-only">, remove</span>
            </button>
          ))}
          {chips.length > 1 && (
            <button type="button" onClick={() => set({ a: null, b: null, q: null, type: null })} className="min-h-11 px-1 text-xs text-black/65 underline underline-offset-2 hover:text-black">Clear all</button>
          )}
        </div>

        <div className="mt-4 sm:mt-5">
          {total === 0 ? (
            <div className="rounded-2xl border border-black/10 px-6 py-12 text-center">
              <p className="text-lg font-semibold">No comparisons match all of these filters</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Pill onClick={() => set({ a: null, b: null, q: null, type: null })}>Clear all filters</Pill>
                <Link href="/quiz/" className="inline-flex min-h-11 items-center rounded-full border border-black/15 px-4 text-sm font-medium text-black/80 hover:border-black/40">Take the quiz</Link>
              </div>
            </div>
          ) : (
            <>
              {showBrand && brandMatches.length > 0 && (
                <Section title="Brand vs brand" count={brandMatches.length} shown={limits.brand} onMore={() => more('brand')}>
                  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {brandMatches.slice(0, limits.brand).map((comparison) => (
                      <li key={comparison.slug} className="grid"><BrandComparisonCard comparison={comparison} /></li>
                    ))}
                  </ul>
                </Section>
              )}
              {showModel && modelMatches.length > 0 && (
                <Section title="Model vs model" count={modelMatches.length} shown={limits.model} onMore={() => more('model')}>
                  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {modelMatches.slice(0, limits.model).map((comparison) => (
                      <li key={comparison.slug} className="grid"><ModelComparisonCard comparison={comparison} /></li>
                    ))}
                  </ul>
                </Section>
              )}
            </>
          )}
        </div>
      </div>

      <section aria-labelledby="index-heading" className="border-t border-black/10 bg-[#f4f8f7]">
        <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-10">
          <h2 id="index-heading" className="text-xl font-bold text-black">Comparisons by brand</h2>
          <div className="mt-4 grid items-start gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((brand) => {
              const links = [
                ...brandComparisons.filter((comparison) => comparison.brands.some((entry) => entry.slug === brand.slug)),
                ...modelComparisons.filter((comparison) => comparison.brands.some((entry) => entry.slug === brand.slug)),
              ];
              return (
                <details key={brand.slug} className="border-b border-black/10">
                  <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-4 text-sm font-semibold text-black">
                    {brand.name}
                    <span className="font-normal text-black/60">{links.length}</span>
                  </summary>
                  <ul className="pb-3 text-sm">
                    {links.map((comparison) => (
                      <li key={comparison.slug}>
                        <Link href={comparison.href} className="flex min-h-11 items-center text-[#1c6662] underline underline-offset-2">{comparison.title}</Link>
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/models/" className="inline-flex min-h-11 items-center rounded-xl bg-[#247f7a] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1c6662]">
              Compare every model in one table
            </Link>
            <Link href="/quiz/" className="inline-flex min-h-11 items-center rounded-xl border border-black/20 bg-white px-5 text-sm font-semibold text-black hover:border-black/50">
              Take the trampoline quiz
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

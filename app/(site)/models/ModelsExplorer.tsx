'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { CatalogFamily, CatalogShape } from '@/lib/modelCatalogTypes';
import {
  MAX_COMPARE, NO_FILTERS, PAGE_SIZE, SORTS, SORT_VALUES, activeFilters, buildResults, compareNullable, toggle, useFilters, verdict,
  type Entry, type Filters, type SortKey, type View,
} from './catalogState';
import { Pill } from './catalogUi';
import FitFinder from './FitFinder';
import FilterPanel from './FilterPanel';
import ModelCard from './ModelCard';
import SpecTable from './SpecTable';
import PriceMap from './PriceMap';
import ModelDetails from './ModelDetails';
import ComparePanel from './ComparePanel';
import Dialog from './Dialog';

const VIEWS: Array<{ id: View; label: string }> = [
  { id: 'cards', label: 'Cards' },
  { id: 'table', label: 'Table' },
  { id: 'map', label: 'Chart' },
];

/** `only` is the filter on its own, for the count. `change` adds or removes it. */
type QuickPick = { label: string; only: Partial<Filters>; on: (f: Filters) => boolean; change: (f: Filters) => Partial<Filters> };
const QUICK_PICKS: QuickPick[] = [
  { label: 'Under $500', only: { price: ['0'] }, on: (f) => f.price.includes('0'), change: (f) => ({ price: toggle(f.price, '0') }) },
  { label: 'Rectangle', only: { shape: ['rectangle'] }, on: (f) => f.shape.includes('rectangle'), change: (f) => ({ shape: toggle(f.shape, 'rectangle') }) },
  { label: 'In-ground', only: { ground: ['in-ground'] }, on: (f) => f.ground.includes('in-ground'), change: (f) => ({ ground: toggle(f.ground, 'in-ground') }) },
  { label: 'Springless', only: { spring: ['springless'] }, on: (f) => f.spring.includes('springless'), change: (f) => ({ spring: toggle(f.spring, 'springless') }) },
  { label: 'Mini, under 7 ft', only: { length: ['0'] }, on: (f) => f.length.includes('0'), change: (f) => ({ length: toggle(f.length, '0') }) },
  { label: '10-year frame warranty', only: { warranty: true }, on: (f) => f.warranty, change: (f) => ({ warranty: !f.warranty }) },
  { label: 'Meets AS 4989:2015', only: { std: true }, on: (f) => f.std, change: (f) => ({ std: !f.std }) },
];

function SortSelect({ filters, update, className }: { filters: Filters; update: (change: Partial<Filters>) => void; className: string }) {
  return (
    <label className={className}>
      <span className="sr-only">Sort</span>
      {/* 16px on phones, so iOS doesn't zoom in when it opens. */}
      <select value={filters.sort} onChange={(event) => update({ sort: event.currentTarget.value as SortKey })}
        className="h-11 w-full rounded-xl border border-black/20 bg-white px-3 text-base font-medium lg:h-12 lg:text-sm">
        {SORTS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  );
}

function scrollToResults() {
  document.getElementById('matches')?.scrollIntoView({ behavior: 'instant' });
}

export default function ModelsExplorer({ families }: { families: CatalogFamily[] }) {
  const { filters, update, windowKind, openWindow, closeWindow } = useFilters();
  const [sizeChoice, setSizeChoice] = useState<Record<string, string>>({});

  const entries = useMemo<Entry[]>(() => families.flatMap((family) => family.sizes.map((size) => ({ family, size }))), [families]);
  const byId = useMemo(() => new Map(entries.map((entry) => [entry.size.id, entry])), [entries]);
  const results = useMemo(() => buildResults(families, filters), [families, filters]);
  const matching = useMemo(() => new Set(results.flatMap((result) => result.matching.map((size) => size.id))), [results]);

  const largest = useMemo(() => {
    const best = new Map<CatalogShape, Entry>();
    const area = (e: Entry) => (e.size.lengthCm ?? 0) * (e.size.widthCm ?? 0);
    for (const entry of entries) {
      if (!matching.has(entry.size.id)) continue;
      const current = best.get(entry.size.shape);
      if (area(entry) > 0 && (!current || area(entry) > area(current))) best.set(entry.size.shape, entry);
    }
    return best;
  }, [entries, matching]);

  const tableEntries = useMemo(() => {
    const list = results.flatMap(({ family, matching: sizes }) => sizes.map((size) => ({ family, size })));
    if (filters.sort === 'featured') return list;
    const by = SORT_VALUES[filters.sort];
    return list.sort((a, b) => compareNullable(by.value(a.size), by.value(b.size), by.direction));
  }, [results, filters.sort]);

  // Sizes left out only because a brand doesn't publish a figure being filtered on.
  const unknownCount = useMemo(() => {
    const ids = new Set<string>();
    for (const entry of entries) if (verdict(entry, filters) === 'unknown') ids.add(entry.size.id);
    return ids.size;
  }, [entries, filters]);

  const active = activeFilters(filters);
  const quickCounts = useMemo(() => QUICK_PICKS.map((pick) => {
    if (pick.on(filters)) return undefined;
    return buildResults(families, { ...filters, ...pick.only }).length;
  }), [families, filters]);

  // With no results, which single filter to drop.
  const ways = results.length === 0
    ? active
        .map((filter) => ({ ...filter, count: buildResults(families, { ...filters, ...filter.clear }).length }))
        .filter((filter) => filter.count > 0)
        .sort((a, b) => b.count - a.count)
    : [];

  const compareEntries = filters.compare.flatMap((id) => byId.get(id) ?? []);
  const compareFull = compareEntries.length >= MAX_COMPARE;
  const toggleCompare = (id: string) => {
    if (!filters.compare.includes(id) && compareFull) return;
    const next = toggle(compareEntries.map((entry) => entry.size.id), id);
    update({ compare: next });
    if (windowKind === 'compare' && next.length < 2) closeWindow();
  };

  const openEntry = filters.open ? byId.get(filters.open) : undefined;
  const total = filters.view === 'table' ? tableEntries.length : results.length;
  const openDetails = (id: string) => openWindow('details', { open: id });
  const clearAll = () => update(NO_FILTERS);
  const panel = <FilterPanel entries={entries} filters={filters} update={update} />;

  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-28 sm:px-8 lg:px-10">
      <FitFinder filters={filters} update={update} largest={largest} matchCount={results.length} total={families.length} onShow={scrollToResults} />

      <div role="group" aria-label="Quick filters" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:mt-6 sm:flex-wrap sm:px-0">
        {QUICK_PICKS.map((pick, i) => (
          <Pill key={pick.label} pressed={pick.on(filters)} count={quickCounts[i]} onClick={() => update(pick.change(filters))}>{pick.label}</Pill>
        ))}
      </div>

      <div id="results" className="mt-2 grid scroll-mt-4 grid-cols-1 gap-8 sm:mt-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-4 max-h-[calc(100dvh-32px)] overflow-y-auto pb-6 pr-2">{panel}</div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-0 flex-[1.3] basis-40 sm:flex-1 sm:basis-52">
              <span className="sr-only">Search models</span>
              <svg aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute left-2.5 top-3.5 h-5 w-5 text-black/45 sm:left-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="9" cy="9" r="5.5" /><path d="m13.2 13.2 3.3 3.3" /></svg>
              <input type="search" value={filters.q} onChange={(event) => update({ q: event.currentTarget.value })} placeholder="Brand or model"
                className="h-12 w-full rounded-xl border border-black/20 bg-white pl-9 pr-1 text-base text-black placeholder:text-black/50 sm:pl-10 sm:pr-2" />
            </label>
            <SortSelect filters={filters} update={update} className="hidden lg:block" />
            <div role="group" aria-label="View" className="flex h-12 flex-1 basis-36 rounded-xl bg-black/[0.05] p-1 sm:flex-none sm:basis-auto">
              {VIEWS.map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={filters.view === id} onClick={() => update({ view: id })}
                  className={`flex-auto rounded-lg px-1.5 text-sm font-medium transition-colors sm:px-3 ${filters.view === id ? 'bg-white text-black shadow-sm' : 'text-black/65 hover:text-black'}`}>{label}</button>
              ))}
            </div>
          </div>

          {/* Stays at the top while scrolling, except on short landscape screens. */}
          <div className="sticky top-0 z-30 -mx-4 mt-2 flex gap-2 border-b border-black/10 bg-white px-4 py-2 sm:-mx-8 sm:px-8 lg:hidden [@media(max-height:480px)]:static">
            <button type="button" onClick={() => openWindow('filters')} className="h-11 flex-1 rounded-xl border border-black/20 px-4 text-sm font-semibold">
              Filters{active.length > 0 && ` (${active.length})`}
            </button>
            <SortSelect filters={filters} update={update} className="min-w-0 flex-1" />
          </div>

          <div id="matches" className="mt-3 flex scroll-mt-16 flex-wrap items-center gap-2 sm:mt-4 lg:scroll-mt-4">
            <p aria-live="polite" className="mr-1 text-sm text-black/70">
              <span className="font-semibold text-black">{results.length} {results.length === 1 ? 'trampoline' : 'trampolines'}</span>, {matching.size} {matching.size === 1 ? 'size' : 'sizes'}
            </p>
            {active.map((filter) => (
              <button key={filter.key} type="button" onClick={() => update(filter.clear)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#eaf3f1] px-3 text-xs font-medium text-[#12423f] hover:bg-[#d5e9e6] sm:min-h-9">
                {filter.label}<span aria-hidden="true">×</span><span className="sr-only">, remove</span>
              </button>
            ))}
            {active.length > 1 && <button type="button" onClick={clearAll} className="min-h-11 text-xs text-black/65 underline underline-offset-2 hover:text-black sm:min-h-9">Clear all</button>}
          </div>

          {(filters.sort === 'weight' || filters.weight !== null) && (
            // Draft wording. Goes through copydesk with the rest of the weight copy.
            <p className="mt-3 rounded-xl bg-[#f4f8f7] px-4 py-2.5 text-sm text-black/75">
              Weight limits come from each brand and aren&apos;t all set by the same test, so a higher figure isn&apos;t always a stronger trampoline. Each card says how its figure was set.{' '}
              <Link href="/trampoline-weight-limits/" className="font-medium text-[#1c6662] underline underline-offset-2">How weight limits work</Link>
            </p>
          )}

          {unknownCount > 0 && (
            <p className="mt-3 rounded-xl bg-[#f4f8f7] px-4 py-2.5 text-sm text-black/75">
              {filters.unknown
                ? `Includes ${unknownCount} ${unknownCount === 1 ? 'size' : 'sizes'} missing a figure you filtered on.`
                : unknownCount === 1 ? '1 more size might match, but a figure you filtered on isn’t listed for it.' : `${unknownCount} more sizes might match, but a figure you filtered on isn’t listed for them.`}{' '}
              <button type="button" onClick={() => update({ unknown: !filters.unknown })} className="min-h-11 font-medium text-[#1c6662] underline underline-offset-2">
                {filters.unknown ? 'Leave out' : 'Include'}
              </button>
            </p>
          )}

          <div className="mt-3 sm:mt-5">
            {results.length === 0 ? (
              <div className="rounded-2xl border border-black/10 px-6 py-12 text-center">
                <p className="text-lg font-semibold">No trampolines match all of these filters</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {ways.map((way) => <Pill key={way.key} pressed={false} count={way.count} onClick={() => update(way.clear)}>Remove: {way.label}</Pill>)}
                  <Pill pressed={false} onClick={clearAll}>Clear all filters</Pill>
                </div>
              </div>
            ) : filters.view === 'map' ? (
              <PriceMap all={entries} matching={matching} compare={filters.compare} onOpen={({ size }) => openDetails(size.id)} />
            ) : filters.view === 'table' ? (
              <SpecTable entries={tableEntries.slice(0, filters.show)} filters={filters} update={update} onOpen={({ size }) => openDetails(size.id)} onCompare={toggleCompare} />
            ) : (
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {results.slice(0, filters.show).map(({ family, matching: sizes, pick }, i) => {
                  const size = family.sizes.find((s) => s.id === sizeChoice[family.id]) ?? pick;
                  return (
                    <li key={family.id} className="grid">
                      <ModelCard family={family} size={size} matching={sizes} filters={filters} priority={i < 3}
                        onSize={(next) => setSizeChoice((choice) => ({ ...choice, [family.id]: next.id }))}
                        onOpen={() => openDetails(size.id)}
                        inCompare={filters.compare.includes(size.id)} compareFull={compareFull} onCompare={() => toggleCompare(size.id)} />
                    </li>
                  );
                })}
              </ul>
            )}
            {filters.view !== 'map' && total > filters.show && (
              <div className="mt-8 text-center">
                <p className="mb-3 text-sm text-black/60">Showing {filters.show} of {total}</p>
                <button type="button" onClick={() => update({ show: filters.show + PAGE_SIZE })} className="min-h-12 rounded-xl border border-black/20 px-8 text-sm font-semibold hover:border-black/50">Show more</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {compareEntries.length > 0 && (
        <div role="region" aria-label="Compare list" className="fixed inset-x-0 bottom-[var(--geo-banner-h,0px)] z-[70] border-t border-black/10 bg-white px-4 py-3 shadow-[0_-6px_24px_rgba(0,0,0,0.08)]">
          <div className="mx-auto flex max-w-[1280px] items-center gap-3">
            <ul className="flex min-w-0 flex-1 gap-1.5 sm:gap-2">
              {compareEntries.map(({ family, size }) => (
                <li key={size.id} className="min-w-0 max-w-14 flex-1 lg:max-w-none lg:flex-initial">
                  <button type="button" onClick={() => toggleCompare(size.id)} aria-label={`Remove ${family.brand} ${family.name}, ${size.label}`}
                    className="group relative flex h-12 w-full items-center gap-2 rounded-xl border border-black/10 bg-white p-1 text-left lg:pr-8">
                    <span className="relative block h-10 w-full lg:w-10 lg:shrink-0">{size.image && <Image src={size.image} alt="" fill sizes="48px" className="object-contain" />}</span>
                    <span className="hidden min-w-0 text-xs lg:block"><span className="block truncate font-semibold">{family.brand}</span><span className="block truncate text-black/60">{size.label}</span></span>
                    <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#17302e] text-xs leading-none text-white lg:right-2 lg:top-3.5 lg:bg-transparent lg:text-black/55 lg:group-hover:text-black">×</span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => update({ compare: [] })} className="hidden min-h-11 text-sm text-black/65 underline underline-offset-2 sm:block">Clear</button>
            <button type="button" disabled={compareEntries.length < 2} onClick={() => openWindow('compare')}
              className="min-h-12 shrink-0 rounded-xl bg-[#17302e] px-3 text-sm font-semibold text-white disabled:opacity-50 sm:px-4">
              {compareEntries.length < 2 ? 'Add one more' : `Compare ${compareEntries.length}`}
            </button>
          </div>
        </div>
      )}

      {windowKind === 'filters' && (
        <Dialog title="Filters" onClose={() => closeWindow()}>
          {panel}
          <div className="sticky -bottom-5 -mx-5 -mb-5 flex gap-3 border-t border-black/10 bg-white p-4 sm:-mx-7">
            <button type="button" onClick={clearAll} className="min-h-12 px-4 text-sm font-medium underline underline-offset-2">Clear all</button>
            <button type="button" onClick={() => closeWindow(scrollToResults)} className="min-h-12 flex-1 rounded-xl bg-[#247f7a] text-sm font-semibold text-white hover:bg-[#1c6662]">Show {results.length} {results.length === 1 ? 'trampoline' : 'trampolines'}</button>
          </div>
        </Dialog>
      )}
      {openEntry && (
        <ModelDetails family={openEntry.family} size={openEntry.size} filters={filters}
          onSize={(size) => { setSizeChoice((choice) => ({ ...choice, [openEntry.family.id]: size.id })); update({ open: size.id }); }}
          onClose={() => closeWindow()}
          inCompare={filters.compare.includes(openEntry.size.id)} compareFull={compareFull} onCompare={() => toggleCompare(openEntry.size.id)} />
      )}
      {windowKind === 'compare' && compareEntries.length > 1 && (
        <ComparePanel entries={compareEntries} filters={filters} onClose={() => closeWindow()}
          onRemove={toggleCompare} />
      )}
    </div>
  );
}

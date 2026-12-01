'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  LENGTH_BANDS, PRICE_BANDS, SHAPES, facetCounts, roundedFt, toggle,
  type Band, type Entry, type Filters,
} from './catalogState';
import { BarOption, ShapeIcon } from './catalogUi';

const bandIds = (bands: Band[], value: number | null) =>
  value === null ? [] : bands.filter((band) => value >= band.min && value < band.max).map((band) => band.id);

function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 border-t border-black/10 py-4 first:border-t-0 first:pt-0">
      <legend className="float-left mb-1 w-full px-2 text-sm font-semibold text-black">{title}</legend>
      <div className="clear-both">{children}</div>
      {note && <p className="mt-1 px-2 text-xs leading-5 text-black/60">{note}</p>}
    </fieldset>
  );
}

export default function FilterPanel({ entries, filters, update }: {
  entries: Entry[]; filters: Filters; update: (change: Partial<Filters>) => void;
}) {
  const [allBrands, setAllBrands] = useState(false);
  const counts = useMemo(() => ({
    price: facetCounts(entries, filters, 'price', ({ size }) => bandIds(PRICE_BANDS, size.price)),
    length: facetCounts(entries, filters, 'length', ({ size }) => bandIds(LENGTH_BANDS, roundedFt(size))),
    shape: facetCounts(entries, filters, 'shape', ({ size }) => [size.shape]),
    ground: facetCounts(entries, filters, 'ground', ({ size }) => [size.ground]),
    spring: facetCounts(entries, filters, 'spring', ({ size }) => [size.springless ? 'springless' : 'springs']),
    brand: facetCounts(entries, filters, 'brand', ({ family }) => [family.brand]),
    std: facetCounts(entries, filters, 'std', ({ size }) => (size.standard === 'meets' ? ['1'] : [])),
    warranty: facetCounts(entries, filters, 'warranty', ({ size }) => ((size.frameYears ?? 0) >= 10 ? ['1'] : [])),
  }), [entries, filters]);
  const brands = useMemo(() => [...new Set(entries.map(({ family }) => family.brand))].sort((a, b) => a.localeCompare(b)), [entries]);
  const topBrands = useMemo(() => {
    const totals = new Map<string, Set<string>>();
    for (const { family } of entries) totals.set(family.brand, (totals.get(family.brand) ?? new Set()).add(family.id));
    return new Set([...totals].sort((a, b) => b[1].size - a[1].size).slice(0, 8).map(([brand]) => brand));
  }, [entries]);

  const bars = (key: 'price' | 'length', bands: Band[]) => {
    const max = Math.max(1, ...bands.map((band) => counts[key].get(band.id) ?? 0));
    return bands.map((band) => (
      <BarOption key={band.id} label={band.label} count={counts[key].get(band.id) ?? 0} max={max}
        checked={filters[key].includes(band.id)} onChange={() => update({ [key]: toggle(filters[key], band.id) })} />
    ));
  };
  const flag = (key: 'std' | 'warranty', label: string) => (
    <BarOption label={label} count={counts[key].get('1') ?? 0} max={0} checked={filters[key]} onChange={() => update({ [key]: !filters[key] })} />
  );
  const option = (key: 'ground' | 'spring', id: string, label: string) => (
    <BarOption label={label} count={counts[key].get(id) ?? 0} max={0} checked={filters[key].includes(id)} onChange={() => update({ [key]: toggle(filters[key], id) })} />
  );

  return (
    <div>
      <Group title="Price">{bars('price', PRICE_BANDS)}</Group>
      <Group title="Brand">
        {brands.filter((brand) => allBrands || topBrands.has(brand) || filters.brand.includes(brand)).map((brand) => (
          <BarOption key={brand} label={brand} count={counts.brand.get(brand) ?? 0} max={0}
            checked={filters.brand.includes(brand)} onChange={() => update({ brand: toggle(filters.brand, brand) })} />
        ))}
        {brands.length > topBrands.size && (
          <button type="button" onClick={() => setAllBrands((open) => !open)} aria-expanded={allBrands} className="min-h-11 px-2 text-sm font-medium text-[#1c6662] underline underline-offset-2">
            {allBrands ? 'Show fewer brands' : `Show all ${brands.length} brands`}
          </button>
        )}
      </Group>
      <Group title="Longest side">{bars('length', LENGTH_BANDS)}</Group>
      <Group title="Shape">
        {SHAPES.map(({ id, label }) => (
          <BarOption key={id} label={label} icon={<ShapeIcon shape={id} className="h-5 w-5 shrink-0 text-black/60" />} count={counts.shape.get(id) ?? 0} max={0}
            checked={filters.shape.includes(id)} onChange={() => update({ shape: toggle(filters.shape, id) })} />
        ))}
      </Group>
      <Group title="Installation">
        {option('ground', 'above-ground', 'Above-ground')}
        {option('ground', 'in-ground', 'In-ground')}
      </Group>
      <Group title="Springs" note="Springless models use fibreglass rods, leaf springs, elastic straps or bands.">
        {option('spring', 'springs', 'With springs')}
        {option('spring', 'springless', 'Springless')}
      </Group>
      <Group title="Warranty and standard" note="AS 4989:2015 is the Australian trampoline standard. Sizes marked not confirmed may still meet it.">
        {flag('warranty', '10-year frame warranty or longer')}
        {flag('std', 'Meets AS 4989:2015')}
      </Group>
    </div>
  );
}

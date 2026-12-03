'use client';

import Image from 'next/image';
import { MAX_COMPARE, type Entry, type Filters, type SortKey } from './catalogState';
import { Price, ScaleDrawing, ShopLink, footprint, groundLabel, weightLimit, weightStandardNote, years, PromoNote } from './catalogUi';

const COLUMNS: Array<{ label: string; sort?: [SortKey, SortKey?] }> = [
  { label: 'Trampoline' },
  { label: 'Price', sort: ['price', 'price-desc'] },
  { label: 'Footprint', sort: ['size', 'size-desc'] },
  { label: 'Weight limit', sort: ['weight'] },
  { label: 'Frame warranty', sort: ['warranty'] },
  { label: 'Springs' },
  { label: 'Type' },
  { label: 'AS 4989:2015' },
];

const STANDARD = { meets: 'Meets', 'does-not-meet': 'Does not meet', 'not-confirmed': 'Not confirmed' } as const;

/** One row per size. */
export default function SpecTable({ entries, filters, update, onOpen, onCompare }: {
  entries: Entry[];
  filters: Filters;
  update: (change: Partial<Filters>) => void;
  onOpen: (entry: Entry) => void;
  onCompare: (id: string) => void;
}) {
  const compareFull = filters.compare.length >= MAX_COMPARE;
  // On phones and tablets it scrolls inside itself, so the headings stay in view.
  // Positioned, so sr-only text inside stays in the scroller.
  return (
    <div className="relative overflow-x-auto rounded-2xl border border-black/10 max-lg:max-h-[max(320px,calc(100dvh-170px))] max-lg:overflow-y-auto" tabIndex={0} role="region" aria-label="Spec table">
      <table className="w-full min-w-[960px] border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            {COLUMNS.map(({ label, sort }, i) => {
              const index = sort ? sort.indexOf(filters.sort) : -1;
              const descending = filters.sort.endsWith('desc') || filters.sort === 'weight' || filters.sort === 'warranty';
              return (
                <th key={label} scope="col" aria-sort={index >= 0 ? (descending ? 'descending' : 'ascending') : undefined}
                  className={`sticky top-0 border-b border-black/10 bg-[#f4f8f7] py-1 text-left text-xs font-semibold text-black/70 sm:px-2.5 sm:py-2 ${i === 0 ? 'left-0 z-20 px-2 sm:min-w-[190px]' : 'z-10 px-2.5'}`}>
                  {sort ? (
                    <button type="button" className="inline-flex min-h-11 items-center gap-1 hover:text-black sm:min-h-9"
                      onClick={() => update({ sort: sort[(index + 1) % sort.length] ?? sort[0] })}>
                      {label}<span aria-hidden="true">{index < 0 ? '↕' : descending ? '↓' : '↑'}</span>
                    </button>
                  ) : label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const { family, size } = entry;
            const checked = filters.compare.includes(size.id);
            const td = 'border-b border-black/[0.06] py-3 align-middle text-black/80';
            return (
              <tr key={size.id} className="group">
                <th scope="row" className={`${td} sticky left-0 z-[5] bg-white px-2 text-left font-normal group-hover:bg-[#f4f8f7] sm:px-3`}>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <input type="checkbox" checked={checked} disabled={compareFull && !checked} onChange={() => onCompare(size.id)}
                      aria-label={`Compare ${family.brand} ${family.name}, ${size.label}`} className="h-5 w-5 shrink-0 accent-[#247f7a]" />
                    <button type="button" onClick={() => onOpen(entry)} className="flex items-center gap-3 text-left">
                      <span className="relative hidden h-12 w-14 shrink-0 sm:block">
                        {size.image && <Image src={size.image} alt="" fill sizes="56px" loading="eager" className="object-contain" />}
                      </span>
                      <span className="w-[104px] sm:w-auto sm:max-w-[220px]">
                        <span className="block text-xs text-black/55">{family.brand}</span>
                        <span className="line-clamp-3 font-semibold leading-snug text-black group-hover:underline sm:line-clamp-none">{family.name}</span>
                        <span className="block text-xs text-black/60">{size.label}</span>
                      </span>
                    </button>
                  </div>
                </th>
                <td className={`${td} px-2.5 font-semibold text-black max-sm:min-w-[120px]`}>
                  <Price size={size} />
                  <PromoNote brand={family.brand} className="font-normal" />
                  <ShopLink size={size} location="models:table" className="mt-0.5 flex min-h-9 items-center text-xs font-medium text-[#1c6662] underline underline-offset-2">View price</ShopLink>
                </td>
                <td className={`${td} px-2.5`}>
                  <span className="flex items-center gap-2 whitespace-nowrap"><ScaleDrawing size={size} className="h-9 w-9 shrink-0" />{footprint(size) ?? 'Not listed'}</span>
                </td>
                <td className={`${td} px-2.5`}>{weightLimit(size)}{weightStandardNote(size) && <span className="mt-0.5 block text-[11px] leading-snug text-black/50">{weightStandardNote(size)}</span>}</td>
                <td className={`${td} whitespace-nowrap px-2.5`}>{years(size.frameYears)}</td>
                <td className={`${td} px-2.5`}>{size.springLabel || 'Not listed'}</td>
                <td className={`${td} px-2.5`}>{groundLabel(size)}</td>
                <td className={`${td} px-2.5`}>{STANDARD[size.standard]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

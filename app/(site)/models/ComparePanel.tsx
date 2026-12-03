'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import type { Entry, Filters } from './catalogState';
import { Price, ScaleDrawing, ShopLink, footprint, groundLabel, metres, standardLabel, typicalNote, weightLimit, weightLimitWithBasis, weightStandardNote, weightsComparable, years } from './catalogUi';
import { ModelPhoto } from './ModelCard';
import { spaceNeeded } from './ModelDetails';
import Dialog from './Dialog';

type Row = { label: string; text: (entry: Entry) => string; show?: (entry: Entry) => ReactNode; best?: (entry: Entry) => number | null; bestLabel?: string; canRank?: (entries: Entry[]) => boolean };

const cell = 'px-2 sm:px-3';
const corner = 'sticky left-0 z-10 bg-white';
const rowHead = 'sticky left-0 z-10 bg-white py-3 pl-4 pr-2 text-left text-xs font-medium text-black/60 sm:pl-7';

export default function ComparePanel({ entries, filters, onRemove, onClose }: {
  entries: Entry[]; filters: Filters; onRemove: (id: string) => void; onClose: () => void;
}) {
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const rows: Row[] = [
    { label: 'Price', text: ({ size }) => `${size.price}|${size.fromPrice}`, show: ({ size }) => <Price size={size} />, best: ({ size }) => (size.price === null || size.fromPrice ? null : -size.price), bestLabel: 'Lowest' },
    { label: 'Price context', text: ({ size }) => typicalNote(size) ?? 'Not enough similar sizes' },
    { label: 'Footprint', text: ({ size }) => footprint(size) ?? 'Not listed' },
    { label: `Space with ${filters.gap} m clear`, text: ({ size }) => spaceNeeded(size, filters.gap) ?? 'Not listed' },
    { label: 'Total height', text: ({ size }) => (size.heightCm !== null ? `${metres(size.heightCm)} m` : 'Not listed') },
    {
      label: 'Weight limit',
      text: ({ size }) => weightLimitWithBasis(size),
      show: ({ size }) => (
        <>
          {weightLimit(size)}
          {weightStandardNote(size) && <span className="mt-0.5 block text-xs font-normal text-black/50">{weightStandardNote(size)}</span>}
        </>
      ),
      best: ({ size }) => size.weightKg,
      bestLabel: 'Highest',
      // Limits set different ways are shown, not ranked.
      canRank: (all) => weightsComparable(all.map(({ size }) => size)),
    },
    { label: 'Springs', text: ({ size }) => size.springLabel || 'Not listed' },
    { label: 'Type', text: ({ size }) => groundLabel(size) },
    { label: 'AS 4989:2015', text: ({ size }) => standardLabel(size).replace(' AS 4989:2015', '') },
    { label: 'Frame warranty', text: ({ size }) => years(size.frameYears), best: ({ size }) => size.frameYears, bestLabel: 'Longest' },
    { label: 'Mat warranty', text: ({ size }) => years(size.matYears), best: ({ size }) => size.matYears, bestLabel: 'Longest' },
    { label: 'Net warranty', text: ({ size }) => years(size.netYears), best: ({ size }) => size.netYears, bestLabel: 'Longest' },
  ];
  const visible = rows.filter((row) => !differencesOnly || new Set(entries.map(row.text)).size > 1);
  // A written comparison that covers two or more of these.
  const counts = new Map<string, { label: string; families: Set<string> }>();
  for (const { family } of entries) {
    for (const link of family.links) {
      if (!counts.has(link.href)) counts.set(link.href, { label: link.label, families: new Set() });
      counts.get(link.href)!.families.add(family.id);
    }
  }
  const shared = [...counts].filter(([, value]) => value.families.size > 1);

  return (
    <Dialog wide flush title={`Compare ${entries.length} trampolines`} onClose={onClose}>
      {/* The dialog itself scrolls both ways, so names stay at the top and row labels at the left. */}
      <div style={{ '--n': entries.length } as CSSProperties} className="w-[max(100%,calc(94px+var(--n)*140px))] pb-5 sm:w-[max(100%,calc(140px+var(--n)*185px))]">
        <label className="sticky left-0 inline-flex min-h-11 items-center gap-2 px-4 py-2 text-sm sm:px-7">
          <input type="checkbox" checked={differencesOnly} onChange={(event) => setDifferencesOnly(event.currentTarget.checked)} className="h-5 w-5 accent-[#247f7a]" />
          Show differences only
        </label>
        <table aria-label="Comparison" className="w-full table-fixed border-separate border-spacing-0 text-sm">
          <colgroup>
            <col className="w-[94px] sm:w-[140px]" />
            {entries.map(({ size }) => <col key={size.id} />)}
          </colgroup>
          <thead>
            <tr>
              <td className={corner} />
              {entries.map(({ family, size }) => (
                <td key={size.id} className={`${cell} pb-1 align-bottom`}>
                  <div className="relative aspect-[4/3]"><ModelPhoto family={family} size={size} sizes="240px" /></div>
                  <button type="button" onClick={() => onRemove(size.id)} className="relative min-h-11 text-xs text-black/60 underline hover:text-black">
                    Remove<span className="sr-only"> {family.brand} {family.name}, {size.label}</span>
                  </button>
                </td>
              ))}
            </tr>
            <tr>
              <td className={`${corner} top-0 z-30 border-b border-black/10`} />
              {entries.map(({ family, size }) => (
                <th key={size.id} scope="col" className={`${cell} sticky top-0 z-20 border-b border-black/10 bg-white py-2 text-left align-top font-normal`}>
                  <p className="text-xs text-black/60">{family.brand}</p>
                  <p className="line-clamp-2 font-semibold leading-snug">{family.name}</p>
                  <p className="text-xs text-black/60">{size.label}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className={rowHead}>Same scale, 1 m squares</th>
              {entries.map(({ size }) => (
                <td key={size.id} className={`${cell} py-3`}><ScaleDrawing size={size} className="aspect-square w-full max-w-32 rounded-xl" /></td>
              ))}
            </tr>
            {visible.map((row) => {
              const scores = entries.map((entry) => row.best?.(entry) ?? null);
              const known = scores.filter((score): score is number => score !== null);
              const top = known.length > 1 ? Math.max(...known) : null;
              const mark =
                top !== null &&
                known.filter((score) => score === top).length < known.length &&
                (row.canRank?.(entries) ?? true);
              return (
                <tr key={row.label}>
                  <th scope="row" className={`${rowHead} border-t border-black/10`}>{row.label}</th>
                  {entries.map((entry, i) => (
                    <td key={entry.size.id} className={`${cell} border-t border-black/10 py-3 align-top font-medium text-black/85`}>
                      {row.show ? row.show(entry) : row.text(entry)}
                      {mark && scores[i] === top && <span className="ml-1 inline-block rounded bg-[#eaf3f1] px-1.5 py-0.5 text-xs font-semibold text-[#12423f]">{row.bestLabel}</span>}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr>
              <td className={`${corner} border-t border-black/10`} />
              {entries.map(({ size }) => (
                <td key={size.id} className={`${cell} border-t border-black/10 py-4 align-top`}>
                  <ShopLink size={size} location="models:compare"
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#247f7a] px-3 text-center text-sm font-semibold text-white hover:bg-[#1c6662]" />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        {shared.length > 0 && (
          <p className="sticky left-0 w-fit max-w-[min(100vw,1100px)] px-4 pt-3 text-sm text-black/70 sm:px-7">
            Written comparisons:{' '}
            {shared.map(([href, { label }], i) => (
              <span key={href}>{i > 0 && ', '}<Link href={href} className="text-[#1c6662] underline underline-offset-2">{label}</Link></span>
            ))}
          </p>
        )}
      </div>
    </Dialog>
  );
}

'use client';

import Link from 'next/link';
import type { CatalogFamily, CatalogSize } from '@/lib/modelCatalogTypes';
import { clearMetres, type Filters } from './catalogState';
import { Price, PromoNote, ScaleDrawing, ShopLink, footprint, groundLabel, metres, standardLabel, typicalNote, weightLimitWithBasis, years } from './catalogUi';
import { ModelPhoto } from './ModelCard';
import Dialog from './Dialog';

/** The footprint plus the clear space on every side. */
export function spaceNeeded(size: CatalogSize, gap: number): string | null {
  if (size.lengthCm === null || size.widthCm === null) return null;
  return `${metres(size.lengthCm + gap * 200)} × ${metres(size.widthCm + gap * 200)} m`;
}

export default function ModelDetails({ family, size, filters, onSize, onClose, inCompare, compareFull, onCompare }: {
  family: CatalogFamily;
  size: CatalogSize;
  filters: Filters;
  onSize: (size: CatalogSize) => void;
  onClose: () => void;
  inCompare: boolean;
  compareFull: boolean;
  onCompare: () => void;
}) {
  const typical = typicalNote(size);
  const clear = clearMetres(size, filters.yardL, filters.yardW);
  const specs: Array<[string, string]> = [
    ['Footprint', footprint(size) ?? 'Not listed'],
    [`Space with ${filters.gap} m clear`, spaceNeeded(size, filters.gap) ?? 'Not listed'],
    ['Total height', size.heightCm !== null ? `${metres(size.heightCm)} m` : 'Not listed'],
    ['Weight limit, one jumper', weightLimitWithBasis(size)],
    ...(size.combinedWeightKg !== null ? [['Combined weight limit', `${size.combinedWeightKg} kg`] as [string, string]] : []),
    ['Springs', [size.springCount ? `${size.springCount} ×` : '', size.springLabel || 'Not listed'].filter(Boolean).join(' ')],
    ['Type', groundLabel(size)],
    ['AS 4989:2015', standardLabel(size).replace(' AS 4989:2015', '')],
    ['Frame warranty', years(size.frameYears)],
    ['Mat warranty', years(size.matYears)],
    ['Net warranty', years(size.netYears)],
    ['Parts warranty', years(size.partsYears)],
  ];

  return (
    <Dialog title={`${family.brand} ${family.name}`} onClose={onClose}>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <div className="relative aspect-[4/3]"><ModelPhoto family={family} size={size} sizes="(min-width: 640px) 370px, 90vw" /></div>
          <div className="mt-4 flex items-center gap-4">
            <ScaleDrawing size={size} className="h-28 w-28 shrink-0 rounded-xl ring-1 ring-black/10" />
            <p className="text-sm text-black/70">
              Drawn to scale. Each square is 1 m.
              {clear !== null && (
                <span className={`mt-1 block font-semibold ${clear >= filters.gap - 0.005 ? 'text-[#2f6a1a]' : 'text-[#9c1f34]'}`}>
                  {clear >= filters.gap - 0.005
                    ? `Fits your yard with ${Math.floor(clear * 10) / 10} m clear.`
                    : clear >= 0
                      ? `Leaves ${Math.floor(clear * 10) / 10} m clear in your yard.`
                      : 'Larger than your yard.'}
                </span>
              )}
            </p>
          </div>
        </div>
        <div>
          {family.sizes.length > 1 && (
            <div role="group" aria-label="Size" className="mb-4 flex flex-wrap gap-2">
              {family.sizes.map((s) => (
                <button key={s.id} type="button" aria-pressed={s.id === size.id} onClick={() => onSize(s)}
                  className={`min-h-11 rounded-xl border px-3 text-sm font-medium ${s.id === size.id ? 'border-[#247f7a] bg-[#eaf3f1] text-[#12423f]' : 'border-black/15 text-black/75 hover:border-black/40'}`}>
                  {s.label}
                </button>
              ))}
            </div>
          )}
          <p className="text-2xl font-bold"><Price size={size} /></p>
          <PromoNote brand={family.brand} className="text-sm" />
          {size.fromPrice && <p className="text-xs text-black/60">Starting price for the model, not this size.</p>}
          {typical && <p className="text-sm text-black/60">{typical}, from {size.typical!.count} sizes</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <ShopLink size={size} location="models:details"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#247f7a] px-5 text-sm font-semibold text-white hover:bg-[#1c6662]" />
            <button type="button" onClick={onCompare} disabled={compareFull && !inCompare} aria-pressed={inCompare}
              className="inline-flex min-h-11 items-center rounded-xl border border-black/15 px-4 text-sm font-medium text-black/80 hover:border-black/40 disabled:opacity-40">
              {inCompare ? 'Remove from compare' : 'Add to compare'}
            </button>
          </div>
          <ul className="mt-4 space-y-1 text-sm">
            <li><Link href={family.brandHref} className="inline-flex min-h-11 items-center text-[#1c6662] underline underline-offset-2">All {family.brand} trampolines</Link></li>
          </ul>
          {family.links.length > 0 && (
            <>
              <h3 className="mt-4 text-sm font-semibold">Comparisons</h3>
              <ul className="mt-1 text-sm">
                {family.links.map((link) => <li key={link.href}><Link href={link.href} className="inline-flex min-h-11 items-center text-[#1c6662] underline underline-offset-2">{link.label}</Link></li>)}
              </ul>
            </>
          )}
        </div>
      </div>
      <dl className="mt-6 grid gap-x-8 border-t border-black/10 pt-2 text-sm sm:grid-cols-2">
        {specs.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-black/[0.07] py-2.5">
            <dt className="text-black/60">{label}</dt>
            <dd className="text-right font-medium text-black/85">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs leading-5 text-black/60">Specs come from brands and retailers. Check price, limits and warranty with the store before you buy.</p>
    </Dialog>
  );
}

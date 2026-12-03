'use client';

import Image from 'next/image';
import BrandLogoAvatar from '@/components/BrandLogoAvatar';
import NewBadge, { isNewBrand } from '@/components/NewBadge';
import type { CatalogFamily, CatalogSize } from '@/lib/modelCatalogTypes';
import { clearMetres, type Filters } from './catalogState';
import { Price, PromoNote, ScaleDrawing, ShopLink, footprint, groundLabel, typicalNote, weightLimit, weightStandardNote, years } from './catalogUi';

export function ModelPhoto({ family, size, sizes, className = '', priority = false }: {
  family: CatalogFamily; size: CatalogSize; sizes: string; className?: string; priority?: boolean;
}) {
  if (!size.image) {
    return (
      <span className="flex h-full items-center justify-center">
        <BrandLogoAvatar name={family.brand} width={160} height={80} />
      </span>
    );
  }
  return (
    <Image src={size.image} alt={`${family.brand} ${family.name}, ${size.label}`} fill sizes={sizes} preload={priority} loading={priority ? undefined : 'eager'} className={`object-contain ${className}`} />
  );
}

export default function ModelCard({ family, size, matching, filters, onSize, onOpen, inCompare, compareFull, onCompare, priority }: {
  family: CatalogFamily;
  size: CatalogSize;
  matching: CatalogSize[];
  filters: Filters;
  onSize: (size: CatalogSize) => void;
  onOpen: () => void;
  inCompare: boolean;
  compareFull: boolean;
  onCompare: () => void;
  priority: boolean;
}) {
  const clear = clearMetres(size, filters.yardL, filters.yardW);
  const matchingIds = new Set(matching.map((s) => s.id));
  const typical = typicalNote(size);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white transition-shadow hover:shadow-[0_8px_30px_rgba(23,48,46,0.10)]">
      <div className="relative aspect-[2/1] bg-white sm:aspect-[4/3]">
        <button type="button" onClick={onOpen} className="absolute inset-0" aria-label={`All specs for ${family.brand} ${family.name}`}>
          <ModelPhoto family={family} size={size} priority={priority} sizes="(min-width: 1280px) 320px, (min-width: 640px) 45vw, 92vw" className="p-3 sm:p-4" />
        </button>
        {isNewBrand(family.brand) && <NewBadge className="pointer-events-none absolute left-2 top-2 z-10 shadow-sm" />}
        <ScaleDrawing size={size} className="pointer-events-none absolute bottom-2 right-3 h-14 w-14 rounded-lg ring-1 ring-black/10 sm:hidden" />
        {clear !== null && clear >= filters.gap - 0.005 && (
          <span className={`absolute left-3 ${isNewBrand(family.brand) ? 'top-10' : 'top-3'} rounded-full bg-[#dcebcf] px-2.5 py-1 text-xs font-semibold text-[#2f4a1a]`}>
            Fits, {Math.floor(clear * 10) / 10} m clear
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 pt-3">
        <div className="flex items-start justify-between gap-3 sm:min-h-[68px]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-black/60">{family.brand}</p>
            <h3 className="mt-0.5 text-[15px] font-semibold leading-snug text-black">
              <button type="button" onClick={onOpen} className="line-clamp-2 text-left hover:underline">{family.name}</button>
            </h3>
          </div>
          <ScaleDrawing size={size} className="hidden h-16 w-16 shrink-0 rounded-lg ring-1 ring-black/10 sm:block" />
        </div>

        {family.sizes.length > 1 ? (
          <div role="group" aria-label="Size" className="mt-3 flex flex-wrap gap-1.5">
            {family.sizes.map((s) => {
              const ok = matchingIds.has(s.id);
              return (
                <button key={s.id} type="button" aria-pressed={s.id === size.id} onClick={() => onSize(s)}
                  className={`min-h-11 rounded-lg border px-2.5 text-xs font-medium transition-colors sm:min-h-9 ${
                    s.id === size.id ? 'border-[#247f7a] bg-[#eaf3f1] text-[#12423f]' : ok ? 'border-black/15 text-black/75 hover:border-black/40' : 'border-dashed border-black/15 text-black/55 hover:border-black/40'
                  }`}>
                  {s.label}
                  {!ok && <span className="sr-only"> (doesn’t match your filters)</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 flex min-h-9 items-center text-xs font-medium text-black/75">{size.label}, one size</p>
        )}

        <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-black/[0.07] pt-3 text-xs">
          <div><dt className="text-black/55">Footprint</dt><dd className="mt-0.5 font-medium text-black/85">{footprint(size) ?? 'Not listed'}</dd></div>
          <div><dt className="text-black/55">Weight limit</dt><dd className="mt-0.5 font-medium text-black/85">{weightLimit(size)}{weightStandardNote(size) && <span className="mt-0.5 block text-[11px] font-normal leading-snug text-black/50">{weightStandardNote(size)}</span>}</dd></div>
          <div><dt className="text-black/55">Frame warranty</dt><dd className="mt-0.5 font-medium text-black/85">{years(size.frameYears)}</dd></div>
        </dl>
        <p className="mt-2 text-xs text-black/60">
          {[
            groundLabel(size),
            size.springless ? 'Springless' : null,
            size.standard === 'meets' ? 'Meets AS 4989:2015' : size.standard === 'does-not-meet' ? 'Does not meet AS 4989:2015' : null,
          ].filter(Boolean).join(' · ')}
        </p>

        <div className="mt-auto pt-3 sm:pt-4">
          <p className="text-xl font-bold text-black"><Price size={size} /></p>
          <PromoNote brand={family.brand} />
          <p className="text-xs text-black/55 sm:min-h-4">{typical}</p>
          <div className="mt-2 flex items-center gap-2 sm:mt-3">
            <ShopLink size={size} location="models:card"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-[#247f7a] px-3 text-center text-sm font-semibold leading-tight text-white transition-colors hover:bg-[#1c6662]">
              View price<span className="sr-only"> of the {family.brand} {family.name}, {size.label}</span>
            </ShopLink>
            <label className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-black/15 px-3 text-sm text-black/80 ${compareFull && !inCompare ? 'opacity-40' : 'cursor-pointer hover:border-black/40'}`}>
              <input type="checkbox" checked={inCompare} disabled={compareFull && !inCompare} onChange={onCompare} className="h-5 w-5 accent-[#247f7a] sm:h-4 sm:w-4" />
              Compare
            </label>
          </div>
        </div>
      </div>
    </article>
  );
}

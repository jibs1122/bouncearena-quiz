'use client';

import { useId, useSyncExternalStore, type ReactNode } from 'react';
import { outboundRel } from '@/lib/affiliate';
import { formatAudPrice } from '@/lib/compareShared';
import { getPromoForBrand } from '@/lib/promoCtas';
import type { CatalogShape, CatalogSize } from '@/lib/modelCatalogTypes';

// Brands whose shop links on this page go to the store where their code works.
const PROMO_BRANDS = new Set(['Vuly', 'GeeTramp', 'Lifespan Kids']);

/** The brand's discount code, shown quietly under the price. */
export function PromoNote({ brand, className = '' }: { brand: string; className?: string }) {
  const promo = PROMO_BRANDS.has(brand) ? getPromoForBrand(brand) : null;
  if (!promo) return null;
  return (
    <p className={`text-xs text-black/60 ${className}`}>
      Code <span className="font-semibold tracking-wide text-[#1c6662]">{promo.codes[0]}</span> for a discount
    </p>
  );
}

/** cm to metres, one decimal: 366 → "3.7". */
export function metres(cm: number): string {
  return (cm / 100).toFixed(1);
}

export function footprint(size: CatalogSize): string | null {
  if (size.lengthCm === null) return null;
  if (size.widthCm === null) return `${metres(size.lengthCm)} m long`;
  if (size.shape === 'round') return `${metres(size.lengthCm)} m across`;
  return `${metres(size.lengthCm)} × ${metres(size.widthCm)} m`;
}

export function years(value: number | null): string {
  if (value === null) return 'Not listed';
  if (value >= 50) return 'Lifetime';
  if (value < 1) return `${Math.round(value * 12)} months`;
  return `${value} ${value === 1 ? 'year' : 'years'}`;
}

export function weightLimit(size: CatalogSize): string {
  return size.weightKg !== null ? `${size.weightKg} kg` : 'Not published';
}

/** "Meets AS 4989:2015" for a size listed as meeting the standard; nothing otherwise. */
export function weightStandardNote(size: CatalogSize): string | null {
  return size.weightKg !== null && size.weightBasisKey === 'as4989' ? size.weightBasis : null;
}

/** The weight limit, with "(Meets AS 4989:2015)" when the size meets it. */
export function weightLimitWithBasis(size: CatalogSize): string {
  if (size.weightKg === null) return 'Not published';
  const note = weightStandardNote(size);
  return note ? `${size.weightKg} kg (${note})` : `${size.weightKg} kg`;
}

/**
 * Per-jumper limits only rank against each other when they were set the same way:
 * all AS 4989:2015, or one brand on one basis. Mirrors weightsComparable in lib/weightBasis.
 */
export function weightsComparable(sizes: CatalogSize[]): boolean {
  if (sizes.length < 2) return true;
  const keys = new Set(sizes.map((size) => size.weightBasisKey));
  if (keys.size !== 1) return false;
  return keys.has('as4989') || new Set(sizes.map((size) => size.brand)).size === 1;
}

export function groundLabel(size: CatalogSize): string {
  return size.ground === 'in-ground' ? 'In-ground' : 'Above-ground';
}

export function standardLabel(size: CatalogSize): string {
  if (size.standard === 'meets') return 'Meets AS 4989:2015';
  if (size.standard === 'does-not-meet') return 'Does not meet AS 4989:2015';
  return 'Not confirmed';
}

export function priceText(size: CatalogSize): string | null {
  if (size.price === null) return null;
  return `${size.fromPrice ? 'From ' : ''}${formatAudPrice(size.price)}`;
}

export function Price({ size }: { size: CatalogSize }) {
  const text = priceText(size);
  if (text) return <>{text}</>;
  return <span className="text-[15px] font-medium text-black/60">No price listed</span>;
}

/** Only worth saying when the price is a size price, not a model starting price. */
export function typicalNote(size: CatalogSize): string | null {
  if (!size.typical || size.price === null || size.fromPrice) return null;
  return `Median for ${size.typical.label}: ${formatAudPrice(Math.round(size.typical.price))}`;
}

// ─── shop links ──────────────────────────────────────────────────────────────

const AFFILIATE_KEY = 'ba-compare-affiliate';

function subscribeStorage(listener: () => void) {
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}

function readAffiliate(): boolean {
  try {
    return localStorage.getItem(AFFILIATE_KEY) === '1';
  } catch {
    return false;
  }
}

/** The reader's tracked-link preference, as set on the comparison pages. */
export function useAffiliateLinks(): boolean {
  return useSyncExternalStore(subscribeStorage, readAffiliate, () => false);
}

/** The size's shop link, built the same way as the comparison tables. */
export function ShopLink({ size, location, className, children = 'View price' }: {
  size: CatalogSize; location: string; className: string; children?: ReactNode;
}) {
  const affiliate = useAffiliateLinks();
  const href = affiliate ? size.affiliateUrl : size.url;
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel={outboundRel(size.sponsored, href)} data-track-location={location} className={className}>
      {children}
    </a>
  );
}

// ─── drawings ────────────────────────────────────────────────────────────────

/** The trampoline seen from above, inside a group whose units are metres. */
export function FootprintShape({ shape, length, width, cx, cy, ...rest }: {
  shape: CatalogShape; length: number; width: number; cx: number; cy: number;
  fill?: string; stroke?: string; strokeWidth?: number; strokeDasharray?: string; className?: string;
}) {
  if (shape === 'round' || shape === 'oval') return <ellipse cx={cx} cy={cy} rx={length / 2} ry={width / 2} {...rest} />;
  return <rect x={cx - length / 2} y={cy - width / 2} width={length} height={width} rx={Math.min(length, width) * 0.05} {...rest} />;
}

/** Frame, pad and mat drawn to scale, in metres. */
export function Trampoline({ size, cx, cy }: { size: CatalogSize; cx: number; cy: number }) {
  const length = (size.lengthCm ?? 0) / 100;
  const width = (size.widthCm ?? 0) / 100;
  const rim = Math.min(0.33, width * 0.12);
  return (
    <>
      <FootprintShape shape={size.shape} length={length} width={width} cx={cx} cy={cy} fill="#247f7a" />
      <FootprintShape shape={size.shape} length={length - rim * 2} width={width - rim * 2} cx={cx} cy={cy} fill="#17302e" />
    </>
  );
}

/**
 * A 6 m square with a line every metre. Every card uses the same scale, so
 * sizes can be compared by eye. Larger models get a 9 m square.
 */
export function ScaleDrawing({ size, className = '' }: { size: CatalogSize; className?: string }) {
  if (size.lengthCm === null || size.widthCm === null) return null;
  const box = size.lengthCm <= 600 ? 6 : 9;
  const lines = Array.from({ length: box + 1 }, (_, i) => i);
  return (
    <svg viewBox={`-0.06 -0.06 ${box + 0.12} ${box + 0.12}`} className={className} role="img"
      aria-label={`${footprint(size)}, drawn on a ${box} by ${box} m grid`}>
      <rect width={box} height={box} fill="#f1f6f5" />
      {lines.map((at) => (
        <path key={at} d={`M${at} 0V${box}M0 ${at}H${box}`} stroke="#cfdcda" strokeWidth={0.04} />
      ))}
      <Trampoline size={size} cx={box / 2} cy={box / 2} />
    </svg>
  );
}

export function ShapeIcon({ shape, className = 'h-5 w-5' }: { shape: CatalogShape; className?: string }) {
  const dims = { round: [14, 14], square: [14, 14], rectangle: [18, 11], oval: [18, 11], other: [14, 14] }[shape];
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth={1.6}>
      <FootprintShape shape={shape} length={dims[0]} width={dims[1]} cx={10} cy={10} strokeWidth={1.6} />
    </svg>
  );
}

// ─── controls ────────────────────────────────────────────────────────────────

export function Pill({ pressed, onClick, children, count }: { pressed: boolean; onClick: () => void; children: ReactNode; count?: number }) {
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

/** A filter option with a bar showing how many trampolines it would leave. */
export function BarOption({ label, icon, count, max, checked, onChange }: {
  label: string; icon?: ReactNode; count: number; max: number; checked: boolean; onChange: () => void;
}) {
  const id = useId();
  const off = count === 0 && !checked;
  return (
    <label htmlFor={id} className={`relative flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm leading-tight lg:min-h-9 ${off ? 'opacity-40' : 'cursor-pointer hover:bg-black/[0.03]'}`}>
      <input id={id} type="checkbox" checked={checked} disabled={off} onChange={onChange} className="h-4 w-4 shrink-0 accent-[#247f7a]" />
      {icon}
      <span className="min-w-0 flex-1 text-black/85">{label}</span>
      {max > 0 && (
        <span aria-hidden="true" className="h-1.5 w-9 shrink-0 overflow-hidden rounded-full bg-black/[0.06]">
          <span className={`block h-full rounded-full ${checked ? 'bg-[#247f7a]' : 'bg-[#9ac7c3]'}`} style={{ width: `${(count / max) * 100}%` }} />
        </span>
      )}
      <span className="w-7 shrink-0 text-right tabular-nums text-black/60">{count}</span>
    </label>
  );
}

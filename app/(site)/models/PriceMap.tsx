'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { formatAudPrice } from '@/lib/compareShared';
import { SHAPES, type Entry } from './catalogState';
import { FootprintShape, ShapeIcon, footprint, priceText } from './catalogUi';

const MARK = '#0f8a82';
const REST = '#cfd8d6';
const PRICES = [200, 500, 1000, 2000, 5000, 10000];
const MIN_M = 1;
const MAX_M = 6;
const TICKS = [1, 2, 3, 4, 5, 6];
const MARK_DIMS: Record<string, [number, number]> = { round: [10, 10], square: [9, 9], rectangle: [14, 7], oval: [14, 7], other: [8, 8] };

/** Spreads sizes that share a length so marks don't stack exactly. Stable between renders. */
function jitter(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return ((Math.abs(hash) % 100) / 100 - 0.5) * 0.2;
}

export default function PriceMap({ all, matching, compare, onOpen }: {
  all: Entry[];
  /** Ids of sizes that pass the filters. */
  matching: Set<string>;
  compare: string[];
  onOpen: (entry: Entry) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  const [hover, setHover] = useState<string | null>(null);
  /** Where a finger last tapped, in chart units. Marks are too close together to open one directly. */
  const [tap, setTap] = useState<{ x: number; y: number } | null>(null);
  const touch = useRef(false);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(300, Math.round(entry.contentRect.width))));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const height = width < 600 ? 340 : 540;
  const narrow = width < 600;
  const scale = narrow ? 0.8 : 1;

  const points = useMemo(() => {
    const pad = { left: 58, right: 14, top: 14, bottom: 44 };
    const x = (m: number) => pad.left + ((m - MIN_M) / (MAX_M - MIN_M)) * (width - pad.left - pad.right);
    const low = Math.log(150);
    const high = Math.log(15000);
    const y = (price: number) => height - pad.bottom - ((Math.log(price) - low) / (high - low)) * (height - pad.top - pad.bottom);
    const list = all
      .filter(({ size }) => size.price !== null && size.lengthCm !== null)
      .map((entry) => ({ entry, x: x(entry.size.lengthCm! / 100 + jitter(entry.size.id)), y: y(entry.size.price!) }));
    // Median of the matching sizes at each foot of length, where there are at least five.
    const medians = Array.from({ length: 18 }, (_, i) => i + 4).flatMap((ft) => {
      const prices = list
        .filter((p) => matching.has(p.entry.size.id) && Math.round(p.entry.size.lengthCm! / 30.48) === ft)
        .map((p) => p.entry.size.price!)
        .sort((a, b) => a - b);
      if (prices.length < 5) return [];
      const mid = prices.length >> 1;
      const price = prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
      const m = ft * 0.3048;
      return [{ ft, price, x1: x(m - 0.13), x2: x(m + 0.13), y: y(price) }];
    });
    return { list, medians, x, y, pad };
  }, [all, matching, width, height]);
  const { pad } = points;

  // Matching marks go last so they sit on top.
  const ordered = [...points.list].sort((a, b) => Number(matching.has(a.entry.size.id)) - Number(matching.has(b.entry.size.id)));
  const hovered = points.list.find((p) => p.entry.size.id === hover) ?? null;
  const shown = points.list.filter((p) => matching.has(p.entry.size.id)).length;

  function nearest(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * width;
    const py = ((event.clientY - rect.top) / rect.height) * height;
    let best: { id: string; distance: number } | null = null;
    for (const p of points.list) {
      if (!matching.has(p.entry.size.id)) continue;
      const distance = Math.hypot(p.x - px, p.y - py);
      if (distance < 24 && (!best || distance < best.distance)) best = { id: p.entry.size.id, distance };
    }
    return best?.id ?? null;
  }

  const near = tap
    ? points.list
        .filter((p) => matching.has(p.entry.size.id))
        .map((p) => ({ ...p, distance: Math.hypot(p.x - tap.x, p.y - tap.y) }))
        .filter((p) => p.distance < 26)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, narrow ? 4 : 6)
    : [];
  const nearIds = new Set(near.map((p) => p.entry.size.id));

  useEffect(() => {
    if (tap) list.current?.scrollIntoView({ block: 'nearest' });
  }, [tap]);

  return (
    <figure className="rounded-2xl border border-black/10 p-4 sm:p-6">
      <figcaption>
        <h3 className="text-base font-semibold text-black">Price by size</h3>
        <p className="mt-1 text-sm text-black/65">
          {shown} matching sizes, prices in AUD on a log scale. {narrow ? 'Tap the chart to list the sizes at that point.' : 'Select a mark for its specs.'}
        </p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-black/70">
          {SHAPES.map(({ id, label }) => (
            <li key={id} className="inline-flex items-center gap-1.5"><ShapeIcon shape={id} className="h-4 w-4 text-[#0f8a82]" />{label}</li>
          ))}
          <li className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-5 bg-[#17302e]" />Median of matches at that length</li>
          <li className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#cfd8d6]" />Filtered out</li>
        </ul>
      </figcaption>
      <div ref={box} className="relative mt-4">
        <svg viewBox={`0 0 ${width} ${height}`} className="block w-full touch-pan-y select-none" role="img"
          aria-label="Scatter chart of price against longest side for every size. The table view has the same figures."
          onPointerDown={(event) => { touch.current = event.pointerType === 'touch'; }}
          onPointerMove={(event) => { if (event.pointerType !== 'touch') setHover(nearest(event)); }}
          onPointerLeave={() => setHover(null)}
          onClick={(event) => {
            if (touch.current || narrow) {
              const rect = event.currentTarget.getBoundingClientRect();
              setHover(null);
              setTap({ x: ((event.clientX - rect.left) / rect.width) * width, y: ((event.clientY - rect.top) / rect.height) * height });
              return;
            }
            const id = nearest(event as unknown as React.PointerEvent<SVGSVGElement>);
            const point = points.list.find((p) => p.entry.size.id === id);
            if (point) onOpen(point.entry);
          }}
          style={{ cursor: hover ? 'pointer' : 'default' }}>
          {PRICES.map((price) => (
            <g key={price}>
              <line x1={pad.left} x2={width - pad.right} y1={points.y(price)} y2={points.y(price)} stroke="#e8eeec" />
              <text x={pad.left - 8} y={points.y(price) + 4} textAnchor="end" fontSize={12} fill="#5b6664">{formatAudPrice(price)}</text>
            </g>
          ))}
          {TICKS.map((m) => (
            <text key={m} x={points.x(m)} y={height - pad.bottom + 20} textAnchor="middle" fontSize={12} fill="#5b6664">{m} m</text>
          ))}
          <text x={(pad.left + width - pad.right) / 2} y={height - 4} textAnchor="middle" fontSize={12} fill="#5b6664">Longest side</text>
          {ordered.map(({ entry, x, y }) => {
            const on = matching.has(entry.size.id);
            const [w, h] = MARK_DIMS[entry.size.shape];
            const picked = compare.includes(entry.size.id) || nearIds.has(entry.size.id);
            return (
              <FootprintShape key={entry.size.id} shape={entry.size.shape} cx={x} cy={y} length={w * scale} width={h * scale}
                fill={on ? MARK : REST} stroke={picked ? '#17302e' : '#fff'} strokeWidth={picked ? 2.5 : 1.2} />
            );
          })}
          {points.medians.map(({ ft, x1, x2, y }) => (
            <line key={ft} x1={x1} x2={x2} y1={y} y2={y} stroke="#17302e" strokeWidth={2.5} strokeLinecap="round" />
          ))}
          {hovered && (
            <FootprintShape shape={hovered.entry.size.shape} cx={hovered.x} cy={hovered.y}
              length={MARK_DIMS[hovered.entry.size.shape][0] + 6} width={MARK_DIMS[hovered.entry.size.shape][1] + 6} fill={MARK} stroke="#17302e" strokeWidth={2} />
          )}
        </svg>
        {hovered && !narrow && (
          <div className="pointer-events-none absolute z-10 w-56 rounded-xl bg-[#17302e] p-3 text-xs text-white shadow-lg"
            style={{
              left: `clamp(0px, calc(${(hovered.x / width) * 100}% - 112px), calc(100% - 224px))`,
              ...(hovered.y > height / 2
                ? { bottom: `${((height - hovered.y + 16) / height) * 100}%` }
                : { top: `${((hovered.y + 16) / height) * 100}%` }),
            }}>
            <p className="text-white/70">{hovered.entry.family.brand}</p>
            <p className="text-sm font-semibold leading-snug">{hovered.entry.family.name}</p>
            <p className="mt-1">{hovered.entry.size.label} · {footprint(hovered.entry.size)}</p>
            <p className="mt-1 text-sm font-semibold">{priceText(hovered.entry.size)}</p>
          </div>
        )}
      </div>
      <div ref={list} aria-live="polite" className="scroll-mb-24">
        {tap && near.length === 0 && <p className="mt-3 text-sm text-black/65">No matching sizes at that point.</p>}
        {near.length > 0 && (
          <ul className="mt-3 divide-y divide-black/[0.07] border-t border-black/10">
            {near.map(({ entry }) => (
              <li key={entry.size.id}>
                <button type="button" onClick={() => onOpen(entry)} className="flex min-h-14 w-full items-center gap-3 py-1 text-left">
                  <span className="relative h-11 w-12 shrink-0">{entry.size.image && <Image src={entry.size.image} alt="" fill sizes="48px" className="object-contain" />}</span>
                  <span className="min-w-0 flex-1 text-sm leading-snug">
                    <span className="line-clamp-1 font-semibold text-black">{entry.family.brand} {entry.family.name}</span>
                    <span className="block text-xs text-black/60">{entry.size.label}</span>
                  </span>
                  <span className="shrink-0 text-right text-sm font-semibold text-black">{priceText(entry.size)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </figure>
  );
}

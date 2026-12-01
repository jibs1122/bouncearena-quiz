'use client';

import { useId, useState } from 'react';
import type { CatalogShape } from '@/lib/modelCatalogTypes';
import { DEFAULT_GAP, GAPS, SHAPES, type Entry, type Filters } from './catalogState';
import { Trampoline, footprint } from './catalogUi';

/** In metres. The home page offers the same three. */
const YARDS = [
  { label: 'Small', length: 5, width: 5 },
  { label: 'Medium', length: 7, width: 6 },
  { label: 'Large', length: 10, width: 8 },
];
const SAMPLE_YARD = { length: 8, width: 6 };
const COMMON_ROUNDS = [16, 14, 12, 10, 8];
const WEIGHTS = [50, 80, 100, 120, 150];

function NumberField({ label, unit, value, max, onChange }: {
  label: string; unit: string; value: number | null; max: number; onChange: (value: number | null) => void;
}) {
  const id = useId();
  // Kept as typed, so "7." can become "7.5" without the field rewriting it.
  const [text, setText] = useState<string | null>(null);
  const shown = text !== null && (Number(text) || null) === value ? text : value === null ? '' : String(value);
  return (
    <div>
      <label htmlFor={id} className="block text-xs text-black/60">{label}</label>
      <div className="relative mt-1">
        <input id={id} type="number" inputMode="decimal" min={1} max={max} step={0.1} value={shown}
          onChange={(event) => {
            const raw = event.currentTarget.value;
            const next = event.currentTarget.valueAsNumber;
            const parsed = Number.isFinite(next) && next > 0 ? Math.min(Math.round(next * 10) / 10, max) : null;
            setText(raw);
            onChange(parsed);
          }}
          className="h-12 w-full rounded-xl border border-black/20 bg-white pl-3 pr-9 text-lg font-semibold text-black" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-black/50">{unit}</span>
      </div>
    </div>
  );
}

function YardDrawing({ filters, largest }: { filters: Filters; largest: Map<CatalogShape, Entry> }) {
  const [chosen, setChosen] = useState<CatalogShape | null>(null);
  const hasYard = filters.yardL !== null && filters.yardW !== null;
  const long = Math.max(filters.yardL ?? SAMPLE_YARD.length, filters.yardW ?? SAMPLE_YARD.width);
  const short = Math.min(filters.yardL ?? SAMPLE_YARD.length, filters.yardW ?? SAMPLE_YARD.width);
  const shape = chosen && largest.has(chosen) ? chosen : SHAPES.find(({ id }) => largest.has(id))?.id ?? null;
  const entry = hasYard && shape ? largest.get(shape)! : null;
  const unit = long / 100;
  const title = !hasYard
    ? `Round trampolines of 8, 10, 12, 14 and 16 ft, drawn to scale in a ${long} by ${short} m yard`
    : entry
      ? `${long} by ${short} m yard with a ${footprint(entry.size)} trampoline`
      : `${long} by ${short} m yard. No trampoline matches.`;

  return (
    <div className="flex h-full flex-col justify-center">
      <svg viewBox={`${-unit * 2} ${-unit * 2} ${long + unit * 4} ${short + unit * 9}`} role="img" aria-label={title} className="mx-auto max-h-[190px] w-full sm:max-h-[250px]">
        <rect width={long} height={short} rx={unit} fill={hasYard ? '#dcebcf' : '#e9efe4'} stroke="#7e9a66" strokeWidth={unit * 0.6} />
        {hasYard && long > filters.gap * 2 && short > filters.gap * 2 && (
          <rect x={filters.gap} y={filters.gap} width={long - filters.gap * 2} height={short - filters.gap * 2}
            fill="#eef6e7" stroke="#5f7a48" strokeWidth={unit * 0.35} strokeDasharray={`${unit * 1.5} ${unit * 1.2}`} />
        )}
        {entry && <Trampoline size={entry.size} cx={long / 2} cy={short / 2} />}
        {!hasYard && COMMON_ROUNDS.map((ft) => (
          <circle key={ft} cx={long / 2} cy={short / 2} r={(ft * 0.3048) / 2} fill="#247f7a" fillOpacity={0.12} stroke="#247f7a" strokeWidth={unit * 0.4} />
        ))}
        {!hasYard && COMMON_ROUNDS.map((ft) => (
          <text key={ft} x={long / 2} y={short / 2 + (ft * 0.3048) / 2 - unit * 1} textAnchor="middle" fontSize={unit * 2.9} fontWeight={600} fill="#12423f">{ft} ft</text>
        ))}
        {hasYard && <text x={long / 2} y={entry ? short / 2 + unit * 1.6 : short / 2 + unit} textAnchor="middle" fontSize={unit * 4.4} fontWeight={600} fill={entry ? '#fff' : '#4c5f3c'}>
          {entry ? footprint(entry.size) : 'No match'}
        </text>}
        <text x={long / 2} y={short + unit * 5.6} textAnchor="middle" fontSize={unit * 3.8} fill="#4c5f3c">
          {hasYard ? `${long} m × ${short} m` : `Round sizes to scale in a ${long} × ${short} m yard`}
        </text>
      </svg>
      {hasYard && largest.size > 0 && (
        <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0" role="group" aria-label="Largest that fits, by shape">
          {SHAPES.filter(({ id }) => largest.has(id)).map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={id === shape} onClick={() => setChosen(id)}
              className={`min-h-11 shrink-0 rounded-full px-3.5 text-sm transition-colors ${id === shape ? 'bg-[#17302e] text-white' : 'bg-white text-black/75 hover:text-black'}`}>
              {label}: up to {footprint(largest.get(id)!.size)?.replace(' across', '')}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function FitFinder({ filters, update, largest, matchCount, total, onShow }: {
  filters: Filters;
  update: (change: Partial<Filters>) => void;
  largest: Map<CatalogShape, Entry>;
  matchCount: number;
  total: number;
  onShow: () => void;
}) {
  // Phones start with this closed, so the first trampoline is on the first screen.
  const [open, setOpen] = useState(false);
  const summary = [
    filters.yardL && filters.yardW ? `${filters.yardL} × ${filters.yardW} m yard` : null,
    filters.weight ? `${filters.weight} kg jumper` : null,
  ].filter(Boolean).join(', ');
  const active = (filters.yardL && filters.yardW) || filters.weight;
  return (
    <section aria-labelledby="fit-heading" className="grid grid-cols-1 overflow-hidden rounded-3xl bg-[#eaf3f1] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="p-4 sm:p-6">
        <h2 id="fit-heading" className="text-xl font-bold text-black">
          <span className="hidden sm:inline">What fits your yard?</span>
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left sm:hidden">
            <span>
              <span className="block text-lg leading-tight">What fits your yard?</span>
              <span className="mt-0.5 block text-sm font-normal leading-snug text-black/70">{summary || 'Enter yard size and heaviest jumper'}</span>
            </span>
            <svg aria-hidden="true" viewBox="0 0 20 20" className={`h-5 w-5 shrink-0 text-black/70 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 5 5 5-5" /></svg>
          </button>
        </h2>
        <div className={open ? '' : 'hidden sm:block'}>
          <fieldset className="mt-3">
            <legend className="text-sm font-semibold text-black">Open space in your yard</legend>
            <div className="mt-1 flex flex-wrap items-end gap-x-4 gap-y-2">
              <div className="grid w-full max-w-[240px] grid-cols-2 gap-3">
                <NumberField label="Length" unit="m" max={60} value={filters.yardL} onChange={(yardL) => update({ yardL })} />
                <NumberField label="Width" unit="m" max={60} value={filters.yardW} onChange={(yardW) => update({ yardW })} />
              </div>
              <div className="flex flex-wrap gap-2">
                {YARDS.map(({ label, length, width }) => {
                  const on = filters.yardL === length && filters.yardW === width;
                  return (
                    <button key={label} type="button" aria-pressed={on} aria-label={`${label} yard, ${length} by ${width} metres`} onClick={() => update(on ? { yardL: null, yardW: null } : { yardL: length, yardW: width })}
                      className={`min-h-11 rounded-full px-3.5 text-sm transition-colors ${on ? 'bg-[#17302e] text-white' : 'bg-white text-black/75 hover:text-black'}`}>
                      {length} × {width} m
                    </button>
                  );
                })}
              </div>
            </div>
            {filters.yardL && filters.yardW && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-black/70">
                <label htmlFor="yard-gap">Clear space on each side</label>
                <select id="yard-gap" value={filters.gap} onChange={(event) => update({ gap: Number(event.currentTarget.value) })}
                  className="h-11 rounded-lg border border-black/20 bg-white px-2 text-base font-semibold text-black">
                  {GAPS.map((gap) => <option key={gap} value={gap}>{gap} m</option>)}
                </select>
                <span className="text-xs">Most brands advise 1 to 2 m. Check the manual for yours.</span>
              </div>
            )}
          </fieldset>

          <fieldset className="mt-4">
            <legend className="text-sm font-semibold text-black">Heaviest jumper, in kilograms</legend>
            <div className="mt-2 flex flex-wrap gap-1.5 sm:gap-2">
              {WEIGHTS.map((weight) => {
                const on = filters.weight === weight;
                return (
                  <button key={weight} type="button" aria-pressed={on} onClick={() => update({ weight: on ? null : weight })}
                    className={`min-h-11 min-w-11 rounded-full px-3.5 text-sm transition-colors ${on ? 'bg-[#17302e] text-white' : 'bg-white text-black/75 hover:text-black'}`}>
                    {weight}<span className="hidden sm:inline"> kg</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <p aria-live="polite" className="mt-3 text-sm leading-[44px] text-black/80">
            {active ? (
              <>
                <a href="#results" className="hidden font-semibold text-[#1c6662] underline underline-offset-2 sm:inline">
                  {matchCount} of {total} trampolines match
                </a>
                <span className="font-semibold sm:hidden">{matchCount} of {total} trampolines match</span>
                <button type="button" onClick={() => update({ yardL: null, yardW: null, weight: null, gap: DEFAULT_GAP })} className="ml-4 min-h-11 text-black/65 underline underline-offset-2 hover:text-black">
                  Clear
                </button>
              </>
            ) : (
              <span className="hidden sm:inline">Each size is checked against its listed footprint and weight limit.</span>
            )}
          </p>
        </div>
      </div>
      <div className={`border-t border-white/70 bg-[#dfece9] p-4 sm:p-5 lg:block lg:border-l lg:border-t-0 ${!(filters.yardL && filters.yardW) ? 'hidden' : open ? '' : 'hidden sm:block'}`}>
        <YardDrawing filters={filters} largest={largest} />
      </div>
      {open && active && (
        <div className="bg-[#dfece9] px-4 pb-4 sm:hidden">
          <button type="button" onClick={() => { setOpen(false); setTimeout(onShow, 60); }} className="min-h-12 w-full rounded-xl bg-[#247f7a] text-sm font-semibold text-white hover:bg-[#1c6662]">
            Show {matchCount} {matchCount === 1 ? 'trampoline' : 'trampolines'}
          </button>
        </div>
      )}
    </section>
  );
}

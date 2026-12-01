'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const YARDS = [
  { length: 5, width: 5 },
  { length: 7, width: 6 },
  { length: 10, width: 8 },
];

const WEIGHTS = [50, 80, 100, 120, 150];

/** A short form that opens the models page with the yard and jumper filters set. */
export default function HomeFitFinder() {
  const router = useRouter();
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [weight, setWeight] = useState('');

  const href = () => {
    const params = new URLSearchParams();
    if (Number(length) > 0 && Number(width) > 0) {
      params.set('yardL', String(Number(length)));
      params.set('yardW', String(Number(width)));
    }
    if (weight) params.set('weight', weight);
    const query = params.toString();
    return `/models/${query ? `?${query}` : ''}`;
  };

  const field = 'h-12 w-full rounded-xl border border-black/20 bg-white px-3 text-lg font-semibold text-black';

  return (
    <form
      onSubmit={(event) => { event.preventDefault(); router.push(href()); }}
      aria-labelledby="home-fit-heading"
      className="rounded-3xl bg-[#eaf3f1] p-4 sm:p-6"
    >
      <h2 id="home-fit-heading" className="text-xl font-bold text-black">What fits your yard?</h2>

      <fieldset className="mt-3">
        <legend className="text-sm font-semibold text-black">Open space in your yard</legend>
        <div className="mt-1 grid grid-cols-2 gap-3">
          <label className="block text-xs text-black/60">
            Length
            <span className="relative mt-1 block">
              <input type="number" inputMode="decimal" min={1} max={60} step="0.1" value={length} onChange={(event) => setLength(event.currentTarget.value)} className={`${field} pr-9`} />
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-black/50">m</span>
            </span>
          </label>
          <label className="block text-xs text-black/60">
            Width
            <span className="relative mt-1 block">
              <input type="number" inputMode="decimal" min={1} max={60} step="0.1" value={width} onChange={(event) => setWidth(event.currentTarget.value)} className={`${field} pr-9`} />
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-black/50">m</span>
            </span>
          </label>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {YARDS.map((yard) => {
            const on = length === String(yard.length) && width === String(yard.width);
            return (
              <button key={`${yard.length}x${yard.width}`} type="button" aria-pressed={on} aria-label={`${yard.length} by ${yard.width} metres`}
                onClick={() => { setLength(on ? '' : String(yard.length)); setWidth(on ? '' : String(yard.width)); }}
                className={`min-h-11 rounded-full px-3.5 text-sm transition-colors ${on ? 'bg-[#17302e] text-white' : 'bg-white text-black/75 hover:text-black'}`}>
                {yard.length} × {yard.width} m
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-black">Heaviest jumper</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {WEIGHTS.map((value) => {
            const on = weight === String(value);
            return (
              <button key={value} type="button" aria-pressed={on} onClick={() => setWeight(on ? '' : String(value))}
                className={`min-h-11 rounded-full px-3.5 text-sm transition-colors ${on ? 'bg-[#17302e] text-white' : 'bg-white text-black/75 hover:text-black'}`}>
                {value} kg
              </button>
            );
          })}
        </div>
      </fieldset>

      <button type="submit" className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#247f7a] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1c6662]">
        Show trampolines that fit
      </button>
    </form>
  );
}

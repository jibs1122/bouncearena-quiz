'use client';

import type { KeyboardEvent } from 'react';
import { useCopyCode } from '@/components/PromoBell';
import { getAllPromos } from '@/lib/promoCtas';

/** Brand a code belongs to, so the copy is tracked against the right merchant. */
function brandForCode(code: string): string {
  return getAllPromos().find((promo) => promo.codes.includes(code))?.brand ?? '';
}

/**
 * Inline promo code for articles: `<PromoCode code="BOUNCE15" />` in MDX.
 * Clicking it copies the code and briefly shows "Copied". It stays ordinary text
 * (not a <button>, which browsers won't let you drag-select), so the code can also
 * be selected and copied by hand; a click selects the whole code.
 */
export default function PromoCode({ code }: { code: string }) {
  const { copiedCode, copyCode } = useCopyCode(brandForCode(code), 'article_code');
  const copied = copiedCode === code;

  function onKeyDown(event: KeyboardEvent<HTMLSpanElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      copyCode(code);
    }
  }

  return (
    <span
      role="button"
      tabIndex={0}
      onClick={() => copyCode(code)}
      onKeyDown={onKeyDown}
      title="Click to copy"
      aria-label={copied ? `${code} copied` : `Copy promo code ${code}`}
      className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 align-baseline font-mono text-[0.9em] font-bold tracking-[0.06em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247f7a] focus-visible:ring-offset-2 ${
        copied
          ? 'border-[#247f7a] bg-[#247f7a] text-white'
          : 'border-dashed border-[#247f7a]/60 bg-[#247f7a]/[0.06] text-[#1c6662] hover:bg-[#247f7a]/[0.12]'
      }`}
    >
      <span className="select-all">{code}</span>
      <span aria-hidden="true" className="select-none font-sans text-[0.75em] font-semibold tracking-normal opacity-80">
        {copied ? 'Copied' : 'Copy'}
      </span>
    </span>
  );
}

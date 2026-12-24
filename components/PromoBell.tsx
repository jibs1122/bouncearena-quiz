'use client';

import { useState } from 'react';
import BrandLogoAvatar from '@/components/BrandLogoAvatar';
import { outboundRel } from '@/lib/affiliate';
import { getAdId, getTrafficSource } from '@/lib/attribution';
import { trackPromoCodeCopy } from '@/lib/gtag';
import { trackMetaAffiliateLead, trackMetaPromoCodeCopy } from '@/lib/meta-pixel';
import { trackRedditAffiliateLead } from '@/lib/reddit-pixel';
import { getAllPromos, getPromoForBrand } from '@/lib/promoCtas';

const PROMOS = getAllPromos();

/** Copies a code to the clipboard and remembers which one was copied for ~2s. */
export function useCopyCode(brand: string | null, location: string) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  async function copyCode(code: string, codeBrand = brand ?? '') {
    // Tracked before the copy so a tap still counts where the clipboard is blocked.
    trackPromoCodeCopy({ code, brand: codeBrand, location, trafficSource: getTrafficSource(), adId: getAdId() });
    trackMetaPromoCodeCopy({ code, brand: codeBrand, location });
    // Retailer codes count against the store, matching the click's merchant.
    const merchant = getPromoForBrand(codeBrand)?.retailer ?? codeBrand;
    trackMetaAffiliateLead({ merchant, location, action: 'code_copy' });
    trackRedditAffiliateLead({ merchant });
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => {
        setCopiedCode((current) => (current === code ? null : current));
      }, 1800);
    } catch {}
  }

  return { copiedCode, copyCode };
}

export function CopyCodeButton({
  code,
  active,
  onCopy,
}: {
  code: string;
  active: boolean;
  onCopy: (code: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onCopy(code)}
      aria-label={active ? `${code} copied` : `Copy promo code ${code}`}
      className={`min-h-9 w-full rounded-lg border px-3 py-2 font-mono text-xs font-bold tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247f7a] focus-visible:ring-offset-2 ${
        active
          ? 'border-[#247f7a] bg-[#247f7a] text-white'
          : 'border-black/10 bg-black/[0.03] text-black/75 hover:border-[#247f7a]/45 hover:bg-[#247f7a]/[0.06] hover:text-[#278984]'
      }`}
    >
      <span className="block text-center">{active ? 'Copied' : code}</span>
    </button>
  );
}

export function ShopLink({
  brand,
  href,
  location,
  inline = false,
}: {
  brand: string;
  href: string;
  location: string;
  /** Plain text link for the phone card, where a button per row costs too much height. */
  inline?: boolean;
}) {
  const shared = {
    href,
    target: '_blank',
    rel: outboundRel(true, href),
    // Tracked by components/OutboundTracker.
    'data-track-location': location,
    'data-track-label': `Shop ${brand}`,
    'aria-label': `Shop ${brand} with the listed promo code`,
  };

  if (inline) {
    return (
      <a
        {...shared}
        className="shrink-0 rounded py-1 text-xs font-bold text-[#247f7a] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247f7a]"
      >
        Shop →
      </a>
    );
  }

  return (
    <a
      {...shared}
      className="inline-flex min-h-9 w-full items-center justify-center rounded-lg bg-[#247f7a] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1c6662] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247f7a] focus-visible:ring-offset-2"
    >
      Shop {brand}
    </a>
  );
}

export default function PromoBell() {
  const [mobileClosed, setMobileClosed] = useState(false);
  const [desktopClosed, setDesktopClosed] = useState(false);
  const { copiedCode, copyCode } = useCopyCode(null, 'promo_pill_desktop');

  return (
    <>
      {!desktopClosed && (
        <aside
          aria-label="Promo codes"
          className="fixed right-0 top-1/2 z-30 hidden -translate-y-1/2 lg:block"
        >
          <div className="relative">
            <div className="rounded-l-2xl border border-r-0 border-black/10 bg-white/96 px-3.5 py-3.5 shadow-[0_16px_40px_-22px_rgba(0,0,0,0.45)] backdrop-blur transition-transform hover:-translate-x-1">
              <div className="w-[208px]">
                {/* Only the title shares a line with the close button. */}
                <p className="pr-7 text-base font-bold leading-5 text-black">Current promo codes</p>
                <p className="mt-1 text-xs leading-4 text-black/55">Tap a code to copy.</p>
                <div className="mt-3 space-y-2.5">
                  {PROMOS.map((promo) => (
                    <div
                      key={promo.brand}
                      className="rounded-xl border border-black/[0.08] bg-[#fbfdfd] p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <span aria-hidden="true">
                          <BrandLogoAvatar
                            name={promo.brand}
                            width={42}
                            height={34}
                            className="rounded-lg"
                            imageClassName="p-1.5"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold leading-4 text-black">{promo.brand}</p>
                          {promo.retailer && (
                            <p className="mt-0.5 text-[11px] leading-4 text-black/55">
                              ({promo.retailer})
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="mt-2.5 space-y-1.5">
                        {promo.codes.map((code) => (
                          <CopyCodeButton
                            key={code}
                            code={code}
                            active={copiedCode === code}
                            onCopy={(value) => copyCode(value, promo.brand)}
                          />
                        ))}
                      </div>
                      <div className="mt-2">
                        <ShopLink
                          brand={promo.brand}
                          href={promo.href}
                          location="promo_pill_desktop"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] leading-4 text-black/55">
                  Affiliate links. We may earn a commission.
                </p>
                <span className="sr-only" aria-live="polite">
                  {copiedCode ? `${copiedCode} copied` : ''}
                </span>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close promo codes"
              onClick={() => setDesktopClosed(true)}
              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-black/50 transition-colors hover:bg-black/5 hover:text-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247f7a]"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12" />
                <path d="M18 6L6 18" />
              </svg>
            </button>
          </div>
        </aside>
      )}

      {/* Physical left/right rather than inset-x-0: Tailwind v4 emits the logical inset-inline for
          that, and an engine that drops it leaves this fixed box shrink-wrapped at its static
          position inside the header, hanging off the right edge of the screen. */}
      {!mobileClosed && (
        <aside aria-label="Promo codes" data-promo-mobile className="fixed bottom-3 left-0 right-0 z-30 px-3 lg:hidden">
          {/* Clipped so a long code list can never widen the fixed card past the viewport. */}
          <div className="max-w-full overflow-hidden rounded-2xl border border-black/10 bg-white/96 px-3.5 pb-1.5 pt-1 shadow-[0_14px_34px_-22px_rgba(0,0,0,0.45)] backdrop-blur">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-bold leading-4 text-[#278984]">Current promo codes</span>
              <button
                type="button"
                aria-label="Close promo codes"
                onClick={() => setMobileClosed(true)}
                className="-mr-1.5 flex h-6 w-6 items-center justify-center rounded-full text-black/50 transition-colors hover:bg-black/5 hover:text-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247f7a]"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12" />
                  <path d="M18 6L6 18" />
                </svg>
              </button>
            </div>
            <div>
              {PROMOS.map((promo) => (
                <div key={promo.brand} className="flex min-h-6 min-w-0 items-center justify-between gap-3">
                  <p className="min-w-0 break-words text-xs leading-4 text-black/70">
                    <span className="font-bold text-black">{promo.brand}</span>
                    <span className="font-mono">: {promo.codes.join(' · ')}</span>
                  </p>
                  <ShopLink
                    brand={promo.brand}
                    href={promo.href}
                    location="promo_pill_mobile"
                    inline
                  />
                </div>
              ))}
            </div>
            <p className="mt-0.5 text-[10px] leading-3 text-black/50">
              Affiliate links. We may earn a commission.
            </p>
          </div>
        </aside>
      )}
    </>
  );
}

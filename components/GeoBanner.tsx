'use client';

import { useEffect, useRef, useState } from 'react';
import { setGeoBannerDismissed } from '@/lib/geolocation';

interface GeoBannerProps {
  country: string;
}

export default function GeoBanner({ country }: GeoBannerProps) {
  const [visible, setVisible] = useState(true);
  const barRef = useRef<HTMLDivElement>(null);

  // The bar is fixed to the bottom so it never pushes page content down (no layout shift).
  // Its height goes into --geo-banner-h so the body padding and the /models compare tray
  // sit above it. data-geo-banner on <html> hides the mobile promo card it replaces.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const root = document.documentElement;
    root.dataset.geoBanner = '';
    const syncHeight = () => root.style.setProperty('--geo-banner-h', `${bar.offsetHeight}px`);
    syncHeight();
    const observer = new ResizeObserver(syncHeight);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--geo-banner-h');
      delete root.dataset.geoBanner;
    };
  }, [visible]);

  function dismiss() {
    setGeoBannerDismissed(90);
    setVisible(false);
  }

  if (!visible) return null;

  const regionLabel = country === 'CA' ? 'Canada' : 'the US';

  return (
    <div
      ref={barRef}
      role="region"
      aria-label="Region suggestion"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#247f7a] pb-[env(safe-area-inset-bottom)] text-white shadow-[0_-6px_24px_rgba(0,0,0,0.12)]"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-2.5 sm:px-8">
        <p className="text-sm leading-snug">
          Looks like you&rsquo;re browsing from {regionLabel}.{' '}
          <a
            href="https://www.bouncearenareviews.com/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={dismiss}
            className="font-semibold underline underline-offset-2 hover:no-underline"
          >
            BounceArenaReviews.com
          </a>{' '}
          has trampoline reviews for your region.
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href="https://www.bouncearenareviews.com/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={dismiss}
            className="hidden rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#247f7a] transition-colors hover:bg-white/90 sm:block"
          >
            Visit our US &amp; Canada site
          </a>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss banner"
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/20 hover:text-white"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M2 2l10 10M12 2L2 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

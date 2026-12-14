'use client';

import { useEffect, useSyncExternalStore } from 'react';
import GeoBanner from './GeoBanner';
import { GEO_BANNER_DISMISSED_COOKIE, GEO_COOKIE, readCookie, setGeoBannerDismissed } from '@/lib/geolocation';

const BOT_RE = /bot|crawl|slurp|spider|mediapartners/i;
const GEO_REGIONS = new Set(['US', 'CA']);
const CAMPAIGN_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign'];

function hasCampaignParams(): boolean {
  const params = new URLSearchParams(window.location.search);
  return CAMPAIGN_PARAMS.some((key) => params.has(key));
}

// Cookies and the URL are only readable in the browser, so the server snapshot
// is always null. React renders null during hydration, then swaps in the client
// value without a hydration mismatch.
function getBannerCountry(): string | null {
  if (BOT_RE.test(navigator.userAgent)) return null;
  if (readCookie(GEO_BANNER_DISMISSED_COOKIE)) return null;
  // Campaign traffic was sent here on purpose, so don't point it elsewhere.
  if (hasCampaignParams()) return null;
  const country = readCookie(GEO_COOKIE);
  return country && GEO_REGIONS.has(country) ? country : null;
}

const getServerSnapshot = () => null;
const subscribe = () => () => {};

export default function GeoBannerSlot() {
  const country = useSyncExternalStore(subscribe, getBannerCountry, getServerSnapshot);

  useEffect(() => {
    // Keep the banner hidden for the rest of a campaign visit, after the UTM
    // params drop off the URL on internal navigation.
    if (hasCampaignParams()) setGeoBannerDismissed(1);
  }, []);

  if (!country) return null;
  return <GeoBanner country={country} />;
}

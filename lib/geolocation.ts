export type Country = 'AU' | 'US' | 'OTHER';

export const COUNTRY_STORAGE_KEY = 'ba_quiz_country';
// Set by proxy.ts from Vercel's x-vercel-ip-country header.
export const GEO_COOKIE = 'ba_country';
export const GEO_BANNER_DISMISSED_COOKIE = 'ba_geo_banner_dismissed';

export function resolveQuizCountry(country: Country): 'AU' | 'US' {
  return country === 'US' ? 'US' : 'AU';
}

export function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setGeoBannerDismissed(days: number): void {
  const maxAge = Math.round(days * 86_400);
  document.cookie = `${GEO_BANNER_DISMISSED_COOKIE}=1; path=/; max-age=${maxAge}; samesite=lax`;
}

function codeToCountry(code: string): Country {
  return code === 'AU' ? 'AU' : code === 'US' ? 'US' : 'OTHER';
}

export function detectCountry(): Country {
  if (typeof window === 'undefined') return 'AU';

  // Manual override (user explicitly chose) takes priority
  const stored = localStorage.getItem(COUNTRY_STORAGE_KEY);
  if (stored === 'AU' || stored === 'US' || stored === 'OTHER') return stored;

  // Country set by edge middleware from Vercel's x-vercel-ip-country header
  const code = readCookie(GEO_COOKIE);
  return code ? codeToCountry(code) : 'AU';
}

export function saveCountry(country: Country): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(COUNTRY_STORAGE_KEY, country);
  }
}

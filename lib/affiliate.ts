import type { Trampoline } from '@/data/trampolines';
import {
  goesToWebAndWarehouse,
  isRawLifespanAffiliateHref,
  isRawWebAndWarehouseAffiliateHref,
  links,
  type LinkSlug,
} from '@/lib/links';

/**
 * A goSlug can be used for tracked redirects, but only some of those slugs are
 * paid links. Limit `rel="sponsored"` to actual affiliate deals.
 */
export function isAffiliateRow(row: Trampoline): boolean {
  if (row.goSlug) return Boolean(links[row.goSlug as LinkSlug]?.affiliate);
  if (!row.sourceUrl) return false;
  return (
    isRawLifespanAffiliateHref(row.sourceUrl) || isRawWebAndWarehouseAffiliateHref(row.sourceUrl)
  );
}

export function hasAffiliateLink(rows: Trampoline[]): boolean {
  return rows.some(isAffiliateRow);
}

/**
 * Web and Warehouse asked to see bouncearena.com.au as the source in its
 * analytics, so links there leave out noreferrer.
 */
export function outboundRel(isAffiliate: boolean, href?: string | null): string {
  if (href && goesToWebAndWarehouse(href)) return 'nofollow noopener sponsored';
  return isAffiliate
    ? 'nofollow noopener noreferrer sponsored'
    : 'noopener noreferrer';
}

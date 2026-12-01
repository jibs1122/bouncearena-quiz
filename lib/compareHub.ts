import { brandSlug, modelImage } from '@/lib/brands';
import {
  comparePageBrands,
  comparePageHref,
  getComparePages,
  type ComparePage,
  type CompareSide,
} from '@/lib/comparePages';

export type HubBrandRef = {
  name: string;
  slug: string;
};

export type HubBrand = HubBrandRef & {
  brandComparisonCount: number;
  modelComparisonCount: number;
  totalCount: number;
};

export type HubBrandComparison = {
  slug: string;
  href: string;
  title: string;
  labelA: string;
  labelB: string;
  intro: string;
  brands: [HubBrandRef, HubBrandRef];
  isDraft: boolean;
};

export type HubModelSide = {
  label: string;
  image: string | null;
  brand: string | null;
};

export type HubModelComparison = {
  slug: string;
  href: string;
  title: string;
  description: string;
  labels: string[];
  brands: HubBrandRef[];
  sides: HubModelSide[];
  isDraft: boolean;
};

/**
 * Brand comparisons listed first on the hub and under "Popular comparisons".
 * The rest follow in date order.
 */
const FEATURED_BRAND_COMPARISONS = [
  'vuly-vs-springfree',
  'jumpflex-vs-vuly',
  'vuly-vs-geetramp',
  'springfree-vs-jumpflex',
  'vuly-vs-kahuna',
  'springfree-vs-acon',
  'oz-trampolines-vs-vuly',
];

function makeBrandRef(name: string): HubBrandRef {
  return { name, slug: brandSlug(name) };
}

function addBrandStat(
  stats: Map<string, HubBrand>,
  brand: HubBrandRef,
  key: 'brandComparisonCount' | 'modelComparisonCount',
) {
  const current = stats.get(brand.slug) ?? {
    name: brand.name,
    slug: brand.slug,
    brandComparisonCount: 0,
    modelComparisonCount: 0,
    totalCount: 0,
  };

  current[key] += 1;
  current.totalCount = current.brandComparisonCount + current.modelComparisonCount;
  stats.set(brand.slug, current);
}

function sideFor(side: CompareSide): HubModelSide {
  const image =
    side.models?.map((key) => modelImage(side.brand, key.model)).find(Boolean) ?? null;
  return { label: side.label, image, brand: side.brand };
}

function featuredRank(slug: string): number {
  const index = FEATURED_BRAND_COMPARISONS.indexOf(slug);
  return index === -1 ? FEATURED_BRAND_COMPARISONS.length : index;
}

/** Every published brand and model comparison, with per-brand counts. */
export function buildCompareHub() {
  const pages: ComparePage[] = getComparePages();
  const stats = new Map<string, HubBrand>();

  const brandComparisons: HubBrandComparison[] = pages
    .filter((page) => page.type === 'brand')
    .map((page) => {
      const brandA = makeBrandRef(page.sides[0].brand);
      const brandB = makeBrandRef(page.sides[1].brand);
      addBrandStat(stats, brandA, 'brandComparisonCount');
      addBrandStat(stats, brandB, 'brandComparisonCount');

      return {
        slug: page.slug,
        href: comparePageHref(page.slug),
        title: page.title,
        labelA: page.sides[0].label,
        labelB: page.sides[1].label,
        intro: page.description || page.metaDescription || '',
        brands: [brandA, brandB] as [HubBrandRef, HubBrandRef],
        isDraft: page.publishStatus === 'draft',
      };
    })
    // Stable sort keeps date order within the non-featured group.
    .sort((a, b) => featuredRank(a.slug) - featuredRank(b.slug));

  const modelComparisons: HubModelComparison[] = pages
    .filter((page) => page.type === 'model')
    .map((page) => {
      const brands = comparePageBrands(page).map(makeBrandRef);
      for (const brand of brands) addBrandStat(stats, brand, 'modelComparisonCount');

      return {
        slug: page.slug,
        href: comparePageHref(page.slug),
        title: page.title,
        description: page.description || page.metaDescription || '',
        labels: page.sides.map((side) => side.label),
        brands,
        sides: page.sides.map(sideFor),
        isDraft: page.publishStatus === 'draft',
      };
    });

  const brands = [...stats.values()].sort((a, b) => a.name.localeCompare(b.name));
  const popularBrandComparisons = brandComparisons.slice(0, 6);

  return { brands, brandComparisons, modelComparisons, popularBrandComparisons };
}

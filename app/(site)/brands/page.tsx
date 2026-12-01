import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/compare/JsonLd';
import RelatedComparisons, { type RelatedLink } from '@/components/compare/RelatedComparisons';
import { buildBrandDirectory } from '@/lib/brandDirectory';
import { comparePageHref, getComparePages } from '@/lib/comparePages';
import { PRICE_FOOTNOTE } from '@/lib/compareShared';
import BrandsExplorer from './BrandsExplorer';

const SITE_URL = 'https://bouncearena.com.au';

const TITLE = 'Australian Trampoline Brands: Models, Prices and Specs';
const DESCRIPTION =
  'Every major trampoline brand sold in Australia, including Vuly, Springfree, Jumpflex, Oz Trampolines and Kmart, with prices, sizes, warranties and safety standards.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/brands/` },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}/brands/`,
    siteName: 'Bounce Arena',
    type: 'website',
    images: [{
      url: `${SITE_URL}/images/posts/kids-bouncing-on-trampoline.jpg`,
      width: 1200,
      height: 800,
      alt: 'Children enjoying a backyard trampoline',
    }],
  },
};

export default function BrandsPage() {
  const comparePages = getComparePages();
  const brands = buildBrandDirectory();
  const modelCount = brands.reduce((sum, brand) => sum + brand.models, 0);

  const popularComparisons: RelatedLink[] = comparePages
    .filter((page) => page.type === 'brand')
    .slice(0, 8)
    .map((page) => ({ href: comparePageHref(page.slug), label: page.title }));

  const guides: RelatedLink[] = [
    { href: '/compare/', label: 'All trampoline comparisons' },
    { href: '/models/', label: 'Compare every model side-by-side' },
    { href: '/quiz/', label: 'Take the trampoline quiz' },
    { href: '/reviews/', label: 'Trampoline reviews' },
  ];

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Brands', item: `${SITE_URL}/brands/` },
    ],
  };

  const collection = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}/brands/`,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: brands.map((brand, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: brand.name,
        url: `${SITE_URL}${brand.href}`,
      })),
    },
  };

  return (
    <>
      <JsonLd data={breadcrumb} />
      <JsonLd data={collection} />

      <div className="mx-auto max-w-[1360px] px-4 pb-4 pt-6 sm:px-8 sm:pb-5 sm:pt-8 lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-sm text-black/60">
          <Link href="/" className="inline-flex min-h-11 items-center transition-colors hover:text-black">Home</Link>
          <span aria-hidden="true">/</span>
          <span className="text-black/70">Brands</span>
        </nav>

        <h1 className="text-3xl font-bold tracking-tight text-black sm:text-4xl">Australian Trampoline Brands</h1>
        <p className="mt-2 max-w-3xl text-black/70">
          Every major trampoline brand sold in Australia, with prices, models, sizes, weight ratings,
          warranties and whether each model is listed as meeting the Australian Trampoline Standard AS 4989:2015.
          {' '}{brands.length} brands and {modelCount} models.
        </p>
        <p className="mt-2 text-sm text-black/70">
          Want every model in one table?{' '}
          <Link href="/models/" className="inline-flex min-h-11 items-center font-semibold text-[#1c6662] underline underline-offset-2 sm:min-h-0">
            Compare all models
          </Link>
        </p>
      </div>

      <BrandsExplorer rows={brands} />

      <div className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-8 lg:px-10">
        <p className="max-w-3xl text-xs leading-5 text-black/60">
          {PRICE_FOOTNOTE} Specs come from brands and retailers and can be incomplete or out of date. Check price,
          limits and warranty with the store before you buy.
        </p>

        {popularComparisons.length > 0 && (
          <RelatedComparisons heading="Popular brand comparisons" links={popularComparisons} />
        )}

        <RelatedComparisons heading="Keep looking" links={guides} />
      </div>
    </>
  );
}

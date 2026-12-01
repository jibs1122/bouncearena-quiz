import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/compare/JsonLd';
import { AFFILIATE_DISCLOSURE, PRICE_FOOTNOTE } from '@/lib/compareShared';
import { buildCatalog } from '@/lib/modelCatalog';
import ModelsExplorer from './ModelsExplorer';

const SITE_URL = 'https://bouncearena.com.au';

const TITLE = 'Compare All Australian Trampolines by Price, Size and Warranty';
const DESCRIPTION =
  'Browse and filter every major trampoline sold in Australia. Compare price, size, weight rating, warranty and the Australian Trampoline Standard AS 4989:2015 side-by-side.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/models/` },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}/models/`,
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

export default function ModelsPage() {
  const families = buildCatalog();
  const sizeCount = families.reduce((sum, family) => sum + family.sizes.length, 0);
  const brands = [...new Set(families.map((family) => family.brand))].sort((a, b) => a.localeCompare(b));

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'All Models', item: `${SITE_URL}/models/` },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumb} />

      <div className="mx-auto max-w-[1360px] px-4 pb-4 pt-4 sm:px-8 sm:pb-5 sm:pt-6 lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-sm text-black/60">
          <Link href="/" className="inline-flex min-h-11 items-center transition-colors hover:text-black">Home</Link>
          <span aria-hidden="true">/</span>
          <span className="text-black/70">All models</span>
        </nav>
        <h1 className="text-3xl font-bold tracking-tight text-black sm:text-4xl">Trampoline Comparison Table</h1>
        <p className="mt-2 max-w-3xl text-black/70">
          Compare all major Australian trampolines side-by-side on price, size, weight rating, warranty, and the
          Australian Trampoline Standard AS 4989:2015. Filter and sort to find your match.
        </p>
        <p className="mt-1 text-sm text-black/60">
          {families.length} trampolines in {sizeCount} sizes from {brands.length} brands.<span className="hidden sm:inline"> Filter by yard space, jumper weight and price, and compare up to four.</span>
        </p>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-black/60">{AFFILIATE_DISCLOSURE}</p>
      </div>

      <ModelsExplorer families={families} />

      <div className="mx-auto max-w-[1360px] px-4 pb-12 sm:px-8 lg:px-10">
        <div className="rounded-3xl bg-[#eaf3f1] p-6 text-center sm:p-8">
          <p className="mb-1 font-semibold text-black">Not sure which trampoline fits your yard and budget?</p>
          <p className="mb-4 text-sm text-black/70">Our 2-minute quiz narrows the range to the models that suit your family, space and budget.</p>
          <Link href="/quiz/" className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#247f7a] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1c6662]">
            Take the trampoline quiz
          </Link>
        </div>
      </div>

      <section aria-labelledby="index-heading" className="border-t border-black/10 bg-[#f4f8f7]">
        <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-10">
          <h2 id="index-heading" className="text-xl font-bold text-black">Models by brand</h2>
          <div className="mt-4 grid items-start gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((brand) => {
              const list = families.filter((family) => family.brand === brand);
              const links = [...new Map(list.flatMap((family) => family.links).map((link) => [link.href, link])).values()];
              return (
                <details key={brand} className="border-b border-black/10">
                  <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-4 text-sm font-semibold text-black">
                    {brand}
                    <span className="font-normal text-black/60">{list.length}</span>
                  </summary>
                  <ul className="space-y-1.5 pb-3 text-sm text-black/75">
                    {list.map((family) => (
                      <li key={family.id}>
                        {family.name}
                        <span className="text-black/60">: {family.sizes.map((size) => size.label).join(', ')}</span>
                      </li>
                    ))}
                  </ul>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 pb-4 text-sm">
                    {[{ href: list[0].brandHref, label: `${brand} brand page` }, ...links].map((link) => (
                      <li key={link.href}><Link href={link.href} className="text-[#1c6662] underline underline-offset-2">{link.label}</Link></li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
          <p className="mt-8 text-sm text-black/70">
            Prefer to start with one brand?{' '}
            <Link href="/brands/" className="font-medium text-[#1c6662] underline underline-offset-2">Browse brand pages</Link>.
            {' '}Looking for a head-to-head?{' '}
            <Link href="/compare/" className="font-medium text-[#1c6662] underline underline-offset-2">Browse brand and model comparisons</Link>.
          </p>
          <p className="mt-4 max-w-3xl text-xs leading-5 text-black/60">
            {PRICE_FOOTNOTE} Specs come from brands and retailers and can be incomplete or out of date. Check price, limits and warranty with the store before you buy. The median price covers sizes in this list with the same shape, length to the nearest foot and installation type.
          </p>
        </div>
      </section>
    </>
  );
}

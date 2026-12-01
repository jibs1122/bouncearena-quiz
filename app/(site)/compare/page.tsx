import type { Metadata } from 'next';
import JsonLd from '@/components/compare/JsonLd';
import { buildCompareHub } from '@/lib/compareHub';
import ComparisonHubClient from './ComparisonHubClient';

const SITE_URL = 'https://bouncearena.com.au';

const TITLE = 'Trampoline Comparisons: Brand and Model Head-to-Heads';
const DESCRIPTION =
  'Side-by-side trampoline comparisons for Australian families: Vuly vs Springfree, Jumpflex vs Vuly, and model-by-model matchups built from published specs.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/compare/` },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}/compare/`,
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

export default function CompareHubPage() {
  const { brands, brandComparisons, modelComparisons, popularBrandComparisons } = buildCompareHub();
  const allComparisons = [...brandComparisons, ...modelComparisons];

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Compare', item: `${SITE_URL}/compare/` },
    ],
  };

  const collection = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}/compare/`,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: allComparisons.map((comparison, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: comparison.title,
        url: `${SITE_URL}${comparison.href}`,
      })),
    },
  };

  return (
    <>
      <JsonLd data={breadcrumb} />
      {allComparisons.length > 0 && <JsonLd data={collection} />}
      <ComparisonHubClient
        brands={brands}
        brandComparisons={brandComparisons}
        modelComparisons={modelComparisons}
        popular={popularBrandComparisons}
      />
    </>
  );
}

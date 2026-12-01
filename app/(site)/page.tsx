import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import BrandLogoAvatar from '@/components/BrandLogoAvatar';
import JsonLd from '@/components/compare/JsonLd';
import { getPostsByCategory } from '@/lib/content';
import { getAllPromos } from '@/lib/promoCtas';
import { buildCatalog } from '@/lib/modelCatalog';
import type { CatalogShape, CatalogSize } from '@/lib/modelCatalogTypes';
import { buildBrandDirectory } from '@/lib/brandDirectory';
import { buildCompareHub } from '@/lib/compareHub';
import { ShapeIcon } from './models/catalogUi';
import { BrandComparisonCard } from './compare/ComparisonHubClient';
import HomeFitFinder from './HomeFitFinder';

export const metadata: Metadata = {
  title: { absolute: 'Bounce Arena – Australia\'s Trampoline Review & Comparison Guide' },
  description:
    'Trampoline reviews, brand comparisons and buying advice for Australian families. Find the right trampoline with our free quiz.',
  verification: {
    google: 'BFFDRrI-ROvTm6R4VzXogMAZ0cKJNIzHtkP79mDBwQM',
  },
  openGraph: {
    title: 'Bounce Arena – Australia\'s Trampoline Review & Comparison Guide',
    description:
      'Trampoline reviews, brand comparisons and buying advice for Australian families.',
    url: 'https://bouncearena.com.au',
    siteName: 'Bounce Arena',
    images: [{
      url: 'https://bouncearena.com.au/images/posts/kids-bouncing-on-trampoline.jpg',
      width: 1200,
      height: 800,
      alt: 'Children enjoying a backyard trampoline',
    }],
  },
  alternates: { canonical: 'https://bouncearena.com.au/' },
};

/** Evergreen buying guides, in the order shown. */
const GUIDES = [
  'best-trampolines-australia-2025',
  'trampoline-size',
  'trampoline-prices',
  'springless-trampolines',
];

/** Guide titles carry the year for search; the cards don't need it. */
const withoutYear = (title: string) =>
  title.replace(/\s+(?:in|for)\s+20\d{2}\b/g, '').replace(/\s*\(?\b20\d{2}\)?/g, '').trim();

/** Ways into the models page, with the same filters its quick picks set. */
const TYPES: Array<{
  label: string;
  query: string;
  icon: CatalogShape | 'spring' | 'ground' | 'price' | 'mini' | 'shield';
  test: (size: CatalogSize) => boolean;
}> = [
  { label: 'Springless', query: 'spring=springless', icon: 'spring', test: (size) => size.springless },
  { label: 'In-ground', query: 'ground=in-ground', icon: 'ground', test: (size) => size.ground === 'in-ground' },
  { label: 'Rectangle', query: 'shape=rectangle', icon: 'rectangle', test: (size) => size.shape === 'rectangle' },
  { label: 'Under $500', query: 'price=0', icon: 'price', test: (size) => size.price !== null && size.price < 500 },
  { label: 'Mini, under 7 ft', query: 'length=0', icon: 'mini', test: (size) => size.lengthCm !== null && Math.round(size.lengthCm / 30.48) < 7 },
  { label: '10-year frame warranty', query: 'warranty=1', icon: 'shield', test: (size) => (size.frameYears ?? 0) >= 10 },
];

function TypeIcon({ icon }: { icon: (typeof TYPES)[number]['icon'] }) {
  const common = { viewBox: '0 0 24 24', 'aria-hidden': true, className: 'h-6 w-6', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (icon) {
    case 'spring':
      return <svg {...common}><ellipse cx="12" cy="8" rx="8" ry="2.5" /><path d="M5 9.5 3 18M19 9.5l2 8.5M12 10.5V19" /></svg>;
    case 'ground':
      return <svg {...common}><path d="M2 14h20" /><path d="M5 14c2 2.5 12 2.5 14 0" /><path d="M4 18h2M9 19h2M14 19h2M19 18h1" /></svg>;
    case 'price':
      return <svg {...common}><circle cx="12" cy="12" r="8.5" /><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.9 2.5 2.1-1 2-2.5 2c-1.2 0-2.1-.5-2.6-1.3M12 6.5V8M12 16v1.5" /></svg>;
    case 'mini':
      return <svg {...common}><ellipse cx="12" cy="10" rx="5" ry="1.8" /><path d="M8 11.3 7 16M16 11.3l1 4.7M10 7c0-2 4-2 4 0" /></svg>;
    case 'shield':
      return <svg {...common}><path d="M12 3 5 6v5.5c0 4.3 3 7.6 7 9.5 4-1.9 7-5.2 7-9.5V6z" /><path d="m9 12 2 2 4-4" /></svg>;
    default:
      return <ShapeIcon shape={icon} className="h-6 w-6" />;
  }
}

function SectionHeading({ id, title, href, link }: { id: string; title: string; href: string; link: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-4 sm:mb-4">
      <h2 id={id} className="text-2xl font-bold tracking-tight text-black">{title}</h2>
      <Link href={href} className="-mr-2 inline-flex min-h-11 shrink-0 items-center px-2 text-sm font-semibold text-[#1c6662] underline underline-offset-2">{link}</Link>
    </div>
  );
}

const cardHover = 'transition-shadow hover:shadow-[0_8px_30px_rgba(23,48,46,0.10)]';

export default function HomePage() {
  const families = buildCatalog();
  const directory = buildBrandDirectory();
  // Brands with the most comparisons first, so the row leads with the brands covered in most depth.
  const brands = [...directory]
    .sort((a, b) => b.comparisons - a.comparisons || b.models - a.models)
    .slice(0, 8);
  const { brandComparisons, modelComparisons, popularBrandComparisons } = buildCompareHub();
  const comparisons = popularBrandComparisons.slice(0, 4);
  const blog = getPostsByCategory('blog');
  const guides = GUIDES.flatMap((slug) => blog.find((post) => post.slug === slug && post.featuredImage) ?? []);
  const reviews = getPostsByCategory('reviews').filter((post) => post.featuredImage).slice(0, 2);
  const promoBrands = getAllPromos().map((promo) => promo.brand);

  const typeCounts = TYPES.map((type) => families.filter((family) => family.sizes.some(type.test)).length);
  const stats = [
    { value: families.length, label: 'trampolines' },
    { value: directory.length, label: 'brands' },
    { value: brandComparisons.length + modelComparisons.length, label: 'comparisons' },
  ];

  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Bounce Arena',
    url: 'https://bouncearena.com.au/',
    logo: 'https://bouncearena.com.au/BOUNCE-ARENA-LOGO.png',
    sameAs: [
      'https://www.facebook.com/people/Bounce-Arena/61558451366389/',
      'https://www.youtube.com/@BounceArena',
      'https://www.reddit.com/user/Bounce_Arena_Reviews/',
      'https://www.tiktok.com/@bouncearena.com.au',
    ],
  };
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Bounce Arena',
    url: 'https://bouncearena.com.au/',
    publisher: { '@type': 'Organization', name: 'Bounce Arena' },
  };

  return (
    <>
      <JsonLd data={organization} />
      <JsonLd data={website} />

      {/* Hero */}
      <section className="mx-auto grid max-w-[1360px] items-center gap-8 px-4 pb-10 pt-8 sm:px-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14 lg:px-10 lg:pb-14">
        <div>
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-black sm:text-5xl">
            Find the right <span className="text-[#247f7a]">trampoline</span> for your family
          </h1>
          <p className="mt-4 max-w-xl text-lg text-black/70">
            Reviews and comparisons of Australia&apos;s trampoline brands: Vuly, Springfree, Jumpflex and more.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/quiz/" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#247f7a] px-7 text-base font-semibold text-white transition-colors hover:bg-[#1c6662]">
              Take the free quiz
            </Link>
            <Link href="/models/" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-black/20 px-7 text-base font-semibold text-black transition-colors hover:border-black/50">
              Compare all trampolines
            </Link>
          </div>
          <dl className="mt-8 grid max-w-md grid-cols-3 gap-3 border-t border-black/10 pt-5">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.label}</dt>
                <dd>
                  <span className="block text-2xl font-bold tabular-nums text-black sm:text-3xl">{stat.value}</span>
                  <span aria-hidden="true" className="text-sm text-black/60">{stat.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative aspect-[3/2] overflow-hidden rounded-3xl bg-[#eaf3f1]">
          <Image
            src="/images/posts/kids-bouncing-on-trampoline.jpg"
            alt="Kids bouncing on a trampoline"
            fill
            className="object-cover"
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
          />
        </div>
      </section>

      <div className="mx-auto max-w-[1360px] space-y-14 px-4 pb-16 sm:space-y-16 sm:px-8 lg:px-10">
        {/* Yard fit and types: straight into the models page with filters set */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-8">
          <HomeFitFinder />

          <section aria-labelledby="types-heading" className="flex flex-col">
            <SectionHeading id="types-heading" title="Browse by type" href="/models/" link="All models" />
            <ul className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
              {TYPES.map((type, i) => (
                <li key={type.label} className="grid">
                  <Link href={`/models/?${type.query}`} className={`group flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white p-4 ${cardHover}`}>
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eaf3f1] text-[#1c6662]">
                      <TypeIcon icon={type.icon} />
                    </span>
                    <span>
                      <span className="block text-[15px] font-semibold leading-snug text-black group-hover:underline">{type.label}</span>
                      <span className="text-sm text-black/60">{typeCounts[i]} {typeCounts[i] === 1 ? 'trampoline' : 'trampolines'}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {reviews.length > 0 && (
          <section aria-labelledby="reviews-heading">
            <SectionHeading id="reviews-heading" title="Latest reviews" href="/reviews/" link="All reviews" />
            <ul className="grid gap-5 lg:grid-cols-2">
              {reviews.map((review) => (
                <li key={review.slug} className="grid">
                  <Link href={`/${review.slug}/`} className={`group grid overflow-hidden rounded-2xl border border-black/10 bg-white sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] ${cardHover}`}>
                    <span className="relative block aspect-[16/9] bg-black/[0.03] sm:aspect-auto sm:min-h-[220px]">
                      <Image src={review.featuredImage} alt="" fill className="object-cover" sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 92vw" />
                    </span>
                    <span className="flex flex-col p-5">
                      <span className="text-xs font-semibold text-black/60">Owner review</span>
                      <span className="mt-0.5 text-lg font-bold leading-snug text-black group-hover:underline">{review.title}</span>
                      {review.description && (
                        <span className="mt-3 line-clamp-4 text-sm leading-6 text-black/70">{review.description}</span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {guides.length > 0 && (
          <section aria-labelledby="guides-heading">
            <SectionHeading id="guides-heading" title="Buying guides" href="/blog/" link="All guides" />
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {guides.map((post) => (
                <li key={post.slug} className="grid">
                  <Link href={`/${post.slug}/`} className={`group flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white ${cardHover}`}>
                    <span className="relative block aspect-[16/10] bg-[#eaf3f1]">
                      <Image src={post.featuredImage} alt="" fill sizes="(min-width: 1024px) 320px, (min-width: 640px) 45vw, 92vw" className="object-cover" />
                    </span>
                    <span className="flex flex-1 flex-col p-4">
                      <span className="text-[15px] font-semibold leading-snug text-black group-hover:underline">{withoutYear(post.title)}</span>
                      <span className="mt-1 line-clamp-2 text-sm leading-6 text-black/65">{post.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {brands.length > 0 && (
          <section aria-labelledby="brands-heading">
            <SectionHeading id="brands-heading" title="Popular brands" href="/brands/" link="All brands" />
            <ul className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-4 sm:gap-3 lg:grid-cols-8">
              {brands.map((brand) => (
                <li key={brand.slug} className="grid">
                  <Link href={brand.href} className={`group flex flex-col items-center gap-2 rounded-2xl border border-black/10 bg-white p-2 text-center sm:gap-3 sm:p-3 ${cardHover}`}>
                    <span aria-hidden="true" className="flex w-full items-center justify-center">
                      <BrandLogoAvatar name={brand.name} width={140} height={72} fluid imageClassName="p-2" />
                    </span>
                    <span>
                      <span className="block text-xs font-semibold leading-tight text-black group-hover:underline sm:text-sm">{brand.name}</span>
                      <span className="block text-xs text-black/60">
                        {brand.minPrice !== null ? `From $${brand.minPrice.toLocaleString('en-AU')}` : `${brand.models} models`}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {comparisons.length > 0 && (
          <section aria-labelledby="compare-heading">
            <SectionHeading id="compare-heading" title="Popular comparisons" href="/compare/" link="All comparisons" />
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {comparisons.map((comparison) => (
                <li key={comparison.slug} className="grid"><BrandComparisonCard comparison={comparison} /></li>
              ))}
            </ul>
          </section>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <section aria-labelledby="quiz-heading" className="flex flex-col justify-between gap-6 rounded-3xl bg-[#17302e] p-6 text-white sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 id="quiz-heading" className="text-2xl font-bold sm:text-3xl">Not sure which trampoline to buy?</h2>
              <p className="mt-2 max-w-lg text-white/75">
                Answer a few quick questions and we&apos;ll match you with the right trampoline for your family and budget.
              </p>
            </div>
            <Link href="/quiz/" className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl bg-white px-7 text-sm font-semibold text-[#17302e] transition-colors hover:bg-[#eaf3f1]">
              Take the quiz
            </Link>
          </section>

          <Link href="/trampoline-deals-sales/" className="group flex flex-col justify-center rounded-3xl bg-[#eaf3f1] p-6 sm:p-8">
            <span className="text-xl font-bold text-black group-hover:underline">Deals and promo codes</span>
            {promoBrands.length > 0 && (
              <span className="mt-1 text-black/70">
                Current codes for {promoBrands.length > 1 ? `${promoBrands.slice(0, -1).join(', ')} and ${promoBrands.at(-1)}` : promoBrands[0]}.
              </span>
            )}
          </Link>
        </div>
      </div>
    </>
  );
}

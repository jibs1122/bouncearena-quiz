import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MDXRemote } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import { getAllSlugs, getPost, getRelatedPosts, formatDate, type RelatedEntry } from '@/lib/content';
import { comparePageHref, getComparePages, getComparisonsForArticle } from '@/lib/comparePages';
import { getCurrentMonthYear } from '@/lib/monthYear';
import PostCard from '@/components/PostCard';
import ArticleQuizCta from '@/components/ArticleQuizCta';
import JsonLd from '@/components/compare/JsonLd';
import RelatedComparisons, { type RelatedLink } from '@/components/compare/RelatedComparisons';
import MonthYear from '@/components/MonthYear';
import SmartLink from '@/components/SmartLink';
import YouTubeEmbed from '@/components/YouTubeEmbed';
import MdxTable from '@/components/MdxTable';
import PromoCode from '@/components/PromoCode';
import BuyButton from '@/components/BuyButton';
import { Deal, LiveDeals } from '@/components/LiveDeals';
import { StaticLoadTestDiagram } from '@/components/WeightDiagrams';

export const revalidate = 86400;

const YT_RE = /^https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)[^\s]*/gm;
// Case-insensitive: some posts write the heading as "Take the quiz".
const QUIZ_BLOCK_RE =
  /### Take the Quiz\s+Our Trampoline Quiz guides you through the key decisions you should make when choosing a trampoline and recommends the best options based on your preferences\.\s+\[Take the Quiz\]\(\/quiz\/?\)/gi;
const MONTHLY_DEALS_SLUG = 'trampoline-deals-sales';

function getDisplayTitle(post: { slug: string; title: string }): string {
  if (post.slug !== MONTHLY_DEALS_SLUG) return post.title;
  return `${post.title} - ${getCurrentMonthYear()}`;
}

/** Resolves a post's hand-picked related entries to links, dropping any that no longer exist. */
function resolveRelated(entries: RelatedEntry[]): RelatedLink[] {
  const comparePages = getComparePages();
  return entries.flatMap((entry): RelatedLink[] => {
    if (typeof entry !== 'string') return entry.href && entry.label ? [entry] : [];
    // A compare page supersedes a blog post with the same slug, so check it first.
    const page = comparePages.find((p) => p.slug === entry);
    if (page) return [{ href: comparePageHref(page.slug), label: page.title }];
    const post = getPost(entry);
    return post ? [{ href: `/${post.slug}/`, label: post.title }] : [];
  });
}

function processContent(content: string): {
  body: string;
  hasLeadYoutube: boolean;
  hasInlineQuizCta: boolean;
} {
  const firstParaMatch = content.match(/^([^\n]*\n?){0,3}/);
  const firstChunk = firstParaMatch ? firstParaMatch[0] : content.slice(0, 300);
  const hasLeadYoutube = /https?:\/\/(?:www\.)?(?:youtube\.com\/watch|youtu\.be\/)/.test(firstChunk);
  const withYoutube = content.replace(YT_RE, (_, id) => `<YouTubeEmbed id="${id}" />`);
  const hasInlineQuizCta = withYoutube.match(QUIZ_BLOCK_RE) !== null;
  const body = withYoutube.replace(QUIZ_BLOCK_RE, '<ArticleQuizCta />');
  return { body, hasLeadYoutube, hasInlineQuizCta };
}

const CATEGORY_LABELS: Record<string, string> = {
  reviews: 'Review',
  comparisons: 'Comparison',
  blog: 'Blog',
};

const CATEGORY_CRUMBS: Record<string, { name: string; path: string }> = {
  reviews: { name: 'Reviews', path: '/reviews/' },
  comparisons: { name: 'Compare', path: '/compare/' },
  blog: { name: 'Blog', path: '/blog/' },
};

const AFFILIATE_DISCLOSURE =
  'This page contains affiliate links and we may earn a commission on purchases.';

export async function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const displayTitle = getDisplayTitle(post);
  return {
    title: displayTitle,
    description: post.description,
    openGraph: {
      title: displayTitle,
      description: post.description,
      url: `https://bouncearena.com.au/${slug}/`,
      siteName: 'Bounce Arena',
      images: post.featuredImage
        ? [{
            url: `https://bouncearena.com.au${post.featuredImage}`,
            alt: displayTitle,
          }]
        : [],
      type: 'article',
      publishedTime: post.date,
    },
    alternates: { canonical: `https://bouncearena.com.au/${slug}/` },
  };
}

export default async function PostPage(
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const curated = resolveRelated(post.related);
  const curatedHrefs = new Set(curated.map((link) => link.href));
  // A hand-picked list replaces the generic latest-posts cards.
  const related = curated.length > 0 ? [] : getRelatedPosts(slug, post.category, 3);
  const comparisons = getComparisonsForArticle(slug, post.title, post.content)
    .map((page) => ({ href: comparePageHref(page.slug), label: page.title }))
    .filter((link) => !curatedHrefs.has(link.href));
  const { body, hasLeadYoutube, hasInlineQuizCta } = processContent(post.content);
  const showFeaturedImage = Boolean(post.featuredImage && !hasLeadYoutube);
  const displayTitle = getDisplayTitle(post);
  const canonical = `https://bouncearena.com.au/${slug}/`;
  const categoryCrumb = CATEGORY_CRUMBS[post.category] ?? {
    name: post.category,
    path: `/${post.category}/`,
  };
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://bouncearena.com.au/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: categoryCrumb.name,
        item: `https://bouncearena.com.au${categoryCrumb.path}`,
      },
      { '@type': 'ListItem', position: 3, name: displayTitle, item: canonical },
    ],
  };
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: displayTitle,
    description: post.description,
    mainEntityOfPage: canonical,
    ...(post.date ? { datePublished: post.date } : {}),
    ...(post.featuredImage
      ? { image: [`https://bouncearena.com.au${post.featuredImage}`] }
      : {}),
    publisher: {
      '@type': 'Organization',
      name: 'Bounce Arena',
      url: 'https://bouncearena.com.au/',
      logo: {
        '@type': 'ImageObject',
        url: 'https://bouncearena.com.au/BOUNCE-ARENA-LOGO.png',
      },
    },
  };

  return (
    <article className="mx-auto max-w-3xl px-5 sm:px-8 py-10">
      <JsonLd data={breadcrumb} />
      <JsonLd data={article} />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-black/40 mb-6">
        <Link href="/" className="hover:text-black transition-colors">Home</Link>
        <span>/</span>
        <Link href={`/${post.category}/`} className="hover:text-black transition-colors capitalize">
          {post.category}
        </Link>
        <span>/</span>
        <span className="text-black/60 line-clamp-1">{displayTitle}</span>
      </nav>

      {/* Meta */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs font-semibold text-[#247f7a] uppercase tracking-wide">
          {CATEGORY_LABELS[post.category] ?? post.category}
        </span>
        {post.date && (
          <>
            <span className="text-black/20">·</span>
            <span className="text-xs text-black/40">{formatDate(post.date)}</span>
          </>
        )}
      </div>

      <h1 className="text-3xl sm:text-4xl font-bold text-black leading-tight mb-6">
        {displayTitle}
      </h1>

      {!showFeaturedImage && (
        <p className="mb-8 text-sm leading-relaxed text-black/45">
          {AFFILIATE_DISCLOSURE}
        </p>
      )}

      {/* Featured image — hidden when a YouTube embed leads the content */}
      {showFeaturedImage && (
        <div className="mb-8">
          <Image
            src={post.featuredImage}
            alt={displayTitle}
            width={1400}
            height={788}
            quality={85}
            className="h-auto w-full rounded-[24px]"
            priority
            sizes="(max-width: 768px) 100vw, 896px"
          />

          {post.featuredImageCredit && (
            <p className="mt-2 text-xs text-black/40">{post.featuredImageCredit}</p>
          )}

          <p className="mt-4 text-sm leading-relaxed text-black/45">
            {AFFILIATE_DISCLOSURE}
          </p>
        </div>
      )}

      {/* MDX body */}
      <div className="prose prose-neutral max-w-none
        prose-headings:font-bold prose-headings:text-black
        prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4
        prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-3
        prose-p:text-black/75 prose-p:leading-relaxed prose-p:my-4
        prose-a:text-[#247f7a] prose-a:no-underline [&_a:hover]:underline
        prose-strong:text-black prose-strong:font-semibold
        prose-ul:my-4 prose-li:text-black/75
        prose-img:rounded-xl prose-img:my-6
        prose-table:text-sm prose-th:bg-gray-50 prose-th:font-semibold
        prose-blockquote:border-[#247f7a] prose-blockquote:text-black/60">
        <MDXRemote
          source={body}
          components={{ YouTubeEmbed, ArticleQuizCta, BuyButton, MonthYear, PromoCode, Deal, LiveDeals, StaticLoadTestDiagram, a: SmartLink, table: MdxTable }}
          options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
        />
      </div>

      {post.category === 'reviews' && (
        <section className="mt-10 rounded-2xl border border-black/[0.08] bg-black/[0.02] p-6 text-black/70 leading-relaxed">
          <h2 className="text-lg font-bold text-black mb-2">Review disclosure</h2>
          <p>
            We paid the reviewer a production fee for their time. The trampoline was already
            owned by the reviewer and the opinions expressed are their own. The brand did not
            approve or edit this review.
          </p>
        </section>
      )}

      {/* Quiz CTA */}
      {!hasInlineQuizCta && <ArticleQuizCta className="mt-12" />}

      {/* Related posts */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="text-xl font-bold text-black mb-5">Related articles</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {related.map((p) => (
              <PostCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}

      <RelatedComparisons heading="Related reading" links={curated} />

      <RelatedComparisons heading="Related comparisons" links={comparisons} />
    </article>
  );
}

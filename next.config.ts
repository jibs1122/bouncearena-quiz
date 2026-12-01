import type { NextConfig } from 'next';
import { getSupersededPostRedirects } from './lib/supersededPosts';

const SPRINGFREE_AFFILIATE_URL = 'https://t.cfjump.com/59728/t/87128';

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: {
    qualities: [75, 85, 100],
  },
  async redirects() {
    return [
      {
        source: '/comparisons',
        destination: '/compare/',
        permanent: true,
      },
      {
        source: '/comparisons/',
        destination: '/compare/',
        permanent: true,
      },
      {
        source: '/category/comparisons',
        destination: '/compare/',
        permanent: true,
      },
      {
        source: '/category/comparisons/',
        destination: '/compare/',
        permanent: true,
      },
      // Retired WordPress URLs that have a clear equivalent in the current site.
      ...[
        {
          source: '/category/comparisons/page/:page(\\d+)',
          destination: '/compare/',
        },
        // GeeTramp discontinued the Curve in December 2026.
        { source: '/compare/geetramp-curve-vs-force', destination: '/brands/geetramp/' },
        { source: '/quiz-questions', destination: '/quiz/' },
        { source: '/quiz-questions-usa', destination: '/quiz/' },
        { source: '/australian-trampoline-brands/feed', destination: '/brands/' },
        {
          source: '/vuly-trampoline-assembly/feed',
          destination: '/vuly-trampoline-assembly/',
        },
        { source: '/category/blog/feed', destination: '/blog/' },
        {
          source: '/springfree-trampoline-review/feed',
          destination: '/springfree-review-anthea/',
        },
        { source: '/category/comparisons/feed', destination: '/compare/' },
        {
          source: '/best-trampolines-australia/feed',
          destination: '/best-trampolines-australia-2025/',
        },
      ].flatMap(({ source, destination }) => [
        { source, destination, permanent: true },
        { source: `${source}/`, destination, permanent: true },
      ]),
      {
        source: '/go/springfree',
        destination: SPRINGFREE_AFFILIATE_URL,
        permanent: true,
      },
      {
        source: '/go/springfree/',
        destination: SPRINGFREE_AFFILIATE_URL,
        permanent: true,
      },
      {
        source: '/best-trampolines-australia',
        destination: '/best-trampolines-australia-2025/',
        permanent: true,
      },
      {
        source: '/best-trampolines-australia/',
        destination: '/best-trampolines-australia-2025/',
        permanent: true,
      },
      {
        source: '/compare/lifespan-hyperjump-3-vs-hyperjump-4',
        destination: '/compare/lifespan-hyperjump-3-vs-bouncezone/',
        permanent: true,
      },
      {
        source: '/compare/lifespan-hyperjump-3-vs-hyperjump-4/',
        destination: '/compare/lifespan-hyperjump-3-vs-bouncezone/',
        permanent: true,
      },
      // Retired articles, redirected to the closest page we keep.
      ...[
        { source: '/vulys-new-trampolines', destination: '/brands/vuly/' },
        { source: '/vuly-thunder-vs-thunder-pro', destination: '/compare/vuly-thunder-2-vs-thunder-2-pro/' },
        { source: '/vuly-ultra-vs-thunder', destination: '/compare/vuly-ultra-2-vs-thunder-2/' },
        { source: '/vuly-ultra-vs-lift-2', destination: '/compare/vuly-ultra-2-vs-ultra-2-pro/' },
        { source: '/australian-trampoline-brands', destination: '/brands/' },
        { source: '/springfree-vs-spring-trampolines', destination: '/springless-vs-spring-trampolines/' },
        { source: '/vuly-flare-vs-ultra', destination: '/compare/vuly-flare-vs-ultra-2/' },
        // Reviews from 2024 of models since replaced, retired December 2026.
        { source: '/springfree-trampoline-review', destination: '/springfree-review-anthea/' },
        { source: '/vuly-thunder-review', destination: '/vuly-thunder-2-review/' },
        { source: '/vuly-thunder-pro-review', destination: '/vuly-thunder-2-review/' },
        { source: '/vuly-ultra-review', destination: '/vuly-ultra-2-pro-review-imogen/' },
        { source: '/jumpflex-flex-review', destination: '/brands/jumpflex/' },
        { source: '/vuly-flare-review', destination: '/compare/vuly-flare-vs-ultra-2/' },
      ].flatMap(({ source, destination }) => [
        { source, destination, permanent: true },
        { source: `${source}/`, destination, permanent: true },
      ]),
      // Articles replaced by published comparison pages.
      ...getSupersededPostRedirects().flatMap(({ sourceSlug, destinationSlug }) => [
        {
          source: `/${sourceSlug}`,
          destination: `/compare/${destinationSlug}/`,
          permanent: true,
        },
        {
          source: `/${sourceSlug}/`,
          destination: `/compare/${destinationSlug}/`,
          permanent: true,
        },
      ]),
    ];
  },
};

export default nextConfig;

import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/compare/JsonLd';
import ProtectedEmail from '@/components/ProtectedEmail';

export const metadata: Metadata = {
  title: 'About Bounce Arena',
  description:
    'Who runs Bounce Arena, how the site compares trampolines sold in Australia, how it makes money from affiliate links and promo codes, and how to contact us.',
  alternates: { canonical: 'https://bouncearena.com.au/about/' },
};

const breadcrumb = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://bouncearena.com.au/' },
    { '@type': 'ListItem', position: 2, name: 'About', item: 'https://bouncearena.com.au/about/' },
  ],
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 sm:px-8 py-12">
      <JsonLd data={breadcrumb} />
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-black/40 mb-6">
        <Link href="/" className="hover:text-black transition-colors">Home</Link>
        <span>/</span>
        <span className="text-black/60">About</span>
      </nav>

      <h1 className="text-3xl font-bold text-black mb-8">About Bounce Arena</h1>

      <div className="space-y-6 text-black/70 leading-relaxed">
        <p>
          Bounce Arena compares trampolines sold in Australia, from Vuly, Springfree, Jumpflex, Oz
          Trampolines, Lifespan Kids, ACON, GeeTramp, Trampolines Direct, Kahuna and Berg.
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-black">What the site does</h2>
          <ul className="list-disc space-y-3 pl-6">
            <li>
              <strong className="text-black">Specs side by side.</strong> Sizes, footprint, weight
              limits, spring or springless design, warranty terms and prices in AUD.
            </li>
            <li>
              <strong className="text-black">Owner reviews.</strong> Families who have had a
              trampoline for months say how assembly went, how it&apos;s built and how it has held up.
            </li>
            <li>
              <strong className="text-black">Comparisons.</strong> The{' '}
              <Link href="/compare/" className="text-[#247f7a] hover:underline">comparison pages</Link> put two brands or models head to
              head, and the <Link href="/quiz/" className="text-[#247f7a] hover:underline">quiz</Link> narrows the range to models that fit
              your yard, jumpers and budget.
            </li>
            <li>
              <strong className="text-black">Deals.</strong> Trampoline sales running in Australia, checked each month.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-black">How the site makes money</h2>
          <p>
            When you click a link to Vuly, Springfree, Lifespan Kids or Web and Warehouse and then
            buy, we earn a commission. Web and Warehouse sells GeeTramp, ACON and Trampolines Direct.
            You pay the same price.
          </p>
          <p>
            The promo codes on the site are affiliate codes: BOUNCE15, BOUNCESURGE and BOUNCEFREE at
            Vuly, BOUNCE5 at Lifespan Kids and BOUNCE at Web and Warehouse. The brand gives you a
            discount or a free item and pays us a commission on the order.
          </p>
          <p>
            We earn nothing from some brands, including Jumpflex, Oz Trampolines and Kahuna, and they
            appear in the comparisons and the quiz on the same terms as partner brands.
          </p>
          <p>
            Owner reviewers are paid a fee for their time, and each review says so. The trampoline
            was already theirs. More detail is in our{' '}
            <Link href="/earnings-disclaimer/" className="text-[#247f7a] hover:underline">earnings disclaimer</Link>.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-black">Safety standards</h2>
          <p>
            The Australian standard for domestic trampolines is AS 4989:2015, and we note which
            models each brand lists as meeting it.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-black">Contact</h2>
          <p>
            To report an error or ask a question, email <ProtectedEmail />
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-black">Who runs Bounce Arena</h2>
          <p>
            Bounce Arena is owned and operated by Lobo Media Pty Ltd, an independent publisher of
            consumer review sites.
          </p>
        </section>
      </div>
    </div>
  );
}

import Link from 'next/link';

interface ArticleQuizCtaProps {
  className?: string;
}

export default function ArticleQuizCta({ className = '' }: ArticleQuizCtaProps) {
  return (
    <section className={`not-prose my-6 ${className}`.trim()}>
      <div className="rounded-2xl border border-[#247f7a]/20 bg-[#247f7a]/8 p-5 sm:p-6">
        <h2 className="mb-2 text-2xl font-bold text-black">Take the quiz</h2>
        <p className="mb-4 max-w-2xl leading-7 text-black/60">
          Use the trampoline quiz to narrow the options by family, yard and budget.
        </p>
        <Link
          href="/quiz/"
          className="inline-flex items-center justify-center rounded-xl bg-[#247f7a] px-7 py-3 font-semibold text-white no-underline transition-colors hover:bg-[#1c6662] hover:text-white"
        >
          Take the quiz
        </Link>
      </div>
    </section>
  );
}

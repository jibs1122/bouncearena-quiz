import type { ReactNode } from 'react';
import SmartLink from '@/components/SmartLink';

/**
 * A call-to-action button for MDX posts, usually placed under a product image.
 * Goes through SmartLink so affiliate links get the sponsored rel and open off-site.
 */
export default function BuyButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <div className="not-prose -mt-2 mb-6">
      <SmartLink
        href={href}
        className="inline-block rounded-lg bg-[#247f7a] px-5 py-2.5 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#1d6763] hover:no-underline"
      >
        {children}
      </SmartLink>
    </div>
  );
}

import { BRANDS, type Brand, type DealLink } from './brands';

/** Must match QUIZ_BLOCK_RE in app/(site)/[slug]/page.tsx, which swaps it for the quiz card. */
export const QUIZ_CTA_BLOCK = `### Take the Quiz

Our Trampoline Quiz guides you through the key decisions you should make when choosing a trampoline and recommends the best options based on your preferences.

[Take the Quiz](/quiz)`;

export const LIVE_HEADING = '## Trampoline sales on now';
export const PREVIOUS_HEADING = '## Previous sales';

/** Each code is written as <PromoCode>, the click-to-copy button in components/PromoCode.tsx. */
export function codeSentence(brand: Brand): string | null {
  if (!brand.promo) return null;
  const clauses = brand.promo.codes.map((code, index) => {
    const note = brand.codeNotes[code];
    if (!note) throw new Error(`${brand.name}: no codeNotes entry for promo code ${code} in scripts/deals/brands.ts.`);
    return `${index === 0 ? 'Code' : 'code'} <PromoCode code="${code}" /> ${note}`;
  });
  return `${clauses.join(', and ')}.`;
}

function linkLine(link: DealLink, partner: boolean): string {
  // SmartLink marks partner links sponsored. A brand we have no program with gets a plain
  // nofollow link, which markdown can't express. MDX doesn't pass raw <a> tags through
  // SmartLink, so the tag sets its own target.
  return partner
    ? `[${link.label}](${link.href})`
    : `<a href="${link.href}" target="_blank" rel="nofollow noopener noreferrer">${link.label}</a>`;
}

const NO_END_DATE = 'No end date is given.';

/**
 * One live sale. <Deal> hides itself once `ends` has passed (Melbourne time), so a sale that
 * finishes between monthly runs drops off the page at the next daily revalidation. A sale with
 * no end date has no `ends`, says so, and stays until the next run rewrites the section.
 */
export function dealBlock(brand: Brand, paragraph: string, endsIso: string | null): string {
  const code = codeSentence(brand);
  const body = [paragraph, endsIso ? null : NO_END_DATE, code].filter(Boolean).join(' ');
  const ends = endsIso ? ` ends="${endsIso}"` : '';
  return `<Deal brand="${brand.name}"${ends}>\n\n### ${brand.name}\n\n${body}\n\n${linkLine(brand.saleLink, brand.partner)}\n\n</Deal>`;
}

/**
 * A brand we hold a code for that has no sale on. It sits outside <LiveDeals>, and the next
 * monthly run rewrites it.
 */
export function codeOnlyBlock(brand: Brand): string | null {
  const code = codeSentence(brand);
  if (!code || !brand.promo) return null;
  // A retailer code covers the makers it stocks, so name them.
  const stocked = (brand.promo.appliesTo ?? []).filter((name) => name !== brand.name);
  const stocks = stocked.length > 1
    ? `${brand.name} stocks ${stocked.slice(0, -1).join(', ')} and ${stocked.at(-1)}. `
    : '';
  return `### ${brand.name}\n\n${stocks}${code}\n\n${linkLine(brand.noSaleLink, brand.partner)}`;
}

export const CODES_HEADING = '## Promo codes';
const CODES_INTRO = 'These stores have a promo code but no sale on.';

export function liveSection(checkedOn: string, blocks: string[], codeBlocks: string[] = []): string {
  return [
    LIVE_HEADING,
    `<LiveDeals checked="${checkedOn}">`,
    ...blocks,
    '</LiveDeals>',
    ...(codeBlocks.length > 0 ? [CODES_HEADING, CODES_INTRO, ...codeBlocks] : []),
    QUIZ_CTA_BLOCK,
  ].join('\n\n');
}

/** "- **November 2026:** Vuly, Springfree and Jumpflex." */
export function previousLine(monthYear: string, brands: string[]): string | null {
  if (brands.length === 0) return null;
  const list = brands.length === 1 ? brands[0] : `${brands.slice(0, -1).join(', ')} and ${brands.at(-1)}`;
  return `- **${monthYear}:** ${list}.`;
}

/**
 * Swaps the live section for a new one and, when given, adds last month's line to the top of
 * the previous-sales list. A month already listed (a sale moved there by hand when it ended)
 * keeps its brands and gains any that are missing.
 */
export function updatePost(post: string, live: string, previous: string | null): string {
  const liveAt = post.indexOf(LIVE_HEADING);
  const previousAt = post.indexOf(PREVIOUS_HEADING);
  if (liveAt === -1 || previousAt === -1 || previousAt < liveAt) {
    throw new Error(`The deals post needs "${LIVE_HEADING}" followed by "${PREVIOUS_HEADING}".`);
  }

  const head = post.slice(0, liveAt);
  let tail = post.slice(previousAt);
  if (previous) {
    const month = previous.match(/\*\*(.+?):\*\*/)?.[1];
    const listed = month ? tail.split('\n').find((line) => line.startsWith(`- **${month}:**`)) : undefined;
    if (month && listed) {
      const brands = BRANDS.map((brand) => brand.name).filter((name) => listed.includes(name) || previous.includes(name));
      tail = tail.replace(listed, previousLine(month, brands) ?? listed);
    } else {
      const firstItem = tail.search(/^- /m);
      tail = firstItem === -1
        ? `${tail.trimEnd()}\n\n${previous}\n`
        : `${tail.slice(0, firstItem)}${previous}\n${tail.slice(firstItem)}`;
    }
  }
  return `${head}${live}\n\n${tail.trimEnd()}\n`;
}

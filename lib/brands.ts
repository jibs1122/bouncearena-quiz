import { TRAMPOLINES, type Trampoline } from '@/data/trampolines';
import generatedImages from '@/lib/model-images.generated.json';
import { trampolines as quizTrampolines, compareMatchers } from '@/lib/trampolines';

export type BrandInfo = {
  /** Must match the brand string in data/trampolines.ts exactly. */
  name: string;
  slug: string;
  /** One factual sentence. Sourced from site copy or derivable from the spec data. */
  blurb: string;
  /**
   * Hand-written warranty summary for the brand's intro paragraph. Written against
   * the per-model terms in data/trampolines.ts — revisit it when those change.
   */
  warranty: string;
  imageDir: string | null;
  affiliate: boolean;
};

/**
 * Brand strings that appear elsewhere in the codebase (the quiz uses a different
 * capitalisation) mapped to the canonical data/trampolines.ts spelling.
 */
const BRAND_ALIASES: Record<string, string> = {
  'oz trampolines': 'Oz Trampolines',
  'jumpflex': 'Jumpflex',
  'lifespan kids': 'Lifespan Kids',
  'jump star': 'Jump Star',
  'mr trampoline': 'Mr Trampoline',
  'trampolines direct': 'Trampolines Direct',
  'geetramp': 'GeeTramp',
  'springfree': 'Springfree',
  'kahuna': 'Kahuna',
  'kmart': 'Kmart',
  'vuly': 'Vuly',
  'acon': 'ACON',
  'berg': 'BERG',
  'plum': 'Plum',
};

export const BRANDS: BrandInfo[] = [
  {
    name: 'Vuly',
    slug: 'vuly',
    blurb:
      'Vuly is a Brisbane brand that sells round trampolines, with coil springs on the Junior, Flare and Ultra 2 models and leaf springs clear of the jumping area on the Thunder 2 models.',
    warranty:
      'Vuly\'s frame warranty is eight years on the Ultra 2 Pro and Thunder 2 models, five on the Ultra 2 and Junior, and three on the Flare. Mats get four years (three on the Flare) and nets one.',
    imageDir: 'vuly',
    affiliate: true,
  },
  {
    name: 'Springfree',
    slug: 'springfree',
    blurb:
      'Springfree is a New Zealand brand whose trampolines have no springs, with flexible fibreglass rods under the mat instead of springs around the edge.',
    warranty:
      'Every Springfree model has a 10-year warranty on the frame, mat and net.',
    imageDir: 'springfree',
    affiliate: true,
  },
  {
    name: 'Jumpflex',
    slug: 'jumpflex',
    blurb:
      'Jumpflex is a New Zealand brand selling spring trampolines in Australia, and it rates them from 100 kg per jumper on the FLEX up to 225 kg on the MEGA.',
    warranty:
      'Jumpflex gives the HERO and MEGA a 10-year frame warranty and a 5-year mat warranty, but the FLEX gets 5 years on the frame and 1 year on the mat. Every model has a 1-year net warranty.',
    imageDir: 'jumpflex',
    affiliate: false,
  },
  {
    name: 'Oz Trampolines',
    slug: 'oz-trampolines',
    blurb:
      'Oz Trampolines is an Australian retailer that sells coil-spring trampolines and replacement parts, from the above-ground Summit and OzUltimate to the in-ground Capital.',
    warranty:
      'The Summit and OzUltimate have a five-year frame warranty and two years on the net, pads and most mats. The Capital has 10 years on the frame, five on the mat and springs, and two on the net and pads.',
    imageDir: 'oz-trampolines',
    affiliate: false,
  },
  {
    name: 'Kahuna',
    slug: 'kahuna',
    blurb:
      'Kahuna is a budget trampoline brand that mostly sells coil-spring models in Australia, plus the springless Twister, which uses elastic bands instead.',
    warranty:
      'Kahuna gives a general 1-year parts warranty across the range. There are no separate warranty periods for the frame, mat or net.',
    imageDir: 'kahuna',
    affiliate: false,
  },
  {
    name: 'Kmart',
    slug: 'kmart',
    blurb:
      'Kmart is a budget retailer selling low-cost trampolines in Australia, mostly coil-spring models with an enclosure, plus a springless model that uses bands sewn into the mat.',
    warranty:
      'Kmart lists a 2-year frame warranty on its rectangle model and a 1-year frame warranty on the two larger round models with coil springs.',
    imageDir: 'kmart',
    affiliate: false,
  },
  {
    name: 'Lifespan Kids',
    slug: 'lifespan-kids',
    blurb:
      'Lifespan Kids is an Australian play-equipment brand that sells springless HyperJump trampolines, which use elastic straps, and traditional coil-spring BounceZone trampolines.',
    warranty:
      'Lifespan Kids gives the HyperJump 3 a 10-year frame warranty, the BounceZone range five years and the HyperJump Hoppy two. Mats get one year on HyperJump models and two on BounceZone models, and nets get one year.',
    imageDir: 'lifespan-kids',
    affiliate: true,
  },
  {
    name: 'GeeTramp',
    slug: 'geetramp',
    blurb:
      'GeeTramp sells coil-spring trampolines in Australia through Web and Warehouse, with above-ground and in-ground models and a small gymnastics trampoline called the Mini.',
    warranty:
      'GeeTramp gives a 10-year frame warranty and a 3-year mat warranty on every model. The above-ground Force also has a 3-year net warranty.',
    imageDir: 'geetramp',
    affiliate: true,
  },
  {
    name: 'ACON',
    slug: 'acon',
    blurb:
      'ACON is a Finnish company from Oulu that has designed and made trampolines since the early 1990s, and in Australia it sells coil-spring trampolines.',
    warranty:
      'Every ACON trampoline has a 10-year frame warranty and a 5-year mat warranty. The Air GEN2, X and 16 HD also have a 1-year net warranty.',
    imageDir: 'acon',
    affiliate: true,
  },
  {
    name: 'BERG',
    slug: 'berg',
    blurb:
      'BERG is a Dutch brand known for its TwinSpring system, and in Australia it sells the Champion range, including in-ground models that sit level with the ground.',
    warranty:
      'BERG gives a 13-year frame warranty on the 11 ft and 12.5 ft Champion and the 11 ft InGround Champion, and 10 years on the rest of the range. Mats and nets have a two-year warranty.',
    imageDir: 'berg',
    affiliate: true,
  },
  {
    name: 'Jump Star',
    slug: 'jump-star',
    blurb:
      'Jump Star is a family-owned Perth business that sells coil-spring trampolines with a net, Retro rectangle models without one, and in-ground round and rectangle models.',
    warranty:
      'Jump Star gives a 3-year frame warranty on every model and 1 year on the mat, springs and pads. Models with a net also get 1 year on the net.',
    imageDir: 'jump-star',
    affiliate: false,
  },
  {
    name: 'Plum',
    slug: 'plum',
    blurb:
      'Plum makes entry-level round trampolines for younger children, all with coil springs, and the range runs from the small Junior Springsafe to the full-size Deluxe Springsafe.',
    warranty:
      'Plum gives a 5-year frame warranty on the Deluxe and Deluxe Springsafe, and 1 year on the Junior Springsafe and Springsafe. The Deluxe also has a 2-year mat and 1-year net warranty, and the Springsafe a 1-year mat warranty.',
    imageDir: 'plum',
    affiliate: true,
  },
  {
    name: 'Mr Trampoline',
    slug: 'mr-trampoline',
    blurb:
      'Mr Trampoline is a Melbourne brand that has made trampolines by hand since 1949, and each of its coil-spring models comes as a deck, in-ground or above-ground version.',
    warranty:
      'Every Mr Trampoline model has a 30-year frame warranty and an 8-year mat warranty.',
    imageDir: 'mr-trampoline',
    affiliate: true,
  },
  {
    name: 'Trampolines Direct',
    slug: 'trampolines-direct',
    blurb:
      'Trampolines Direct is a brand of coil-spring trampolines with powder-coated frames sold through Web and Warehouse, and its above-ground models come with a steel ladder.',
    warranty:
      'Trampolines Direct gives every model a 10-year frame warranty and a 2-year warranty on the mat, springs and pads. The above-ground models also have a 2-year net warranty.',
    imageDir: 'trampolines-direct',
    affiliate: true,
  },
];

const BRANDS_BY_SLUG = new Map(BRANDS.map((brand) => [brand.slug, brand]));
const BRANDS_BY_NAME = new Map(BRANDS.map((brand) => [brand.name.toLowerCase(), brand]));
const DATA_BRAND_NAMES = [...new Set(TRAMPOLINES.map((row) => row.brand))];

function fallbackBrandInfo(name: string): BrandInfo {
  return {
    name,
    slug: name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, ''),
    blurb:
      `${name} trampoline models are listed in the comparison table, with specifications from manufacturer listings.`,
    warranty: `Warranty terms for each ${name} size are in the table below.`,
    imageDir: null,
    affiliate: false,
  };
}

export function getAllBrands(): BrandInfo[] {
  const seen = new Set<string>();
  const knownBrands = BRANDS.filter((brand) => {
    const hasRows = DATA_BRAND_NAMES.includes(brand.name);
    if (hasRows) seen.add(brand.name);
    return hasRows;
  });
  const fallbackBrands = DATA_BRAND_NAMES
    .filter((name) => !seen.has(name))
    .sort((a, b) => a.localeCompare(b))
    .map(fallbackBrandInfo);

  return [...knownBrands, ...fallbackBrands];
}

/** Resolves any known spelling of a brand to its canonical data/trampolines.ts name. */
export function canonicalBrandName(name: string): string {
  const key = name.trim().toLowerCase();
  return BRAND_ALIASES[key] ?? BRANDS_BY_NAME.get(key)?.name ?? name.trim();
}

export function getBrand(name: string): BrandInfo | null {
  const canonical = canonicalBrandName(name).toLowerCase();
  return getAllBrands().find((brand) => brand.name.toLowerCase() === canonical) ?? null;
}

export function getBrandBySlug(slug: string): BrandInfo | null {
  return BRANDS_BY_SLUG.get(slug) ?? getAllBrands().find((brand) => brand.slug === slug) ?? null;
}

export function brandSlug(name: string): string {
  return (
    getBrand(name)?.slug ??
    canonicalBrandName(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  );
}

export function getBrandRows(name: string): Trampoline[] {
  const canonical = canonicalBrandName(name);
  return TRAMPOLINES.filter((t) => t.brand === canonical);
}

/**
 * Product images live in the quiz dataset. compareMatchers already maps each quiz
 * model to its brand/model/size in the spec data, so we reuse that bridge rather
 * than maintaining a second manifest that could drift.
 */
const IMAGE_BY_MODEL_KEY: Map<string, string> = (() => {
  const map = new Map<string, string>();

  for (const quizModel of quizTrampolines) {
    const matcher = compareMatchers[quizModel.slug];
    if (!matcher || !quizModel.image) continue;

    const key = `${canonicalBrandName(matcher.brand)}|${matcher.model}`.toLowerCase();
    if (!map.has(key)) map.set(key, quizModel.image);
  }

  return map;
})();

/**
 * Images sourced from each model's own product page by scripts/fetch-model-images.ts,
 * covering the families the quiz dataset has no photo for.
 */
const GENERATED_IMAGES = new Map(
  Object.entries(generatedImages as Record<string, string>).map(([key, value]) => [
    key.toLowerCase(),
    value,
  ]),
);

export function modelImage(brand: string, model: string): string | null {
  const canonicalBrand = canonicalBrandName(brand);
  const key = `${canonicalBrand}|${model}`.toLowerCase();
  const directImage = IMAGE_BY_MODEL_KEY.get(key) ?? GENERATED_IMAGES.get(key);
  if (directImage) return directImage;

  // Springfree rows are grouped into Round/Oval/Square families on brand and
  // comparison pages. Use the largest photographed model as the family image.
  if (canonicalBrand === 'Springfree') {
    const family = model.match(/^(Round|Oval|Square) Trampoline$/i);
    if (family) {
      for (const size of ['Jumbo', 'Large', 'Medium', 'Compact', 'Mini']) {
        const familyKey = `${canonicalBrand}|${size} ${family[1]} Trampoline`.toLowerCase();
        const familyImage = IMAGE_BY_MODEL_KEY.get(familyKey) ?? GENERATED_IMAGES.get(familyKey);
        if (familyImage) return familyImage;
      }
    }
  }

  return null;
}

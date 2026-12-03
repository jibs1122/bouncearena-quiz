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
      'Brisbane-based Vuly sells round trampolines: the coil-spring Junior, Flare, Ultra 2 and Ultra 2 Pro, and the leaf-spring Thunder 2 and Thunder 2 Pro, which keep the springs out of the jumping area.',
    warranty:
      'Vuly lists an eight-year frame warranty on the Ultra 2 Pro and both Thunder 2 models, five years on the Ultra 2 and Junior, and three on the Flare, plus four years on mats (three on the Flare) and one year on nets.',
    imageDir: 'vuly',
    affiliate: true,
  },
  {
    name: 'Springfree',
    slug: 'springfree',
    blurb:
      'New Zealand brand whose trampolines have no springs at all: flexible fibreglass rods sit beneath the mat instead of springs around its edge.',
    warranty:
      'Springfree covers the frame, mat and net for 10 years on every model.',
    imageDir: 'springfree',
    affiliate: true,
  },
  {
    name: 'Jumpflex',
    slug: 'jumpflex',
    blurb:
      'New Zealand brand offering round FLEX and HERO models, plus square and rectangular MEGA models rated to 225 kg per jumper.',
    warranty:
      'Jumpflex lists a 10-year frame warranty and a 5-year mat warranty on the HERO and MEGA, dropping to 5 years and 1 year on the FLEX. Net cover is 1 year across the range.',
    imageDir: 'jumpflex',
    affiliate: false,
  },
  {
    name: 'Oz Trampolines',
    slug: 'oz-trampolines',
    blurb:
      'Australian retailer Oz Trampolines sells coil-spring trampolines and replacement parts: the above-ground Summit (round or oval) and OzUltimate (round or rectangle), and the in-ground Capital (round or rectangle).',
    warranty:
      'Oz Trampolines lists a five-year frame warranty on the Summit and OzUltimate, plus two years on the net, pads and most mats, and a 10-year frame warranty on the in-ground Capital, plus five years on the mat and springs and two on the pads.',
    imageDir: 'oz-trampolines',
    affiliate: false,
  },
  {
    name: 'Kahuna',
    slug: 'kahuna',
    blurb:
      'Budget-focused range spanning round, oval and rectangular models, including coil-spring ranges and the springless Twister.',
    warranty:
      'Kahuna lists a general 1-year parts warranty across the range, with no separate frame, mat or net periods.',
    imageDir: 'kahuna',
    affiliate: false,
  },
  {
    name: 'Kmart',
    slug: 'kmart',
    blurb:
      'Budget retailer offering low-cost round and rectangular trampoline options, including a springless-band model, with fewer published warranty and safety-standard details than dearer brands.',
    warranty:
      'Kmart lists a two-year frame warranty on the 12 ft rectangle, one year on frame and parts for the 10 and 14 ft rounds, one year on parts for the 12 ft springless round, and none for the 8 ft round.',
    imageDir: 'kmart',
    affiliate: false,
  },
  {
    name: 'Lifespan Kids',
    slug: 'lifespan-kids',
    blurb:
      'Australian play-equipment brand with both springless elastic-strap HyperJump models and traditional coil-spring models, often discounted below RRP.',
    warranty:
      'Lifespan Kids lists a 10-year frame warranty on the HyperJump 3, five years on the BounceZone range and two on the HyperJump Hoppy, with one year on HyperJump mats, two on BounceZone mats and one on every net.',
    imageDir: 'lifespan-kids',
    affiliate: true,
  },
  {
    name: 'GeeTramp',
    slug: 'geetramp',
    blurb:
      'GeeTramp, sold by Web and Warehouse, has coil-spring Force rectangles (7x10 to 14x16 ft), Force In-Ground rectangles (8x12 to 14x16 ft) and the Mini, a 4x4 ft gymnastics trampoline, but no round models.',
    warranty:
      'GeeTramp lists a 10-year frame warranty and a three-year mat warranty on every model, and two years on the net of the above-ground Force.',
    imageDir: 'geetramp',
    affiliate: true,
  },
  {
    name: 'ACON',
    slug: 'acon',
    blurb:
      'Finnish brand selling round and rectangular coil-spring trampolines with high spring counts, at the top of the Australian price range.',
    warranty:
      'ACON lists a 10-year frame warranty and a five-year mat warranty on every model, and one year on the net of the Air GEN2, X and 16 HD.',
    imageDir: 'acon',
    affiliate: true,
  },
  {
    name: 'BERG',
    slug: 'berg',
    blurb:
      'Dutch brand known for its TwinSpring system and in-ground Champion models.',
    warranty:
      'BERG lists a 13-year frame warranty on the Champion 11 ft and 12.5 ft and the InGround Champion 11 ft, 10 years on the other Champion and InGround Champion sizes and the Ultim Champion, and two years on every mat and net.',
    imageDir: 'berg',
    affiliate: true,
  },
  {
    name: 'Jump Star',
    slug: 'jump-star',
    blurb:
      'Jump Star, a family-owned Perth business, sells coil-spring rounds from 6 to 16 ft and rectangles from 5x7 to 10x17 ft with enclosures, Retro rectangles without an enclosure, and in-ground rounds and rectangles.',
    warranty:
      'Jump Star lists a three-year frame warranty on every model, with one year on the mat, springs and pads, and one year on the net where there is one.',
    imageDir: 'jump-star',
    affiliate: false,
  },
  {
    name: 'Plum',
    slug: 'plum',
    blurb:
      'Entry-level round trampolines aimed at younger children, spanning small junior models up to full-size Springsafe models.',
    warranty:
      'Plum lists a 5-year frame warranty on the Deluxe models and 1 year on the Springsafe models. Mat cover runs 1 to 2 years, and the Deluxe adds a 1-year net warranty.',
    imageDir: 'plum',
    affiliate: true,
  },
  {
    name: 'Mr Trampoline',
    slug: 'mr-trampoline',
    blurb:
      'Melbourne\'s Mr Trampoline has made trampolines by hand since 1949 and sells three rectangles, the Family (9x15 ft), Olympic (9x17 ft) and Olympic Elite (10x17 ft), each as a deck, in-ground or above-ground model.',
    warranty:
      'Mr Trampoline lists a 30-year frame warranty and an 8-year mat warranty across the range.',
    imageDir: 'mr-trampoline',
    affiliate: true,
  },
  {
    name: 'Trampolines Direct',
    slug: 'trampolines-direct',
    blurb:
      'Trampolines Direct is a trampoline brand sold through Web and Warehouse, with rectangle, round and in-ground round models. They have powder-coated frames, and the above-ground models come with a steel ladder.',
    warranty:
      'Trampolines Direct gives the rectangles a 10-year warranty on the frame, three years on the mat and springs, and two years on the net and pads.',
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

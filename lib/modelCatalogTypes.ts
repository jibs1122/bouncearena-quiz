import type { AuStandardStatus } from '@/data/trampolines';

export type CatalogShape = 'round' | 'rectangle' | 'square' | 'oval' | 'other';
export type CatalogGround = 'above-ground' | 'in-ground';

export interface CatalogLink {
  href: string;
  label: string;
}

export interface CatalogSize {
  id: string;
  /** The size as the rest of the site labels it: "12 ft", "1.9 m × 2.7 m", "6.2 ft (Mini)". */
  label: string;
  model: string;
  shape: CatalogShape;
  /** The longer and shorter side of the overall footprint, in centimetres. */
  lengthCm: number | null;
  widthCm: number | null;
  ground: CatalogGround;
  springLabel: string;
  springless: boolean;
  springCount: number | null;
  heightCm: number | null;
  /** Maximum single-jumper weight. */
  weightKg: number | null;
  /** How weightKg was set, e.g. "Meets AS 4989:2015" or "Brand's own figure". */
  weightBasis: string;
  /** Sizes rank against each other on weight only when this key and brand rules allow (lib/weightBasis). */
  weightBasisKey: string;
  brand: string;
  combinedWeightKg: number | null;
  frameYears: number | null;
  matYears: number | null;
  netYears: number | null;
  partsYears: number | null;
  /** AS 4989:2015. "not-confirmed" means no statement was found, not that it fails. */
  standard: AuStandardStatus;
  price: number | null;
  /** True when the price is the model family's starting price, not this size's. */
  fromPrice: boolean;
  /** Median price of the same shape, length and ground type across the catalogue. */
  typical: { price: number; count: number; label: string } | null;
  /** Shop link without and with the reader's affiliate preference, as productUrl() builds them. */
  url: string | null;
  affiliateUrl: string | null;
  /** True for paid links, which get rel="sponsored". */
  sponsored: boolean;
  image: string | null;
}

export interface CatalogFamily {
  id: string;
  brand: string;
  brandHref: string;
  name: string;
  links: CatalogLink[];
  sizes: CatalogSize[];
}

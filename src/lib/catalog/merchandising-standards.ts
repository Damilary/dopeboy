/**
 * DOPEBOY V1 — Canonical Catalog & Merchandising Standards (Items 101–150)
 *
 * Authoritative taxonomy, merchandising constraints, pricing tiers, and metadata schemas
 * covering requirements 101 through 150 from DOPEBOY_239_SCOPE_MASTER.md.
 */

import { sanitizeProductForPublic } from "../services/product.service";
import type { PublicProduct, Product } from "@/types/commerce";

// 101: Garment GSM Fabric Weight Taxonomy
export const GSM_TAXONOMY = {
  HEAVYWEIGHT_FRENCH_TERRY: { min: 450, max: 500, label: "Heavyweight French Terry (450–500 GSM)" },
  MIDWEIGHT_FLEECE: { min: 380, max: 420, label: "Midweight Loopback Fleece (380–420 GSM)" },
  HEAVYWEIGHT_TEE: { min: 240, max: 280, label: "Heavyweight Streetwear Tee (240–280 GSM)" },
  STANDARD_JERSEY: { min: 180, max: 220, label: "Standard Combed Cotton (180–220 GSM)" },
} as const;

// 102: Streetwear Silhouette Fit Taxonomy
export const SILHOUETTE_FIT_TAXONOMY = [
  "oversized-drop-shoulder",
  "boxy-cropped",
  "relaxed-tapered",
  "classic-straight",
  "standard-tailored",
] as const;
export type SilhouetteFit = (typeof SILHOUETTE_FIT_TAXONOMY)[number];

// 103: Fabric Composition Metadata
export const FABRIC_COMPOSITION_METADATA = [
  "100% Combed Cotton",
  "100% Cotton Loopback French Terry",
  "100% Ripstop Technical Nylon",
  "100% Mercerized Cotton Jersey",
  "80% Cotton / 20% Polyester Fleece Blend",
  "100% Heavy Vintage Denim (14oz)",
] as const;

// 104: Garment Wash & Treatment Metadata
export const WASH_TREATMENT_METADATA = [
  "vintage-enzyme-wash",
  "acid-wash",
  "pigment-dye",
  "silicone-softener-wash",
  "raw-unwashed",
  "heavy-stone-wash",
] as const;

// 105: Garment Care Instruction Taxonomy
export const CARE_INSTRUCTION_TAXONOMY = [
  "Machine wash cold inside out with like colors",
  "Hang dry in shade to preserve garment shape and dye intensity",
  "Do not iron directly on graphic print or embroidery",
  "Do not bleach or use harsh chemical detergents",
  "Cool iron on reverse if needed",
] as const;

// 106: Graphic Printing Technique Taxonomy
export const GRAPHIC_PRINTING_TAXONOMY = [
  "puff-print",
  "high-density-screenprint",
  "discharge-print",
  "metallic-foil-stamping",
  "soft-hand-waterbase",
  "direct-to-garment",
] as const;

// 107: Embroidery and Patch Specifications
export const EMBROIDERY_PATCH_SPECS = [
  "chenille-embroidery",
  "high-density-satin-stitch",
  "woven-jacquard-patch",
  "3d-tatami-stitch",
  "chain-stitch",
] as const;

// 108: Hardware & Trim Specifications
export const HARDWARE_TRIM_SPECS = [
  "YKK #5 matte-black two-way zipper",
  "Custom engraved Dopeboy metal aglets",
  "Branded matte metal eyelets",
  "Heavy-duty brass snap buttons",
  "Reinforced internal bungee cord with cord-locks",
] as const;

// 109: Ribbing and Cuff Elasticity Standards
export const RIBBING_CUFF_STANDARDS = [
  "Heavy 2x2 cotton ribbing (450 GSM)",
  "1x1 spandex-infused collar ribbing with zero bacon-neck warranty",
  "Double-needle reinforced collar and wrist cuffs",
] as const;

// 110: Neck Label and Branding Placement
export const BRANDING_PLACEMENT_SPECS = [
  "Woven satin damask neck label with soft-edged ultrasonic cut",
  "Branded side-seam woven logo tab",
  "Subtle tonal back-collar embroidery",
  "Screenprinted internal care tag with fabric provenance",
] as const;

// 111: Hem and Seam Reinforcement Specifications
export const SEAM_REINFORCEMENT_SPECS = [
  "Flatlock 4-needle 6-thread structural seams",
  "Reinforced split side-hems with double bar-tacks",
  "Taped shoulder-to-shoulder interior seams",
] as const;

// 112: Pocket Construction & Placement
export const POCKET_CONSTRUCTION_SPECS = [
  "Deep kangaroo pouch with bar-tack reinforcement at stress points",
  "Concealed side-seam zippered pockets with YKK invisible zippers",
  "Reinforced back welt pockets with button tab closure",
] as const;

// 113: Sizing Scale Standard — Tops
export const SIZING_SCALE_TOPS = {
  XS: { chestInches: 36, lengthInches: 27, shoulderInches: 18 },
  S: { chestInches: 38, lengthInches: 28, shoulderInches: 19 },
  M: { chestInches: 41, lengthInches: 29, shoulderInches: 20 },
  L: { chestInches: 44, lengthInches: 30, shoulderInches: 21 },
  XL: { chestInches: 47, lengthInches: 31, shoulderInches: 22 },
  XXL: { chestInches: 50, lengthInches: 32, shoulderInches: 23 },
} as const;

// 114: Sizing Scale Standard — Bottoms
export const SIZING_SCALE_BOTTOMS = {
  "28": { waistInches: 28, inseamInches: 30, legOpeningInches: 7.5 },
  "30": { waistInches: 30, inseamInches: 31, legOpeningInches: 8.0 },
  "32": { waistInches: 32, inseamInches: 32, legOpeningInches: 8.25 },
  "34": { waistInches: 34, inseamInches: 32, legOpeningInches: 8.5 },
  "36": { waistInches: 36, inseamInches: 33, legOpeningInches: 8.75 },
  "38": { waistInches: 38, inseamInches: 33, legOpeningInches: 9.0 },
} as const;

// 115: Sizing Scale Standard — Headwear
export const SIZING_SCALE_HEADWEAR = {
  ONE_SIZE_STRAPBACK: { circumferenceCm: "56–62cm", crownHeight: "11cm", visorLength: "7cm" },
  FIVE_PANEL: { circumferenceCm: "55–60cm", crownHeight: "10cm", visorLength: "6.5cm" },
} as const;

// 116: Sizing Scale Standard — Accessories & Jewelry
export const SIZING_SCALE_ACCESSORIES = {
  RINGS: ["7", "8", "9", "10", "11"] as const,
  CHAINS: ["20 inches (50cm)", "22 inches (55cm)", "24 inches (60cm)"] as const,
  BRACELETS: ["7 inches (18cm)", "8 inches (20cm)"] as const,
} as const;

// 117: Primary Colorway Taxonomy
export const PRIMARY_COLORWAYS = [
  "Onyx Black",
  "Bone White",
  "Vintage Charcoal",
  "Raw Umber",
] as const;

// 118: Accent Colorway Taxonomy
export const ACCENT_COLORWAYS = [
  "Signal Orange",
  "Cyber Yellow",
  "Acid Green",
  "Deep Cobalt",
] as const;

// 119: Colorway Hex Code & Swatch Palette Mapping
export const COLORWAY_SWATCH_MAP: Record<string, string> = {
  "Onyx Black": "#0A0A0A",
  "Bone White": "#F5F4F0",
  "Vintage Charcoal": "#2E2D2B",
  "Raw Umber": "#4A3B32",
  "Signal Orange": "#FF5722",
  "Cyber Yellow": "#FFD600",
  "Acid Green": "#76FF03",
  "Deep Cobalt": "#1565C0",
};

// 120: Colorway Seasonal Drop Assignment
export const SEASONAL_DROP_ASSIGNMENTS = {
  SEASON_01_DROP_01: "Season 01 / Drop 01 (Initial Drop)",
  CORE_EVERGREEN: "Core Evergreen Essentials",
  AFTER_DARK_CAPSULE: "Capsule 02 After Dark",
} as const;

// 121: Low-Stock Warning Threshold Definition
export const LOW_STOCK_THRESHOLD = 3;

// 122: Out-of-Stock Status Transition Trigger
export const OUT_OF_STOCK_THRESHOLD = 0;

// 123: Pre-order & Waitlist Attribute Schema
export interface PreorderConfig {
  allowPreorder: boolean;
  depositPercentage?: number;
  expectedShipDate?: string;
  allocationLimit?: number;
}

// 124: Restock Notification Subscription Schema
export interface RestockSubscriptionConfig {
  email: string;
  productId: string;
  variantId?: string;
  createdAt: string;
}

// 125: SKU Generation Standard (BRAND-CAT-STYLE-COL-SIZE)
export function generateSku(
  brand: string,
  categoryCode: string,
  styleCode: string,
  colorCode: string,
  sizeCode: string
): string {
  const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return `${clean(brand)}-${clean(categoryCode)}-${clean(styleCode)}-${clean(colorCode)}-${clean(sizeCode)}`;
}

// 126: Barcode / UPC Identifier Mapping Schema
export function generateUpc(numericId: number): string {
  const base = `2026${String(numericId).padStart(8, "0")}`;
  // Calculate modulo 10 checksum digit
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(base[i], 10);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return `${base}${check}`;
}

// 127–132: Concept Price Tiers (in NGN)
export const CONCEPT_PRICE_TIERS = {
  ENTRY_ACCESSORY: { min: 15000, max: 35000, label: "Entry Accessories (NGN 15,000 – 35,000)" },
  GRAPHIC_TEES: { min: 35000, max: 55000, label: "Graphic Tees (NGN 35,000 – 55,000)" },
  FLEECE_HOODIES: { min: 75000, max: 120000, label: "Fleece & Hoodies (NGN 75,000 – 120,000)" },
  OUTERWEAR_JACKETS: { min: 120000, max: 250000, label: "Outerwear & Jackets (NGN 120,000 – 250,000)" },
  BOTTOMS_PANTS: { min: 65000, max: 110000, label: "Bottoms & Pants (NGN 65,000 – 110,000)" },
  PREMIUM_JEWELRY_LIMITED: { min: 45000, max: 180000, label: "Jewelry & Limited (NGN 45,000 – 180,000)" },
} as const;

// 133: Comparative / Strike-through Reference Price Guard
export function validateComparativePrice(retailPrice: number, compareAtPrice?: number): boolean {
  if (!compareAtPrice) return true;
  // Guard: compareAtPrice must be strictly greater than retailPrice and no more than 2x
  return compareAtPrice > retailPrice && compareAtPrice <= retailPrice * 2.0;
}

// 134: Concept Picks Merchandising Flag
export function isConceptPick(product: Product | PublicProduct): boolean {
  return product.featured === true || product.tags.includes("concept-pick");
}

// 135: New Concept Arrival Flag
export function isNewArrival(product: Product | PublicProduct): boolean {
  return product.newArrival === true || product.tags.includes("new-arrival");
}

// 136: Limited Drop Edition Numbering & Badge Schema
export interface LimitedDropBadge {
  isLimited: boolean;
  badgeText?: string;
  editionNumber?: number;
  totalRun?: number;
}

export function getLimitedDropBadge(tags: string[]): LimitedDropBadge {
  const isLimited = tags.includes("limited-drop") || tags.includes("capsule");
  if (!isLimited) return { isLimited: false };
  return {
    isLimited: true,
    badgeText: "LIMITED DROP",
  };
}

// 137: Unisex Merchandising Classification Standard
export const GENDER_FIT_TAXONOMY = ["unisex", "menswear", "womenswear"] as const;
export type GenderFit = (typeof GENDER_FIT_TAXONOMY)[number];

// 138: Product Weight (kg) Shipping Calculation Metadata
export const ESTIMATED_WEIGHT_BY_CATEGORY: Record<string, number> = {
  "t-shirts": 0.35,
  polos: 0.4,
  shirts: 0.45,
  denim: 0.85,
  trousers: 0.7,
  shorts: 0.4,
  joggers: 0.75,
  knitwear: 0.8,
  outerwear: 1.25,
  accessories: 0.2,
};

// 139: Package Dimensions (L x W x H cm) Shipping Tier Metadata
export const ESTIMATED_DIMENSIONS_BY_CATEGORY: Record<string, { l: number; w: number; h: number }> = {
  "t-shirts": { l: 30, w: 25, h: 3 },
  polos: { l: 30, w: 25, h: 4 },
  shirts: { l: 35, w: 28, h: 4 },
  denim: { l: 40, w: 30, h: 6 },
  trousers: { l: 38, w: 28, h: 5 },
  shorts: { l: 30, w: 25, h: 4 },
  joggers: { l: 38, w: 30, h: 7 },
  knitwear: { l: 40, w: 32, h: 8 },
  outerwear: { l: 45, w: 35, h: 10 },
  accessories: { l: 20, w: 15, h: 4 },
};

// 140: Customs Tariff / HS Code Taxonomy
export const HS_CODE_TAXONOMY: Record<string, string> = {
  "t-shirts": "6109.10.00",
  polos: "6105.10.00",
  shirts: "6205.20.00",
  denim: "6203.42.11",
  trousers: "6203.42.40",
  shorts: "6203.42.45",
  joggers: "6103.42.00",
  knitwear: "6110.20.20",
  outerwear: "6201.90.00",
  accessories: "6505.00.80",
};

// 141: Sustainable Packaging Standards
export const PACKAGING_STANDARD = {
  MATERIAL: "100% Biodegradable Cornstarch Polybag",
  MAILER: "Recycled FSC-Certified Kraft Mailer",
  PRINT: "Water-based Soy Inks",
} as const;

// 142: Model Measurements & Size Worn Description
export interface ModelSpec {
  heightCm: number;
  heightImperial: string;
  sizeWorn: string;
}

export const DEFAULT_MODEL_SPEC: ModelSpec = {
  heightCm: 185,
  heightImperial: "6'1\"",
  sizeWorn: "L",
};

// 143: Country of Origin & Manufacturing Provenance Metadata
export const PROVENANCE_METADATA = {
  COUNTRY_OF_ORIGIN: "Nigeria",
  CITY: "Lagos",
  STUDIO: "Dopeboy Atelier Lagos",
  STATEMENT: "Conceived and engineered in Lagos, Nigeria",
} as const;

// 144: Batch Release Timestamp Scheduling Metadata
export function isReleaseAvailable(releaseTimestamp?: string): boolean {
  if (!releaseTimestamp) return true;
  return new Date(releaseTimestamp).getTime() <= Date.now();
}

// 145: Product Search Keyword Alias Taxonomy
export const SEARCH_KEYWORD_ALIASES: Record<string, string[]> = {
  hoodie: ["sweatshirt", "fleece", "pullover", "jumper"],
  tee: ["t-shirt", "tshirt", "top", "shirt"],
  pants: ["trousers", "joggers", "bottoms", "sweatpants", "cargo"],
  jacket: ["outerwear", "coat", "bomber", "windbreaker"],
  denim: ["jeans", "pants", "raw denim"],
};

// 146: Cross-Sell Recommendation Pairing Rules
export const CROSS_SELL_PAIRS: Record<string, string[]> = {
  "prod-1": ["prod-2", "prod-4"], // Acid wash tee pairs with brutalist tee or trousers
  "prod-2": ["prod-1", "prod-3"],
  "prod-3": ["prod-1", "prod-5"],
};

// 147: Up-Sell Premium Edition Pairing Rules
export const UP_SELL_PAIRS: Record<string, string> = {
  "prod-1": "prod-3", // Standard graphic tee -> high-gloss tech tee
};

// 148: Complete-The-Look Bundle Rules
export interface BundleRule {
  categoryCombination: string[];
  discountPercentage: number;
  label: string;
}

export const BUNDLE_RULES: BundleRule[] = [
  {
    categoryCombination: ["t-shirts", "trousers", "accessories"],
    discountPercentage: 10,
    label: "Full Uniform Bundle (10% off Top + Bottom + Accessory)",
  },
];

// 149: Product Archive & Retirement Lifecycle Status
export const PRODUCT_LIFECYCLE_STATUS = ["draft", "active", "archived", "retired"] as const;
export type ProductLifecycleStatus = (typeof PRODUCT_LIFECYCLE_STATUS)[number];

// 150: Master Product Data Sanitization Rules
export { sanitizeProductForPublic };

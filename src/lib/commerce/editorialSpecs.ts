import type { Product } from "@/types/commerce";

export interface EditorialSpecs {
  fabric: string;
  cut: string;
  weight?: string;
  fullNote: string;
}

/**
 * Derives luxury editorial specifications (materiality, fabrication, silhouette)
 * from product metadata or descriptions for noise-free Direction 03 presentation.
 */
export function getEditorialSpecs(product: Product): EditorialSpecs {
  const desc = product.publicDescription || "";

  // 1. Extract GSM weight if specified
  const gsmMatch = desc.match(/(\d{3})\s*GSM/i);
  const weight = gsmMatch ? `${gsmMatch[1]} GSM` : undefined;

  // 2. Derive fabric note
  let fabric = weight ? `${weight} Cotton` : "Premium Cotton";
  if (/acid-washed|acid wash/i.test(desc)) {
    fabric = weight ? `${weight} Acid Wash` : "Acid-Washed Jersey";
  } else if (/combed cotton/i.test(desc)) {
    fabric = weight ? `${weight} Combed Cotton` : "Combed Jersey";
  } else if (/ring-spun/i.test(desc)) {
    fabric = weight ? `${weight} Ring-Spun Cotton` : "Ring-Spun Cotton";
  } else if (/mercerized/i.test(desc)) {
    fabric = "Mercerized Tech Cotton";
  } else if (/jacquard/i.test(desc)) {
    fabric = "Knitted Jacquard Yarn";
  } else if (/denim/i.test(desc) || product.category === "denim") {
    fabric = "14oz Selvedge Denim";
  } else if (/fleece/i.test(desc) || /hoodie|sweat/i.test(product.publicName)) {
    fabric = weight ? `${weight} French Terry` : "450GSM French Terry";
  } else if (/satin/i.test(desc)) {
    fabric = "Tech-Satin Weave";
  } else if (/knit/i.test(product.category)) {
    fabric = "Fine Gauge Knit";
  }

  // 3. Derive silhouette cut
  let cut = "Standard Cut";
  if (/boxy/i.test(desc) || product.tags?.includes("boxy")) {
    cut = "Boxy Fit";
  } else if (/relaxed/i.test(desc) || product.tags?.includes("relaxed")) {
    cut = "Relaxed Silhouette";
  } else if (/oversized/i.test(desc) || product.tags?.includes("oversized")) {
    cut = "Oversized Fit";
  } else if (/deconstructed/i.test(desc)) {
    cut = "Deconstructed Cut";
  } else if (/pleated|wide-leg/i.test(desc)) {
    cut = "Wide-Leg Cut";
  }

  return {
    fabric,
    cut,
    weight,
    fullNote: `${fabric} · ${cut}`,
  };
}

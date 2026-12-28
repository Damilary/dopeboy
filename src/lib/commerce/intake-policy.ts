/** Pure review policy. It never publishes, reserves stock or confirms a sale. */
export type IntakeRecord = {
  fixture_only?: boolean;
  product: { id: string; brand_claim?: string | null; claims_verified?: boolean };
  variants: { id: string; product_id: string; quantity: number | null; availability_confirmed: boolean }[];
  vendor: { terms_approved: boolean };
  offer: { product_id: string; variant_ids: string[]; retail_minor: number | null; currency: string;
    unit: string; price_approved: boolean; price_conflict: boolean; availability_observed_at: string | null;
    availability_valid_until: string | null };
  media: { rights_verified: boolean };
  delivery: { route_verified: boolean; promise_authorized: boolean };
  returns: { framework_approved: boolean };
};
export function evaluateIntake(record: IntakeRecord, selection: { variantId: string; quantity: number }, asOf: string) {
  if (!record || !record.product || !record.offer || !Array.isArray(record.variants)) throw new Error("Invalid normalized intake");
  const now = Date.parse(asOf);
  if (!Number.isFinite(now) || !Number.isSafeInteger(selection.quantity) || selection.quantity <= 0) throw new Error("Invalid selection or clock");
  const globalBlockers: string[] = [];
  if (!record.product.id || record.offer.product_id !== record.product.id) globalBlockers.push("product_identity");
  if (record.vendor?.terms_approved !== true) globalBlockers.push("vendor_terms");
  if (!Number.isSafeInteger(record.offer.retail_minor) || (record.offer.retail_minor ?? 0) <= 0 || record.offer.price_approved !== true) globalBlockers.push("price_authority");
  if (!/^[A-Z]{3}$/.test(record.offer.currency) || record.offer.unit !== "minor") globalBlockers.push("currency_units");
  if (record.offer.price_conflict !== false) globalBlockers.push("price_conflict");
  if (record.delivery?.route_verified !== true || record.delivery?.promise_authorized !== true) globalBlockers.push("delivery");
  if (record.returns?.framework_approved !== true) globalBlockers.push("returns");
  const observed = Date.parse(record.offer.availability_observed_at ?? "");
  const expiry = Date.parse(record.offer.availability_valid_until ?? "");
  const fresh = Number.isFinite(observed) && Number.isFinite(expiry) && observed <= now && now < expiry && observed < expiry;
  const variantBlockers = (id: string, quantity: number) => {
    const matches = record.variants.filter(v => v.id === id);
    const v = matches.length === 1 ? matches[0] : undefined;
    if (!v || v.product_id !== record.product.id || !record.offer.variant_ids.includes(id)) return ["variant_identity"];
    if (v.availability_confirmed !== true || !Number.isSafeInteger(v.quantity) || (v.quantity ?? 0) < quantity) return ["availability"];
    return fresh ? [] : ["availability_freshness"];
  };
  const useRestrictions: string[] = [];
  if (record.media?.rights_verified !== true) useRestrictions.push("withhold_media");
  if (record.product.brand_claim && record.product.claims_verified !== true) useRestrictions.push("omit_claim");
  const blockers = [...globalBlockers, ...variantBlockers(selection.variantId, selection.quantity)];
  return {
    candidateIntake: "ACCEPT_FOR_REVIEW" as const,
    selectedVariantId: selection.variantId,
    commitmentBlockers: blockers,
    useRestrictions,
    readyForHumanReview: blockers.length === 0,
    variantReadiness: record.variants.map(v => ({ variantId: v.id, blockers: [...globalBlockers, ...variantBlockers(v.id, 1)] })),
    catalogueVisibility: "SEPARATE_ELIGIBILITY_AND_PUBLICATION_GATE" as const,
    requiresHumanConfirmation: true as const,
    realCommitmentAuthorized: false as const,
    syntheticOnly: record.fixture_only === true,
  };
}

import "server-only";
import type { VendorMetadata } from "@/types/commerce";

/**
 * Seed-only commercial metadata. Never import this module from a client
 * component, public route, or public catalogue helper.
 */
export const INTERNAL_PRODUCT_METADATA: Readonly<Record<string, VendorMetadata>> = {
  "prod-1": {
    vendorId: "v-alpha",
    vendorCost: 10000,
    margin: 15000,
  },
};

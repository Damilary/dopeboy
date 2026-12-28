export interface CurrencyFormatOptions {
  currency?: "NGN" | "USD";
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

/**
 * Format a monetary amount into a clean currency string.
 * Primary currency is NGN (₦), formatted using standard Nigerian locale conventions.
 * Invariant: Guarantees zero floating point drift by rounding to the nearest integer for zero-fraction displays.
 */
export function formatCurrency(amount: number, options: CurrencyFormatOptions = {}): string {
  const currency = options.currency || "NGN";
  const minDigits = options.minimumFractionDigits ?? 0;
  const maxDigits = options.maximumFractionDigits ?? 0;

  if (currency === "NGN") {
    // Invariant: NGN amounts in catalog are integer Naira
    const rounded = maxDigits === 0 ? Math.round(amount) : amount;
    const formattedNumber = rounded.toLocaleString("en-NG", {
      minimumFractionDigits: minDigits,
      maximumFractionDigits: maxDigits,
    });
    return `₦${formattedNumber}`;
  }

  const formattedNumber = amount.toLocaleString("en-US", {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  });
  return `$${formattedNumber}`;
}

/**
 * Convert kobo (minor currency unit) to whole Naira.
 * 100 kobo = 1 NGN.
 */
export function koboToNaira(kobo: number): number {
  return Math.round(kobo) / 100;
}

/**
 * Convert whole Naira to kobo (integer minor unit).
 */
export function nairaToKobo(naira: number): number {
  return Math.round(naira * 100);
}

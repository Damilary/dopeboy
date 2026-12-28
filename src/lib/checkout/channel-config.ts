import "server-only";
import { isIP } from "node:net";
import { isPaystackCallbackUrl } from "@/lib/payments/paystack-transport";

function testReturnUrl(origin: string | undefined) {
  if (!origin) return undefined;
  try {
    const url = new URL(origin);
    if (url.origin !== origin || !isPaystackCallbackUrl(url, "test")
      || /(?:^|\.)shipsmart\.ai\.?$/i.test(url.hostname)) return undefined;
    return new URL("/checkout/channels", url).href;
  } catch { return undefined; }
}

function productOrigin(origin: string | undefined) {
  if (!origin) return undefined;
  try {
    const url = new URL(origin);
    const host = url.hostname.toLowerCase();
    if (url.origin !== origin || url.protocol !== "https:" || url.port || !host.includes(".") ||
      isIP(host) || host.endsWith(".") || /(?:^|\.)(localhost|local|internal|shipsmart\.ai)$/.test(host)) return undefined;
    return url.origin;
  } catch { return undefined; }
}

export function checkoutChannelConfig() {
  const store = process.env.CHECKOUT_TEST_STORE;
  if ((process.env.NODE_ENV !== "development" && process.env.NODE_ENV !== "test")
    || (store !== "dopeboy" && store !== "altri")) return null;
  const configuredNumber = process.env.DCC_TEST_WHATSAPP_NUMBER
    ?? (store === "altri" ? process.env.ALTRI_WHATSAPP_NUMBER : process.env.DOPEBOY_WHATSAPP_NUMBER);
  const operatorKey = process.env.CHECKOUT_TEST_OPERATOR_KEY;
  const secret = process.env.PAYSTACK_CRESTORA_VENTURES_TEST_SECRET_KEY ?? "";
  const callbackUrl = testReturnUrl(store === "altri"
    ? process.env.ALTRI_PAYSTACK_TEST_RETURN_ORIGIN
    : process.env.DOPEBOY_PAYSTACK_TEST_RETURN_ORIGIN);
  return {
    store,
    whatsappProductOrigin: productOrigin(store === "altri"
      ? process.env.ALTRI_WHATSAPP_PRODUCT_ORIGIN : process.env.DOPEBOY_WHATSAPP_PRODUCT_ORIGIN),
    operatorKey: operatorKey && operatorKey.length >= 32 ? operatorKey : undefined,
    whatsappNumber: /^[1-9][0-9]{7,14}$/.test(configuredNumber ?? "") ? configuredNumber : undefined,
    paystack: callbackUrl && /^sk_test_[A-Za-z0-9]+$/.test(secret)
      ? { secret, callbackUrl } : undefined,
  };
}

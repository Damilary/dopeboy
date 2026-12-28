"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart/cartStore";

type Channel = "whatsapp" | "paystack";
type RequestState = { owner: string; intent: string; channel: Channel };
type Receipt = {
  reference: string; channel: Channel; amount: number;
  checkout: string | null; whatsapp: string | null; paymentStatus?: string;
  quote?: { id: string; delivery: string; deliveryMinor: number; terms: string; acceptedAt: string | null } | null;
  order?: { id: string; totalMinor: number; bookedAt: string; paidAt: string | null } | null;
};

const endpoint = "/api/checkout/channels";
const storageKey = "matrix-test-checkout-request";

export default function CheckoutChannels() {
  const { items } = useCart();
  const [config, setConfig] = useState<{ store: string; paystack: boolean; operator: boolean } | null>();
  const [saved, setSaved] = useState<RequestState | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal })
      .then(async response => setConfig(response.ok ? await response.json() : null))
      .catch(() => { if (!controller.signal.aborted) setConfig(null); });
    try {
      const previous = sessionStorage.getItem(storageKey);
      if (previous) setSaved(JSON.parse(previous));
    } catch { setError("This browser could not restore the test request."); }
    return () => controller.abort();
  }, []);

  async function send(channel: Channel, recover = false) {
    setBusy(true);
    setError("");
    try {
      const state = saved ?? { owner: crypto.randomUUID(), intent: crypto.randomUUID(), channel };
      if (!saved) {
        sessionStorage.setItem(storageKey, JSON.stringify(state));
        setSaved(state);
      }
      const headers = { "Content-Type": "application/json", "x-checkout-recovery": state.owner };
      const response = await fetch(recover
        ? endpoint + "?intent=" + encodeURIComponent(state.intent) + (state.channel === "paystack" ? "&verify=1" : "")
        : endpoint, recover ? { headers } : {
        method: "POST", headers,
        body: JSON.stringify({
          channel: state.channel, intent: state.intent,
          lines: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
        }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Request unavailable."); return; }
      setReceipt(data);
    } catch { setError("Could not reach checkout. Retry the saved request."); }
    finally { setBusy(false); }
  }

  async function acceptQuote(quoteId: string) {
    if (!saved) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, { method: "POST",
        headers: { "Content-Type": "application/json", "x-checkout-recovery": saved.owner },
        body: JSON.stringify({ action: "accept_quote", intent: saved.intent, quoteId }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Could not accept the quote."); return; }
      setReceipt(data);
    } catch { setError("Could not reach checkout. Recover the request and try again."); }
    finally { setBusy(false); }
  }

  return (
    <main className="mx-auto max-w-lg space-y-4 px-6 py-24">
      <Link href="/checkout" className="underline">Back to checkout</Link>
      <h1 className="text-2xl font-semibold">Checkout test</h1>
      {config === undefined && <p role="status">Checking availability…</p>}
      {config === null && <p>Checkout testing is unavailable.</p>}
      {config && (
        <>
          <p>{config.store === "altri" ? "ALTRI" : "Dopeboy"} test checkout. Test items and test payments only.</p>
          {config.operator && <Link href="/checkout/channels/operator" className="underline">Review a test request</Link>}
          {!saved && items.length === 0 && <p>Add an item to your bag to begin.</p>}
          {!saved && items.length > 0 && (
            <div className="flex flex-wrap gap-3">
              <button disabled={busy} onClick={() => void send("whatsapp")}>Order via WhatsApp</button>
              {config.paystack && <button disabled={busy} onClick={() => void send("paystack")}>Start Paystack test payment</button>}
            </div>
          )}
          {saved && (
            <div className="flex flex-wrap gap-3">
              <button disabled={busy} onClick={() => void send(saved.channel, true)}>
                {saved.channel === "paystack" ? "Check test payment" : "Recover request"}
              </button>
              {!receipt && items.length > 0 && (
                <button disabled={busy} onClick={() => void send(saved.channel)}>Retry same request</button>
              )}
              <button disabled={busy} onClick={() => {
                try {
                  sessionStorage.removeItem(storageKey);
                  setSaved(null);
                  setReceipt(null);
                  setError("");
                } catch { setError("Could not reset the request in this browser."); }
              }}>Start another request</button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          {receipt && (
            <section aria-label="Request result" className="space-y-2">
              <p>Saved reference: {receipt.reference}</p>
              {receipt.channel === "whatsapp" ? (
                <>
                  {receipt.whatsapp ? <>
                    <a href={receipt.whatsapp} target="_blank" rel="noreferrer" className="underline">Open WhatsApp</a>
                    <p>Review the prefilled message in WhatsApp, then tap Send.</p>
                  </>
                    : <p>Request saved. The WhatsApp destination is awaiting configuration.</p>}
                  {receipt.quote ? (
                    <section aria-label="Issued quote" className="space-y-2">
                      <p>Items: ₦{(receipt.amount / 100).toFixed(2)}</p>
                      <p>Delivery: ₦{(receipt.quote.deliveryMinor / 100).toFixed(2)} · {receipt.quote.delivery}</p>
                      <p>Total: ₦{((receipt.amount + receipt.quote.deliveryMinor) / 100).toFixed(2)}</p>
                      <p className="whitespace-pre-wrap">{receipt.quote.terms}</p>
                      {receipt.order ? <p role="status">Test order {receipt.order.id} booked. {receipt.order.paidAt ? "Test payment verified." : "Awaiting test payment."}</p>
                        : <button disabled={busy} onClick={() => void acceptQuote(receipt.quote!.id)}>Accept quote and book test order</button>}
                    </section>
                  ) : <p>Waiting for the operator’s quote. Recover your request to check again.</p>}
                </>
              ) : (
                <>
                  <p>Requested total: ₦{(receipt.amount / 100).toFixed(2)}. Review the final charge shown by Paystack.</p>
                  {receipt.checkout && receipt.paymentStatus !== "verified_success" && (
                    <a href={receipt.checkout} rel="noreferrer" className="underline">Open Paystack test checkout</a>
                  )}
                  <p role="status">{receipt.paymentStatus === "verified_success" ? "Test payment verified."
                    : receipt.paymentStatus === "verified_failure" ? "No successful test payment was recorded."
                    : receipt.paymentStatus ? "Test result: " + receipt.paymentStatus
                    : receipt.checkout ? "Awaiting test payment." : "Checkout link unavailable. Check the test payment status."}</p>
                </>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}

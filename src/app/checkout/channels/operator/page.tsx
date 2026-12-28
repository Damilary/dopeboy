"use client";

import Link from "next/link";
import { useState } from "react";

type RequestDetails = {
  reference: string; amount: number;
  lines: { productId: string; variantId: string; quantity: number }[];
  quote: { id: string; acceptedAt: string | null } | null;
};
const endpoint = "/api/checkout/channels";

export default function TestOperatorPage() {
  const [key, setKey] = useState("");
  const [reference, setReference] = useState("");
  const [request, setRequest] = useState<RequestDetails | null>(null);
  const [delivery, setDelivery] = useState("");
  const [terms, setTerms] = useState("");
  const [cost, setCost] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(issue: boolean) {
    setBusy(true);
    setError("");
    try {
      const headers = { "x-checkout-test-operator": key, "Content-Type": "application/json" };
      const response = issue && request
        ? await fetch(endpoint, {
          method: "POST", headers,
          body: JSON.stringify({ action: "issue_quote", reference: request.reference,
            offer: { delivery, terms, deliveryMinor: Math.round(Number(cost) * 100) } }),
        })
        : await fetch(endpoint + "?operatorRequest=" + encodeURIComponent(reference.trim()), { headers });
      const result = await response.json();
      if (!response.ok) { setError(result.error); return; }
      setRequest(result);
    } catch { setError("Could not reach test checkout."); }
    finally { setBusy(false); }
  }

  return (
    <main className="mx-auto max-w-lg space-y-4 px-6 py-24">
      <Link href="/checkout/channels" className="underline">Back to test checkout</Link>
      <h1 className="text-2xl font-semibold">Review a test request</h1>
      <form className="space-y-3" onSubmit={event => { event.preventDefault(); void submit(false); }}>
        <label className="block">Operator key <input className="block w-full border p-2" type="password" required value={key} onChange={event => { setKey(event.target.value); setRequest(null); }} /></label>
        <label className="block">Request reference <input className="block w-full border p-2" required value={reference} onChange={event => { setReference(event.target.value); setRequest(null); }} /></label>
        <button className="underline" disabled={busy}>Load request</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {request && (
        <section className="space-y-3">
          <p>Item subtotal: ₦{(request.amount / 100).toFixed(2)}</p>
          <ul>{request.lines.map(line => <li key={line.variantId}>{line.productId} / {line.variantId} × {line.quantity}</li>)}</ul>
          {request.quote ? <p>{request.quote.acceptedAt ? "Customer accepted the quote." : "Quote issued. Waiting for customer acceptance."}</p>
            : <form className="space-y-3" onSubmit={event => { event.preventDefault(); void submit(true); }}>
              <label className="block">Delivery details <input className="block w-full border p-2" required maxLength={500} value={delivery} onChange={event => setDelivery(event.target.value)} /></label>
              <label className="block">Delivery cost (NGN) <input className="block w-full border p-2" type="number" min="0" step="0.01" required value={cost} onChange={event => setCost(event.target.value)} /></label>
              <label className="block">Quote terms <textarea className="block w-full border p-2" required maxLength={2000} value={terms} onChange={event => setTerms(event.target.value)} /></label>
              <label className="block"><input type="checkbox" required /> I reviewed availability, pricing, delivery, and terms.</label>
              <button className="underline" disabled={busy}>Approve and issue test quote</button>
            </form>}
        </section>
      )}
    </main>
  );
}

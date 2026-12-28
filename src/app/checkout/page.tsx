"use client";
import Image from "next/image";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, AlertCircle, Check } from "lucide-react";
import { useCart } from "@/lib/cart/cartStore";
import { PublicError, toPublicErrorMessage } from "@/lib/errors/public-error";
import { isMockPaymentResponse } from "@/lib/payments/mock-payment";
import { cn } from "@/lib/utils";

const NIGERIA_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT",
  "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi",
  "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo",
  "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"
];

type DeliveryOption = { id: string; label: string; duration: string; price: number };

type OrderCreationResponse =
  | { success: true; data: { id: string } }
  | { success: false; error?: { message?: string } };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isOrderCreationResponse(value: unknown): value is OrderCreationResponse {
  if (!isRecord(value) || typeof value.success !== "boolean") {
    return false;
  }

  if (value.success) {
    return isRecord(value.data) && typeof value.data.id === "string";
  }

  return value.error === undefined || isRecord(value.error);
}

function getDeliveryOptions(state: string): DeliveryOption[] {
  const isLagos = state.trim().toLowerCase() === "lagos";
  return [
    {
      id: "standard",
      label: "Standard delivery scenario",
      duration: isLagos ? "1-2 days (Lagos)" : "3-5 days (Nationwide)",
      price: isLagos ? 2500 : 4500,
    },
    {
      id: "express",
      label: "Express delivery scenario",
      duration: isLagos ? "Same-day priority (Lagos)" : "1-2 days priority (Nationwide)",
      price: isLagos ? 5000 : 8500,
    },
  ];
}

function formatNGN(amount: number) {
  return `₦${amount.toLocaleString("en-NG")}`;
}

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const router = useRouter();

  // Accordion state (1 = Contact, 2 = Shipping, 3 = Delivery, 4 = Payment)
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const [form, setForm] = useState({
    name: "", email: "", phone: "",
    address: "", address2: "", city: "", state: "Lagos", postal: "",
  });
  const deliveryOptions = getDeliveryOptions(form.state);
  const [deliveryTier, setDeliveryTier] = useState<"standard" | "express">("standard");
  const selectedDelivery = deliveryOptions.find((d) => d.id === deliveryTier) || deliveryOptions[0];
  const [loading, setLoading] = useState(false);
  const [checkoutAvailable, setCheckoutAvailable] = useState<boolean | null>(null);
  const [checkoutChannelsAvailable, setCheckoutChannelsAvailable] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [cartId] = useState(() =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `cart-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`
  );

  useEffect(() => {
    if (items.length === 0) return;

    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return false;
        const payload: unknown = await response.json();
        if (active && isRecord(payload) && isRecord(payload.commerce)) {
          setCheckoutChannelsAvailable(payload.commerce.testChannelsAvailable === true);
        }
        return isRecord(payload)
          && isRecord(payload.commerce)
          && payload.commerce.checkoutAvailable === true;
      })
      .then((available) => {
        if (active) setCheckoutAvailable(available);
      })
      .catch(() => {
        if (active) setCheckoutAvailable(false);
      });

    return () => {
      active = false;
    };
  }, [items.length]);

  const total = subtotal + selectedDelivery.price;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const inputClass = "w-full border border-neutral-200 bg-white px-3.5 py-3 text-[14px] rounded-[4px] placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 transition-all";
  const btnClass = "bg-neutral-900 text-white px-8 py-3.5 text-[11px] font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-neutral-900";

  const syncCartToServer = async (targetCartId: string) => {
    await fetch(`/api/cart?clear=true&cartId=${targetCartId}`, { method: "DELETE" });
    for (const item of items) {
      await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cartId: targetCartId,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        }),
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 4) return;
    setError("");
    setLoading(true);

    try {
      let currentOrderId = orderId;

      if (!currentOrderId) {
        await syncCartToServer(cartId);
        const orderRes = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cartId,
            customer: {
              email: form.email,
              firstName: form.name.split(" ")[0] || "",
              lastName: form.name.split(" ").slice(1).join(" ") || "",
              phone: form.phone,
            },
            shippingAddress: {
              address: form.address + (form.address2 ? ", " + form.address2 : ""),
              city: form.city,
              state: form.state,
              postalCode: form.postal || "",
            },
            shippingTier: deliveryTier,
          }),
        });

        const orderData: unknown = await orderRes.json();
        if (!orderRes.ok || !isOrderCreationResponse(orderData) || !orderData.success) {
          throw new PublicError("The simulated order could not be created. Please try again.");
        }
        currentOrderId = orderData.data.id;
        setOrderId(currentOrderId);
      }

      const scenario = attempts === 0 ? "failed" : "success";

      const res = await fetch("/api/payments/paystack/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: currentOrderId,
          amount: total * 100,
          email: form.email,
          scenario,
        }),
      });

      const data: unknown = await res.json();
      setAttempts((prev) => prev + 1);

      if (!isMockPaymentResponse(data)) {
        throw new PublicError("The payment simulator returned an invalid response. Please try again.");
      }

      if (data.status === "error") {
        throw new PublicError(data.error);
      }

      if (res.ok && data.status === "success") {
        setIsSuccess(true);
        clearCart();
        router.push(`/order-confirmation?ref=${data.reference}&name=${encodeURIComponent(form.name)}&total=${total}`);
      } else if (data.status === "failed") {
        setError(data.message ?? "Payment failed. Please try again.");
        setLoading(false);
      } else {
        throw new PublicError("The payment simulator could not confirm the result. Please try again.");
      }
    } catch (error: unknown) {
      setError(toPublicErrorMessage(error, "The local checkout simulation could not be completed. Please try again."));
      setLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 px-4">
        <div className="w-8 h-8 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium uppercase tracking-widest text-neutral-500">Recording Simulation...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold uppercase tracking-widest mb-4">Your Bag is Empty</h1>
        <p className="text-neutral-500 mb-8">Add some items before checking out.</p>
        <Link href="/shop" className="bg-neutral-900 text-white px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-neutral-700 transition-colors">
          Continue Shopping
        </Link>
      </div>
    );
  }

  if (checkoutAvailable !== true) {
    const checking = checkoutAvailable === null;
    return (
      <section aria-labelledby="checkout-availability-title" className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        {checkoutChannelsAvailable && <Link href="/checkout/channels" className="mb-4 underline">Open test checkout</Link>}
        <h1 id="checkout-availability-title" className="text-2xl font-bold uppercase tracking-widest mb-4">
          {checking ? "Checking Checkout Availability" : "Checkout Unavailable"}
        </h1>
        <p className="max-w-lg text-neutral-600 mb-8" role={checking ? "status" : "alert"}>
          {checking
            ? "Verifying that a payment method is enabled before collecting checkout details."
            : "No verified payment method is enabled here. No order has been created. Please return when checkout is available."}
        </p>
        <Link href="/shop" className="bg-neutral-900 text-white px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-neutral-700 transition-colors">
          Continue Shopping
        </Link>
      </section>
    );
  }

  const renderStepHeader = (stepNum: 1 | 2 | 3 | 4, title: string) => {
    const isDone = step > stepNum;
    const isOpen = step === stepNum;
    const isPending = step < stepNum;

    return (
      <div className={cn("flex items-center justify-between p-5 md:p-6", isOpen ? "border-b border-neutral-200 bg-neutral-50/50" : "")}>
        <h2 className={cn("text-xs font-bold uppercase tracking-widest flex items-center gap-3", isPending && "text-neutral-400")}>
          <span className={cn("w-6 h-6 rounded-full text-[10px] flex items-center justify-center", 
            isDone ? "bg-emerald-600 text-white" : isOpen ? "bg-neutral-900 text-white" : "bg-neutral-200 text-neutral-500"
          )}>
            {isDone ? <Check className="w-3.5 h-3.5" /> : stepNum}
          </span>
          {title}
        </h2>
        {isDone && !isOpen && (
          <button onClick={() => setStep(stepNum)} type="button" className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 hover:text-neutral-900">
            Edit
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-neutral-50 selection:bg-neutral-200">
      <header className="border-b border-neutral-200 bg-white py-5">
        <div className="container mx-auto px-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold tracking-tighter uppercase">DOPEBOY</Link>
          <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-neutral-500">
            {checkoutChannelsAvailable && <Link href="/checkout/channels" className="underline">Open test checkout</Link>}
            <Lock className="w-3.5 h-3.5" /> Checkout Simulation
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 md:py-12 flex-1 flex flex-col md:flex-row gap-8 lg:gap-12 max-w-6xl">
        {/* ── Left: Accordion ── */}
        <div className="flex-1 max-w-2xl">
          <p className="mb-6 border border-amber-200 bg-amber-50 p-4 text-xs font-medium leading-relaxed text-amber-900 uppercase tracking-wider" role="note">
            Test Mode: No real payment, order, delivery, or confirmation will be processed.
          </p>

          <div className="flex flex-col gap-4">
            {/* Step 1: Contact */}
            <div className={cn("border border-neutral-200 bg-white rounded-none transition-colors", step === 1 ? "shadow-sm border-neutral-300" : "")}>
              {renderStepHeader(1, "Contact Information")}
              
              {step === 1 && (
                <div className="p-5 md:p-6">
                  <form onSubmit={(e) => { e.preventDefault(); setStep(2); }} className="grid grid-cols-1 gap-4">
                    <input required name="name" value={form.name} onChange={handleChange} placeholder="Full Name" className={inputClass} />
                    <input required type="email" name="email" value={form.email} onChange={handleChange} placeholder="Email Address" className={inputClass} />
                    <input required type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="Phone Number" className={inputClass} />
                    <button type="submit" className={btnClass}>Continue to Shipping</button>
                  </form>
                </div>
              )}
              {step > 1 && (
                <div className="px-5 md:px-6 pb-5 md:pb-6 pt-1 text-sm text-neutral-600">
                  <p>{form.name} ({form.email})</p>
                  <p>{form.phone}</p>
                </div>
              )}
            </div>

            {/* Step 2: Shipping */}
            <div className={cn("border border-neutral-200 bg-white rounded-none transition-colors", step === 2 ? "shadow-sm border-neutral-300" : "")}>
              {renderStepHeader(2, "Shipping Address")}
              
              {step === 2 && (
                <div className="p-5 md:p-6">
                  <form onSubmit={(e) => { e.preventDefault(); setStep(3); }} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input required name="address" value={form.address} onChange={handleChange} placeholder="Address Line 1" className={`${inputClass} md:col-span-2`} />
                    <input name="address2" value={form.address2} onChange={handleChange} placeholder="Apartment, suite (optional)" className={`${inputClass} md:col-span-2`} />
                    <input required name="city" value={form.city} onChange={handleChange} placeholder="City / Town" className={inputClass} />
                    <select required name="state" value={form.state} onChange={handleChange} className={inputClass}>
                      {NIGERIA_STATES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <input name="postal" value={form.postal} onChange={handleChange} placeholder="Postal Code (optional)" className={inputClass} />
                    <div className="md:col-span-2 mt-2">
                      <button type="submit" className={btnClass}>Continue to Delivery</button>
                    </div>
                  </form>
                </div>
              )}
              {step > 2 && (
                <div className="px-5 md:px-6 pb-5 md:pb-6 pt-1 text-sm text-neutral-600">
                  <p>{form.address}{form.address2 ? `, ${form.address2}` : ""}</p>
                  <p>{form.city}, {form.state} {form.postal}</p>
                </div>
              )}
            </div>

            {/* Step 3: Delivery */}
            <div className={cn("border border-neutral-200 bg-white rounded-none transition-colors", step === 3 ? "shadow-sm border-neutral-300" : "")}>
              {renderStepHeader(3, "Delivery Method")}
              
              {step === 3 && (
                <div className="p-5 md:p-6">
                  <form onSubmit={(e) => { e.preventDefault(); setStep(4); }} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3">
                      {deliveryOptions.map((opt) => (
                        <label key={opt.id} className={cn("flex items-center justify-between p-4 border cursor-pointer transition-all", deliveryTier === opt.id ? "border-neutral-900 bg-neutral-50 shadow-sm" : "border-neutral-200 bg-white hover:border-neutral-400")}>
                          <div className="flex items-center gap-4">
                            <input type="radio" name="delivery" value={opt.id} checked={deliveryTier === opt.id} onChange={() => setDeliveryTier(opt.id as "standard" | "express")} className="sr-only" />
                            <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", deliveryTier === opt.id ? "border-neutral-900" : "border-neutral-300")}>
                              {deliveryTier === opt.id && <div className="w-2 h-2 rounded-full bg-neutral-900" />}
                            </div>
                            <div>
                              <p className="text-sm font-bold">{opt.label}</p>
                              <p className="text-[11px] text-neutral-500 uppercase tracking-widest mt-0.5">{opt.duration}</p>
                            </div>
                          </div>
                          <span className="text-sm font-bold">{formatNGN(opt.price)}</span>
                        </label>
                      ))}
                    </div>
                    <button type="submit" className={btnClass}>Continue to Payment</button>
                  </form>
                </div>
              )}
              {step > 3 && (
                <div className="px-5 md:px-6 pb-5 md:pb-6 pt-1 text-sm text-neutral-600">
                  <p className="font-medium">{selectedDelivery.label} — {formatNGN(selectedDelivery.price)}</p>
                </div>
              )}
            </div>

            {/* Step 4: Payment */}
            <div className={cn("border border-neutral-200 bg-white rounded-none transition-colors", step === 4 ? "shadow-sm border-neutral-300" : "")}>
              {renderStepHeader(4, "Payment")}
              
              {step === 4 && (
                <div className="p-5 md:p-6">
                  <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="bg-neutral-50 p-5 border border-neutral-200">
                      <p className="mb-2 text-sm font-bold">Local Payment Simulator</p>
                      <p className="text-xs text-neutral-500 leading-relaxed">
                        First attempt will decline to test the UI flow. Second attempt will succeed and redirect to order confirmation.
                      </p>
                    </div>

                    {error && (
                      <div role="alert" className="flex items-start gap-3 text-red-600 bg-red-50 border border-red-200 p-4 text-sm font-medium">
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{error}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-neutral-900 text-white h-14 text-xs font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors disabled:opacity-60 flex items-center justify-center gap-3 mt-2 focus-visible:outline-none"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          Complete Simulated Payment — {formatNGN(total)}
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Right: Order Summary ── */}
        <aside className="w-full md:w-80 lg:w-[400px] shrink-0">
          <div className="bg-white border border-neutral-200 p-6 md:p-8 sticky top-8">
            <h2 className="text-xs font-bold uppercase tracking-widest mb-6">Order Summary</h2>

            <div className="flex flex-col gap-5 mb-6 max-h-[400px] overflow-y-auto pr-2 no-scrollbar">
              {items.map((item) => {
                const price = item.variant.price ?? item.product.retailPrice;
                const img = item.product.images[0];
                return (
                  <div key={item.id} className="flex gap-4">
                    <div className="relative w-20 h-24 bg-neutral-100 shrink-0">
                      {img && <Image unoptimized width={1000} height={1000} src={img.url} alt={img.altText} className="w-full h-full object-cover" />}
                      <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-neutral-900 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="flex flex-col justify-between flex-1 py-1">
                      <div>
                        <h4 className="text-sm font-bold uppercase leading-tight line-clamp-2">{item.product.publicName}</h4>
                        <p className="text-[11px] font-mono text-neutral-500 mt-1 uppercase tracking-wider">
                          {item.variant.options.color} / {item.variant.options.size}
                        </p>
                      </div>
                      <p className="text-sm font-bold">{formatNGN(price * item.quantity)}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-neutral-200 pt-5 space-y-3 text-[13px] text-neutral-600 mb-5">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-medium text-neutral-900">{formatNGN(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping ({selectedDelivery.label})</span>
                <span className="font-medium text-neutral-900">{formatNGN(selectedDelivery.price)}</span>
              </div>
            </div>
            
            <div className="border-t border-neutral-900 pt-5 flex justify-between font-bold items-center">
              <span className="uppercase tracking-widest text-xs">Total</span>
              <span className="text-xl">{formatNGN(total)}</span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

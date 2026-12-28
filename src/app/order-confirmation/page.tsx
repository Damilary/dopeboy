"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, XCircle, Printer, Clock, PackageCheck, Truck, Home } from "lucide-react";
import { Suspense } from "react";

const ORDER_TIMELINE_STEPS = [
  { id: "placed", label: "Order Placed", desc: "Order details recorded locally", icon: CheckCircle2, state: "completed" },
  { id: "paid", label: "Simulated Payment", desc: "Mock Paystack callback verified", icon: PackageCheck, state: "completed" },
  { id: "processing", label: "In Preparation", desc: "Warehouse queue simulation", icon: Clock, state: "current" },
  { id: "dispatched", label: "Dispatched", desc: "Local transit handoff", icon: Truck, state: "upcoming" },
  { id: "delivered", label: "Delivered", desc: "Customer handover destination", icon: Home, state: "upcoming" },
];

function OrderConfirmationContent() {
  const params = useSearchParams();
  const ref = params.get("ref") || params.get("reference");
  const name = params.get("name") ?? "Customer";
  const total = params.get("total");
  const status = params.get("status");

  const isFailure = status === "failed" || !ref;

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  if (isFailure) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center py-16">
        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-6 shadow-sm border border-red-100">
          <XCircle className="w-8 h-8 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold tracking-[0.2em] uppercase mb-3">Simulation Unsuccessful</h1>
        <p className="text-neutral-500 max-w-sm mb-2">
          The local payment-response simulation did not complete. No real payment was attempted.
        </p>
        {params.get("reason") && (
          <p className="text-sm text-red-500 mb-8">{params.get("reason")}</p>
        )}
        <div className="flex flex-col sm:flex-row justify-center gap-4 mt-4 w-full max-w-md mx-auto">
          <Link
            href="/checkout"
            className="flex-1 bg-neutral-900 text-white h-14 rounded-[12px] flex items-center justify-center text-[11px] md:text-xs font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors"
          >
            Try Again
          </Link>
          <Link
            href="/shop"
            className="flex-1 border border-neutral-200 h-14 rounded-[12px] flex items-center justify-center text-[11px] md:text-xs font-bold uppercase tracking-widest hover:border-neutral-900 transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center print:py-4 print:px-2">
      {/* Success icon */}
      <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-6 shadow-sm border border-green-100 print:hidden">
        <CheckCircle2 className="w-10 h-10 text-green-500" />
      </div>

      <p className="text-[10px] font-bold tracking-[0.3em] uppercase text-neutral-400 mb-2 print:text-neutral-600">
        Simulation Recorded
      </p>
      <h1 className="text-2xl md:text-3xl font-bold tracking-[0.2em] uppercase mb-3 text-neutral-900">
        Thank You{name ? `, ${name.split(" ")[0]}` : ""}!
      </h1>
      <p className="text-neutral-500 mb-8 leading-relaxed print:hidden">
        The local checkout scenario completed. This is not a real order, and no payment, email, fulfilment, delivery, or tracking action will occur.
      </p>

      {/* Printable Receipt Card (Item 088) */}
      <div
        id="order-receipt-card"
        className="bg-white rounded-[16px] border border-neutral-200 p-6 md:p-8 mb-8 text-left shadow-[0_8px_24px_rgba(0,0,0,0.03)] print:border print:border-black print:shadow-none"
      >
        <div className="flex justify-between items-start border-b border-neutral-100 pb-4 mb-4">
          <div>
            <h2 className="text-sm font-bold tracking-widest uppercase text-neutral-900">DOPEBOY STORE RECEIPT</h2>
            <p className="text-[11px] text-neutral-400">Simulation Mode · Crestora Ventures</p>
          </div>
          <button
            onClick={handlePrint}
            aria-label="Print or Save Order Receipt"
            className="print:hidden inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 hover:border-neutral-900 rounded-[6px] text-[11px] font-medium tracking-wide uppercase transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-neutral-600" />
            <span>Print Receipt</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <p className="text-xs text-neutral-400 uppercase tracking-widest mb-1">Simulation Reference</p>
            <p className="text-sm font-mono font-bold text-neutral-700">{ref}</p>
          </div>
          {total && (
            <div>
              <p className="text-xs text-neutral-400 uppercase tracking-widest mb-1">Illustrative Total</p>
              <p className="text-sm font-bold">₦{Number(total).toLocaleString("en-NG")}</p>
            </div>
          )}
        </div>
      </div>

      {/* Order Tracking Status Timeline Display (Item 087) */}
      <div className="bg-neutral-50 border border-neutral-200 rounded-[16px] p-6 mb-8 text-left print:hidden">
        <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-900 mb-6">
          Order Status Timeline (Simulated)
        </h3>
        <div className="relative pl-6 border-l-2 border-neutral-200 space-y-6">
          {ORDER_TIMELINE_STEPS.map((step) => {
            const Icon = step.icon;
            const isCompleted = step.state === "completed";
            const isCurrent = step.state === "current";

            return (
              <div key={step.id} className="relative flex items-start gap-4">
                <div
                  className={`absolute -left-[31px] w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    isCompleted
                      ? "bg-green-500 border-green-500 text-white"
                      : isCurrent
                      ? "bg-neutral-900 border-neutral-900 text-white"
                      : "bg-white border-neutral-300 text-neutral-300"
                  }`}
                />
                <div className="pt-0.5">
                  <div className="flex items-center gap-2">
                    <Icon
                      className={`w-4 h-4 ${
                        isCompleted ? "text-green-600" : isCurrent ? "text-neutral-900" : "text-neutral-400"
                      }`}
                    />
                    <p
                      className={`text-xs font-bold uppercase tracking-wider ${
                        isCompleted || isCurrent ? "text-neutral-900" : "text-neutral-400"
                      }`}
                    >
                      {step.label}
                    </p>
                    {isCurrent && (
                      <span className="bg-neutral-900 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-[3px] uppercase">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-neutral-500 mt-0.5">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Explicit local-beta boundary (Item 084, 209) */}
      <div className="flex flex-col gap-5 text-left mb-10 print:hidden">
        <div className="flex items-start gap-4">
          <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4.5 h-4.5 text-green-600" />
          </div>
          <div>
            <p className="text-sm font-semibold">Scenario Complete</p>
            <p className="text-xs text-neutral-500">The demonstration state was recorded locally.</p>
          </div>
        </div>
        <p className="border border-neutral-200 rounded-[8px] bg-neutral-50 p-4 text-[13px] leading-relaxed text-neutral-600">
          Fulfilment, delivery estimates, tracking, returns, refunds, and customer support remain inactive until separately implemented and verified.
        </p>
      </div>

      <div className="print:hidden">
        <Link
          href="/shop"
          className="bg-neutral-900 text-white h-14 rounded-[12px] px-12 inline-flex items-center justify-center text-[11px] md:text-xs font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[50vh] flex items-center justify-center">
          <p className="text-xs uppercase tracking-widest text-neutral-400">Loading Order Confirmation...</p>
        </div>
      }
    >
      <OrderConfirmationContent />
    </Suspense>
  );
}

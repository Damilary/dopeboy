"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQ_SECTIONS = [
  {
    title: "Beta Status",
    items: [
      {
        q: "Can I place a real order?",
        a: "No. Dopeboy is currently a local functional beta. The storefront can demonstrate discovery, bag, checkout, and result states, but it does not accept real orders or collect real payments.",
      },
      {
        q: "Are the products and prices live?",
        a: "No. Product names, prices, stock states, badges, delivery choices, and imagery are seeded or licensed concept data for testing the experience.",
      },
      {
        q: "What happens at checkout?",
        a: "Checkout uses a local payment-response simulator. No payment provider is contacted, no money is collected, and no fulfilment workflow starts.",
      },
    ],
  },
  {
    title: "Commerce Limitations",
    items: [
      {
        q: "Are shipping and delivery active?",
        a: "No. Delivery methods, prices, and timing shown in the checkout are illustrative scenarios. There is no operational carrier, dispatch, tracking, or delivery promise.",
      },
      {
        q: "Are returns, exchanges, and refunds available?",
        a: "No live policy or operational process has been approved. Because no real transaction occurs, the beta cannot initiate a return, exchange, or refund.",
      },
      {
        q: "Should I enter real personal information?",
        a: "No. Use test details only. A simulated order may be stored in the local development database on the device running the beta.",
      },
    ],
  },
  {
    title: "Contact Status",
    items: [
      {
        q: "Is customer support operational?",
        a: "No. The project has not approved a public support address, response-time promise, WhatsApp channel, or support-hours policy.",
      },
      {
        q: "Where can I see the current project truth?",
        a: "The repository documentation records what is implemented, verified, simulated, blocked, and planned. Customer-facing policies will only be added after owner approval and operational verification.",
      },
    ],
  },
];

function AccordionItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-neutral-200">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-6 text-left text-[14px] font-medium hover:text-neutral-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-inset"
        aria-expanded={open}
      >
        <span className="pr-4">{q}</span>
        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="pb-6 text-[13px] md:text-[14px] text-neutral-600 leading-relaxed max-w-2xl">
          {a}
        </div>
      )}
    </div>
  );
}

export default function SupportPage() {
  return (
    <div className="pt-32 md:pt-36 pb-16">
      <div className="px-4 md:px-8 pb-8 border-b border-neutral-100">
        <div className="max-w-3xl mx-auto">
          <p className="text-[10px] font-bold tracking-[0.3em] uppercase text-neutral-400 mb-2">Local Functional Beta</p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-[0.2em] uppercase text-neutral-900">Beta Status</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 md:px-8 py-12">
        <div className="flex flex-col gap-12">
          {FAQ_SECTIONS.map((section) => (
            <div key={section.title}>
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 mb-2 pb-2 border-b border-neutral-200">
                {section.title}
              </h2>
              <div className="flex flex-col">
                {section.items.map((item) => (
                  <AccordionItem key={item.q} q={item.q} a={item.a} />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Explicit non-operational boundary */}
        <div className="mt-16 bg-neutral-50 border border-neutral-200 p-8 text-center rounded-[16px]">
          <h2 className="text-[11px] font-bold uppercase tracking-widest mb-3">No live support channel</h2>
          <p className="text-[13px] text-neutral-600 leading-relaxed">
            A public contact route and service-level promise have not been approved. Do not send orders, payments, or personal information through this beta.
          </p>
        </div>
      </div>
    </div>
  );
}

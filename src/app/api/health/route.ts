import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { withSecurityHeaders } from "@/lib/api/security";
import { isMockPaymentModeEnabled } from "@/lib/payments/payment-mode";
import { checkoutChannelConfig } from "@/lib/checkout/channel-config";

export function GET() {
  try {
    db.prepare("SELECT 1").get();
    const row = db.prepare("SELECT COUNT(*) as count FROM products").get() as { count: number };

    return withSecurityHeaders(
      NextResponse.json({
        status: "ok",
        database: "ok",
        catalogue: { products: row.count },
        commerce: { checkoutAvailable: isMockPaymentModeEnabled(), testChannelsAvailable: Boolean(checkoutChannelConfig()) },
      })
    );
  } catch {
    return withSecurityHeaders(
      NextResponse.json(
        { status: "degraded", database: "unavailable" },
        { status: 503 }
      )
    );
  }
}

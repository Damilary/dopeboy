import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { OrderService } from "@/lib/services/order.service";
import { withSecurityHeaders } from "@/lib/api/security";
import { toSafeErrorLogCode } from "@/lib/errors/public-error";

const orderService = new OrderService();

export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await params;

    let order = orderService.getOrderById(orderId);
    if (!order) order = orderService.getOrderByNumber(orderId);
    if (!order) order = orderService.getOrderByPaymentReference(orderId);

    if (!order) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: { code: "ORDER_NOT_FOUND", message: "Order not found" },
          },
          { status: 404 }
        )
      );
    }

    const cookieStore = await cookies();
    const accessToken =
      request.headers.get("x-order-access-token")?.trim() ||
      cookieStore.get(`order_access_${order.id}`)?.value;

    if (!accessToken || !orderService.verifyOrderAccessToken(order.id, accessToken)) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: { code: "ORDER_ACCESS_REQUIRED", message: "Order access could not be verified." },
          },
          { status: 401 }
        )
      );
    }

    return withSecurityHeaders(
      NextResponse.json({
        success: true,
        data: order,
      })
    );
  } catch (error) {
    console.error("Error in GET /api/orders/[orderId]:", toSafeErrorLogCode(error));
    return withSecurityHeaders(
      NextResponse.json(
        {
          success: false,
          error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to fetch order details",
          },
        },
        { status: 500 }
      )
    );
  }
}

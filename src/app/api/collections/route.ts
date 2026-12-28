import { NextResponse } from "next/server";
import { ProductService } from "@/lib/services/product.service";
import { toSafeErrorLogCode } from "@/lib/errors/public-error";

const productService = new ProductService();

export async function GET() {
  try {
    const collections = productService.getCollections();
    return NextResponse.json({
      success: true,
      data: { collections },
    });
  } catch (error) {
    console.error("Error in GET /api/collections:", toSafeErrorLogCode(error));
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch collections",
        },
      },
      { status: 500 }
    );
  }
}

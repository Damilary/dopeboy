import { NextResponse } from "next/server";
import { ProductService } from "@/lib/services/product.service";
import { toSafeErrorLogCode } from "@/lib/errors/public-error";

const productService = new ProductService();

export async function GET() {
  try {
    const categories = productService.getCategories();
    return NextResponse.json({
      success: true,
      data: { categories },
    });
  } catch (error) {
    console.error("Error in GET /api/categories:", toSafeErrorLogCode(error));
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch categories",
        },
      },
      { status: 500 }
    );
  }
}

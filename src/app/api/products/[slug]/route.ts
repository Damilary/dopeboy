import { NextRequest, NextResponse } from "next/server";
import { ProductService } from "@/lib/services/product.service";
import { toPublicErrorMessage, toSafeErrorLogCode } from "@/lib/errors/public-error";

const productService = new ProductService();

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  try {
    const product = productService.getProductBySlug(slug);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json(product);
  } catch (error) {
    console.error("Failed to fetch product:", toSafeErrorLogCode(error));
    const publicMessage = toPublicErrorMessage(error, "Failed to fetch product");
    return NextResponse.json({ error: publicMessage }, { status: 500 });
  }
}



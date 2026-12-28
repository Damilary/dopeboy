import { NextRequest, NextResponse } from "next/server";
import { ProductService } from "@/lib/services/product.service";
import type { ProductFilters } from "@/lib/db/repositories/product.repository";
import { toPublicErrorMessage, toSafeErrorLogCode } from "@/lib/errors/public-error";

const productService = new ProductService();

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const q = searchParams.get("q");
  const searchModes = searchParams.getAll("searchMode");
  if (searchModes.length > 1 || (searchModes.length === 1 && searchModes[0] !== "pattern" && searchModes[0] !== "literal")) {
    return NextResponse.json({ error: "Invalid search mode" }, { status: 400 });
  }
  const collection = searchParams.get("collection");
  const featured = searchParams.get("featured");
  const newArrival = searchParams.get("newArrival");
  const bestseller = searchParams.get("bestseller");
  const sort = searchParams.get("sort");
  const availability = searchParams.get("availability");
  const parsePagination = (key: string, fallback: number): number | null => {
    const values = searchParams.getAll(key);
    if (values.length === 0) return fallback;
    if (values.length !== 1 || !/^[0-9]+$/.test(values[0])) return null;
    const value = Number(values[0]);
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  };

  const page = parsePagination("page", 1);
  const limit = parsePagination("limit", 50);
  if (page === null || limit === null || !Number.isSafeInteger((page - 1) * Math.min(limit, 100))) {
    return NextResponse.json({ error: "Invalid pagination parameters" }, { status: 400 });
  }

  const filters: ProductFilters = {
    page,
    limit,
  };

  if (category) filters.category = category;
  if (collection) filters.collection = collection;
  if (q) filters.search = q;
  if (searchModes[0] === "literal" || searchModes[0] === "pattern") filters.searchMode = searchModes[0];
  if (featured === "true") filters.featured = true;
  if (newArrival === "true") filters.newArrival = true;
  if (bestseller === "true") filters.bestseller = true;
  if (sort) filters.sort = sort;
  if (availability) filters.availability = availability;

  try {
    const result = productService.getProducts(filters);
    return NextResponse.json({
      products: result.products,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    });
  } catch (error) {
    console.error("Failed to fetch products:", toSafeErrorLogCode(error));
    const publicMessage = toPublicErrorMessage(error, "Failed to fetch products");
    return NextResponse.json({ error: publicMessage }, { status: 500 });
  }
}



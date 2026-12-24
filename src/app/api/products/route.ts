import { NextResponse } from "next/server";
import { getProducts } from "@/lib/productStore";

// Product list for the bag drawer, which opens on every page.
export async function GET() {
  const products = await getProducts();
  return NextResponse.json(products, { headers: { "Cache-Control": "no-store" } });
}

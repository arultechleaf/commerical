import type { Metadata } from "next";
import { connection } from "next/server";
import { getProducts } from "@/lib/productStore";
import CartContent from "@/components/cart/CartContent";

export const metadata: Metadata = { title: "My Bag" };

export default async function CartPage() {
  await connection();
  const products = await getProducts();
  return <section className="mk-page"><div className="shell"><CartContent products={products} /></div></section>;
}

import type { Product } from "@/types/product";
import type { Slide } from "@/lib/marqueeStore";
import { isNewArrival } from "@/lib/isNew";

export const lastChanged = (product: Product) => product.updatedAt ?? product.createdAt ?? 0;

// Last added or edited products, newest first. Untouched sample products never appear.
export function recentlyUpdated(products: Product[], limit: number) {
  return products
    .filter((product) => lastChanged(product) > 0)
    .sort((a, b) => lastChanged(b) - lastChanged(a))
    .slice(0, limit);
}

// What the home page shows. The admin dashboard uses the same function for its "On home page" badges.
export function pickHomeProducts(products: Product[]) {
  const byNewest = [...products].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  return {
    featured: products.filter((product) => product.featured).slice(0, 8),
    trending: products.filter((product) => product.trending).slice(0, 12),
    recent: recentlyUpdated(products, 12),
    // Newest "just arrived" product for the big spotlight card (falls back to the newest product overall).
    spotlight: byNewest.find((product) => isNewArrival(product)) ?? byNewest[0],
  };
}

export function homeProductIds(products: Product[], slides: Slide[]) {
  const { featured, trending, recent, spotlight } = pickHomeProducts(products);
  const ids = new Set([...featured, ...trending, ...recent].map((product) => product.id));
  if (spotlight) ids.add(spotlight.id);
  for (const slide of slides) if (slide.image && slide.productId) ids.add(slide.productId);
  return ids;
}

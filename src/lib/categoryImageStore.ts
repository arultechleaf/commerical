import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { categories } from "@/data/categories";
import { blobEnabled, readJson, writeJson } from "@/lib/blobStore";
import { readOnlyMessage, storageDir } from "@/lib/productStore";
import type { Category } from "@/types/category";

// Home page photos changed from the admin page: { slug: imageUrl }. Missing slugs keep the default photo.
// Category slugs are the category cards; HERO_KEY is the big round photo in the main banner.
export type CategoryImages = Record<string, string>;
export const HERO_KEY = "hero";
export const DEFAULT_HERO_IMAGE = "/images/photo-1611652022419-a9419f74343d.jpg";

const file = path.join(storageDir, "category-images.json");
const key = "data/category-images.json";

export async function getCategoryImages(): Promise<CategoryImages> {
  if (blobEnabled) {
    const online = await readJson<CategoryImages>(key);
    if (online) return online;
  }
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as CategoryImages;
  } catch {
    return {};
  }
}

export async function saveCategoryImages(images: CategoryImages) {
  try {
    if (blobEnabled) return await writeJson(key, images);
    await fs.mkdir(storageDir, { recursive: true });
    await fs.writeFile(file, JSON.stringify(images, null, 2), "utf8");
  } catch (error) {
    if (blobEnabled) throw new Error(`Saving to Vercel Blob failed: ${error instanceof Error ? error.message : String(error)}`);
    throw new Error(readOnlyMessage);
  }
}

/** The categories with any admin-chosen photos applied. */
export async function getCategories(): Promise<Category[]> {
  const images = await getCategoryImages();
  return categories.map((category) => ({ ...category, image: images[category.slug] || category.image }));
}

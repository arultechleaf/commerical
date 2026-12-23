import type { Metadata } from "next";
import { categories } from "@/data/categories";
import { getProducts } from "@/lib/productStore";
import ImageField from "@/components/forms/ImageField";
import ActionToasts from "@/components/admin/ActionToasts";
import { saveProductAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Add product", robots: { index: false } };

export default async function AdminAddProductPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; category?: string; q?: string; per?: string; page?: string; error?: string }>;
}) {
  const { edit, category = "all", q = "", per = "", page = "", error } = await searchParams;
  const editing = edit ? (await getProducts()).find((product) => product.id === edit) : undefined;
  // Where Cancel and Save take you: back to the product list as you left it.
  const backParams = new URLSearchParams();
  if (category !== "all") backParams.set("category", category);
  if (q) backParams.set("q", q);
  if (per) backParams.set("per", per);
  if (page) backParams.set("page", page);
  const backHref = `/admin/products${backParams.size ? `?${backParams}` : ""}`;

  return (
    <section className="admin-page">
      <div className="admin-head">
        <h1>{editing ? "Edit product" : "Add product"}</h1>
        <a className="button button-outline" href={backHref}>Back to products</a>
      </div>
      <ActionToasts error={error} />
      {edit && !editing && <p className="admin-empty">No product with code {edit.toUpperCase()}. It may have been deleted.</p>}

      <form id="product-form" action={saveProductAction} className="admin-form admin-card" key={editing?.id ?? "new"}>
        <h2>{editing ? editing.name : "New product details"}</h2>
        <input type="hidden" name="returnCategory" value={category} />
        <input type="hidden" name="returnQuery" value={q} />
        <input type="hidden" name="returnPer" value={per} />
        <input type="hidden" name="returnPage" value={page} />
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <label>Name<input name="name" required defaultValue={editing?.name} /></label>
        {editing
          ? <label>Product code<input value={editing.id.toUpperCase()} readOnly /></label>
          : <label>Product code (optional, e.g. CHAINS-008, leave empty for automatic)<input name="code" maxLength={40} placeholder="Automatic" /></label>}
        <label>Category
          <select name="category" required defaultValue={editing?.category ?? (categories.some((item) => item.slug === category) ? category : categories[0].slug)}>
            {categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </label>
        <label>Material / finish<input name="material" defaultValue={editing?.material} /></label>
        <div className="admin-row">
          <label>Price (₹)<input name="price" type="number" min="0" required defaultValue={editing?.price} /></label>
          <label>Old price (₹), optional<input name="compareAtPrice" type="number" min="0" defaultValue={editing?.compareAtPrice} /></label>
        </div>
        <label>Description<textarea name="description" rows={3} defaultValue={editing?.description} /></label>
        <ImageField label={`Upload image (JPG, PNG, SVG, WEBP, GIF, AVIF)${editing ? " (leave empty to keep the current one)" : ""}`} />
        <label>Or paste an image link<input name="imageUrl" type="url" placeholder="https://" /></label>
        {editing && <div className="admin-thumb" style={{ backgroundImage: `url("${editing.image}")` }} role="img" aria-label="Current image" />}
        <div className="admin-checks">
          <label><input type="checkbox" name="featured" defaultChecked={editing?.featured} /> Featured on home page</label>
          <label><input type="checkbox" name="trending" defaultChecked={editing?.trending} /> Trending now</label>
          <label><input type="checkbox" name="newArrival" defaultChecked={editing ? editing.newArrival : true} /> Just arrived tag</label>
        </div>
        <div className="admin-row">
          <button className="button button-dark" type="submit">{editing ? "Save changes" : "Add product"}</button>
          <a className="button button-outline" href={backHref}>Cancel</a>
        </div>
      </form>
    </section>
  );
}

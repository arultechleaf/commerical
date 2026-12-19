import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/adminAuth";
import { DEFAULT_HERO_IMAGE, getCategories, getCategoryImages, HERO_KEY } from "@/lib/categoryImageStore";
import { getProducts } from "@/lib/productStore";
import AdminToast from "@/components/admin/AdminToast";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import ImageField from "@/components/forms/ImageField";
import { logout, saveCategoryImageAction } from "../actions";

export const metadata: Metadata = { title: "Categories", robots: { index: false } };

export default async function CategoriesAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { saved, error } = await searchParams;
  const renderId = crypto.randomUUID();
  const [categories, custom, products] = await Promise.all([getCategories(), getCategoryImages(), getProducts()]);

  return (
    <section className="section shell admin-page">
      <div className="admin-head">
        <h1>Home page photos</h1>
        <div className="admin-row">
          <a className="button button-outline" href="/admin">Products</a>
          <a className="button button-outline" href="/admin/requests">Orders &amp; enquiries</a>
          <form action={logout}><button className="button button-outline" type="submit">Log out</button></form>
        </div>
      </div>
      {error && <AdminToast key={`e${renderId}`} tone="error" message={error} />}
      {saved && (
        <AdminToast
          key={`s${renderId}`}
          message={saved === "category-reset" ? "Category photo set back to default." : "Category photo updated successfully."}
        />
      )}

      <p className="section-subtitle">These photos show on the home page category cards and at the top of each category page.</p>
      <div className="admin-category-list">
        {[{ slug: HERO_KEY, name: "Main banner photo", description: "The big round photo at the top of the home page.", image: custom[HERO_KEY] || DEFAULT_HERO_IMAGE, hero: true }, ...categories].map((item) => (
          <div className="admin-card admin-category-item" key={item.slug}>
            <div className="admin-category-photo" style={{ backgroundImage: `url("${item.image}")` }} role="img" aria-label={item.name} />
            <div className="admin-category-body">
              <h2>{item.name}</h2>
              <p>{item.description}</p>
              <small>{"hero" in item ? "Home page banner" : `${products.filter((product) => product.category === item.slug).length} products`} · {custom[item.slug] ? "Custom photo" : "Default photo"}</small>
              <form action={saveCategoryImageAction} className="admin-form">
                <input type="hidden" name="slug" value={item.slug} />
                <ImageField label="Upload new photo" />
                <label>Or image link<input name="imageUrl" type="url" placeholder="https://" /></label>
                <button className="button button-dark" type="submit">Save photo</button>
              </form>
              {custom[item.slug] && (
                <form action={saveCategoryImageAction}>
                  <input type="hidden" name="slug" value={item.slug} />
                  <input type="hidden" name="reset" value="1" />
                  <ConfirmSubmit className="button button-outline admin-delete" label="Use default photo" message={`Go back to the default ${item.name} photo?`} />
                </form>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

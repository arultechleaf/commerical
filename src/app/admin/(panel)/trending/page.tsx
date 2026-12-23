import type { Metadata } from "next";
import { categories } from "@/data/categories";
import { getProducts } from "@/lib/productStore";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import RowMenu from "@/components/admin/RowMenu";
import ActionToasts from "@/components/admin/ActionToasts";
import { deleteProductAction, toggleTrendingAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Trending", robots: { index: false } };

export default async function AdminTrendingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string; deleted?: string }>;
}) {
  const { error, saved, deleted } = await searchParams;
  const trendingProducts = (await getProducts()).filter((product) => product.trending);

  return (
    <section className="admin-page">
      <div className="admin-head">
        <h1>🔥 Trending</h1>
        <a className="button button-outline" href="/admin/products">Pick from products</a>
      </div>
      <ActionToasts saved={saved} deleted={deleted} error={error} />

      <div className="admin-card">
        <div className="admin-card-head"><h2>Trending products</h2><span className="admin-count">{trendingProducts.length}</span></div>
        <p className="section-subtitle">Only these show in “Trending now” on the home page and the shop’s Trending filter. To add one, open Products and click ☆ Trending next to it, or tick “Trending now” when adding or editing.</p>
        {trendingProducts.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th className="is-center">S.No</th><th>Image</th><th>Product</th><th>Category</th><th>Price</th><th className="is-right">Actions</th></tr></thead>
              <tbody>
                {trendingProducts.map((product, index) => (
                  <tr key={product.id}>
                    <td className="is-center admin-table-no">{index + 1}</td>
                    <td><div className="admin-thumb small admin-table-img" style={{ backgroundImage: `url("${product.image}")` }} role="img" aria-label={product.name} /></td>
                    <td><div className="admin-table-product"><div><b>{product.name}</b><small>{product.id}</small></div></div></td>
                    <td><span className="admin-chip">{categories.find((item) => item.slug === product.category)?.name ?? product.category}</span></td>
                    <td className="admin-table-price"><b>₹{product.price.toLocaleString("en-IN")}</b>{product.compareAtPrice ? <del>₹{product.compareAtPrice.toLocaleString("en-IN")}</del> : null}</td>
                    <td className="is-right">
                      <RowMenu>
                        <a className="row-menu-item" href={`/admin/add?edit=${encodeURIComponent(product.id)}`}>Edit</a>
                        <form action={toggleTrendingAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <input type="hidden" name="trending" value="off" />
                          <input type="hidden" name="returnPath" value="/admin/trending" />
                          <button className="row-menu-item" type="submit">Remove from Trending</button>
                        </form>
                        <form action={deleteProductAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <input type="hidden" name="returnPath" value="/admin/trending" />
                          <ConfirmSubmit className="row-menu-item is-delete" label="Delete" message={`Are you sure you want to delete "${product.name}"?`} />
                        </form>
                      </RowMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="admin-empty">No trending products yet, so the Trending section is hidden on the home page. <a href="/admin/products">Pick some from Products</a>.</p>}
      </div>
    </section>
  );
}

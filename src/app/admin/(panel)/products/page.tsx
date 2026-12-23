import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { categories } from "@/data/categories";
import { getProducts } from "@/lib/productStore";
import { getSlides } from "@/lib/marqueeStore";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import RowMenu from "@/components/admin/RowMenu";
import AdminPagination, { DEFAULT_PAGE_SIZE, readPaging } from "@/components/admin/AdminPagination";
import ActionToasts from "@/components/admin/ActionToasts";
import { homeProductIds, lastChanged } from "@/lib/homeProducts";
import { deleteProductAction, toggleTrendingAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Products", robots: { index: false } };

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string | string[]; per?: string; page?: string; error?: string; saved?: string; deleted?: string }>;
}) {
  const { category = "all", q, per, page, error, saved, deleted } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const [products, slides] = await Promise.all([getProducts(), getSlides()]);
  const onHome = homeProductIds(products, slides);
  const normalizedQuery = query.toLowerCase();
  const visible = products.filter((product) => {
    const categoryName = categories.find((item) => item.slug === product.category)?.name ?? "";
    const matchesCategory = category === "all" || product.category === category;
    const matchesQuery =
      !normalizedQuery ||
      product.name.toLowerCase().includes(normalizedQuery) ||
      product.id.toLowerCase().includes(normalizedQuery) ||
      product.category.toLowerCase().includes(normalizedQuery) ||
      categoryName.toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesQuery;
  });
  const filterParams = new URLSearchParams();
  if (category !== "all") filterParams.set("category", category);
  if (query) filterParams.set("q", query);
  const paging = readPaging(visible.length, per, page);
  const pageRows = visible.slice(paging.start, paging.start + paging.perPage);
  // Sent along with Edit, Delete and Trending so you come back to the same search, category and page.
  const listParams = new URLSearchParams(filterParams);
  if (paging.perPage !== DEFAULT_PAGE_SIZE) listParams.set("per", String(paging.perPage));
  if (paging.current > 1) listParams.set("page", String(paging.current));
  const returnFields = (
    <>
      <input type="hidden" name="returnPath" value="/admin/products" />
      <input type="hidden" name="returnCategory" value={category} />
      <input type="hidden" name="returnQuery" value={query} />
      <input type="hidden" name="returnPer" value={paging.perPage} />
      <input type="hidden" name="returnPage" value={paging.current} />
    </>
  );

  return (
    <section className="admin-page">
      <div className="admin-head">
        <h1>Products</h1>
        <Link className="button button-dark" href="/admin/add"><Plus size={16} /> Add product</Link>
      </div>
      <ActionToasts saved={saved} deleted={deleted} error={error} />

      <div className="admin-card admin-products-card">
        <div className="admin-card-head"><h2>All products</h2><span className="admin-count">{visible.length} {visible.length === 1 ? "product" : "products"}</span></div>
        <form className="admin-search" action="/admin/products">
          <input type="hidden" name="category" value={category} />
          <label htmlFor="admin-product-search">Search products</label>
          <div>
            <input id="admin-product-search" type="search" name="q" defaultValue={query} placeholder="Search by product name or ID" />
            <button className="button button-dark" type="submit">Search</button>
            {query && <a className="button button-outline" href={`/admin/products${category !== "all" ? `?category=${encodeURIComponent(category)}` : ""}`}>Clear</a>}
          </div>
        </form>

        <div className="admin-filter">
          {["all", ...categories.map((item) => item.slug)].map((slug) => (
            <a
              key={slug}
              href={`/admin/products?${new URLSearchParams({ ...(query ? { q: query } : {}), category: slug })}`}
              className={slug === category ? "is-active" : ""}
            >
              {slug === "all" ? "All" : categories.find((item) => item.slug === slug)?.name}
            </a>
          ))}
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th className="is-center">S.No</th><th>Image</th><th>Product</th><th>Category</th><th>Price</th><th>Material</th><th>Status</th><th>Updated</th><th className="is-right">Actions</th></tr>
            </thead>
            <tbody>
              {pageRows.length ? pageRows.map((product, index) => {
                const editParams = new URLSearchParams(listParams);
                editParams.set("edit", product.id);
                const changed = lastChanged(product);
                return (
                  <tr key={product.id}>
                    <td className="is-center admin-table-no">{paging.start + index + 1}</td>
                    <td><div className="admin-thumb small admin-table-img" style={{ backgroundImage: `url("${product.image}")` }} role="img" aria-label={product.name} /></td>
                    <td><div className="admin-table-product"><div><b>{product.name}</b><small>{product.id}</small></div></div></td>
                    <td><span className="admin-chip">{categories.find((item) => item.slug === product.category)?.name ?? product.category}</span></td>
                    <td className="admin-table-price">
                      <b>₹{product.price.toLocaleString("en-IN")}</b>
                      {product.compareAtPrice ? <del>₹{product.compareAtPrice.toLocaleString("en-IN")}</del> : null}
                    </td>
                    <td className="admin-table-muted">{product.material || "—"}</td>
                    <td>
                      <div className="admin-table-status">
                        <form action={toggleTrendingAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <input type="hidden" name="trending" value={product.trending ? "off" : "on"} />
                          {returnFields}
                          <button className={`admin-trend-toggle${product.trending ? " is-on" : ""}`} type="submit" aria-pressed={Boolean(product.trending)} title={product.trending ? "Click to remove from Trending" : "Click to mark as Trending"}>
                            {product.trending ? "★ Trending" : "☆ Trending"}
                          </button>
                        </form>
                        {product.featured && <span className="admin-chip is-featured">Featured</span>}
                        {product.newArrival && <span className="admin-chip is-new">Just arrived</span>}
                        {onHome.has(product.id) && <span className="admin-chip is-home">On home</span>}
                      </div>
                    </td>
                    <td className="admin-table-muted">{changed ? new Date(changed).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }) : "—"}</td>
                    <td className="is-right">
                      <RowMenu>
                        <a className="row-menu-item" href={`/admin/add?${editParams}`}>Edit</a>
                        <form action={deleteProductAction}>
                          <input type="hidden" name="id" value={product.id} />
                          {returnFields}
                          <ConfirmSubmit className="row-menu-item is-delete" label="Delete" message={`Are you sure you want to delete "${product.name}"?`} />
                        </form>
                      </RowMenu>
                    </td>
                  </tr>
                );
              }) : (
                <tr><td colSpan={9} className="admin-empty">{query ? <>No products match “{query}”.</> : "No products in this category yet."}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {visible.length > 0 && <AdminPagination basePath="/admin/products" params={filterParams} total={visible.length} perPage={paging.perPage} current={paging.current} pages={paging.pages} />}
      </div>
    </section>
  );
}

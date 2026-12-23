import type { Metadata } from "next";
import { CircleDot, Flame, Gem, Link2, MessageCircle, Package, Ribbon, ShoppingBag, Sparkles, type LucideIcon } from "lucide-react";
import { redirect } from "next/navigation";
import { categories } from "@/data/categories";
import { isAdmin } from "@/lib/adminAuth";
import { getProducts } from "@/lib/productStore";
import ImageField from "@/components/forms/ImageField";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import RowMenu from "@/components/admin/RowMenu";
import AdminPagination, { DEFAULT_PAGE_SIZE, readPaging } from "@/components/admin/AdminPagination";
import AdminToast from "@/components/admin/AdminToast";
import { homeProductIds, lastChanged, recentlyUpdated } from "@/lib/homeProducts";
import { statusLabels } from "@/data/orderStatus";
import { getRequests } from "@/lib/requestStore";
import { getSlides, SLIDE_COUNT } from "@/lib/marqueeStore";
import { clearSlideAction, deleteProductAction, deleteRequestAction, toggleTrendingAction, logout, saveProductAction, saveSlideAction } from "./actions";

export const metadata: Metadata = { title: "Manage products", robots: { index: false } };

const categoryIcons: Record<string, LucideIcon> = { jewellery: Gem, chains: Link2, bangles: CircleDot, earrings: Sparkles, accessories: Ribbon };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; category?: string; q?: string | string[]; per?: string; page?: string; error?: string; saved?: string; deleted?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { edit, category = "all", q, per, page, error, saved, deleted } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  // New on every request, so each save/delete shows a fresh popup even if the message is the same as last time.
  const renderId = crypto.randomUUID();
  const [products, slides, requests] = await Promise.all([getProducts(), getSlides(), getRequests()]);
  const onHome = homeProductIds(products, slides);
  const recent = recentlyUpdated(products, 12);
  const trendingProducts = products.filter((product) => product.trending);
  const newRequests = requests.filter((request) => (request.status ?? "new") === "new");
  const recentOrders = requests
    .filter((request) => request.kind === "order")
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5);
  const newOrders = newRequests.filter((request) => request.kind === "order").length;
  const editing = edit ? products.find((product) => product.id === edit) : undefined;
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
  // Keeps search, category, page and page size when opening Edit and pressing Cancel.
  const listParams = new URLSearchParams(filterParams);
  if (paging.perPage !== DEFAULT_PAGE_SIZE) listParams.set("per", String(paging.perPage));
  if (paging.current > 1) listParams.set("page", String(paging.current));

  return (
    <section className="section shell admin-page">
      <div className="admin-head">
        <h1>Manage products</h1>
        <div className="admin-row">
          <a className="button button-outline" href="/admin/categories">Categories</a>
          <a className="button button-outline" href="/admin/requests">Orders &amp; enquiries</a>
          <form action={logout}><button className="button button-outline" type="submit">Log out</button></form>
        </div>
      </div>
      {error && <AdminToast key={`e${renderId}`} tone="error" message={error} />}
      {saved && (
        <AdminToast
          key={`s${renderId}`}
          message={
            saved === "added" ? "Product added successfully."
              : saved === "updated" ? "Product updated successfully."
              : saved === "removed" ? "Image removed successfully."
              : saved === "slide-added" ? "Image added successfully."
              : saved === "slide-updated" ? "Image updated successfully."
              : "Saved successfully."
          }
        />
      )}
      {deleted && <AdminToast key={`d${renderId}`} message="Product deleted successfully." />}

      <div className="admin-stats">
        <a href="/admin#products" className="is-total">
          <i><Package size={20} /></i>
          <span><b>{products.length}</b><em>Total products</em><small>Everything in your shop</small></span>
        </a>
        {categories.map((item) => {
          const Icon = categoryIcons[item.slug] ?? Package;
          return (
            <a key={item.slug} href={`/admin?category=${item.slug}#products`}>
              <i><Icon size={20} /></i>
              <span><b>{products.filter((product) => product.category === item.slug).length}</b><em>{item.name}</em><small>Click to see these products</small></span>
            </a>
          );
        })}
        <a href="/admin#trending" className="is-trend">
          <i><Flame size={20} /></i>
          <span><b>{trendingProducts.length}</b><em>Trending</em><small>Shown in Trending on home</small></span>
        </a>
        <a className={`is-alert${newOrders ? " has-new" : ""}`} href="/admin/requests?filter=order">
          <i><ShoppingBag size={20} /></i>
          <span><b>{newOrders}</b><em>New orders</em><small>{newOrders ? "Waiting for you to confirm" : "No new orders"}</small></span>
        </a>
        <a className={`is-alert${newRequests.length - newOrders ? " has-new" : ""}`} href="/admin/requests?filter=enquiry">
          <i><MessageCircle size={20} /></i>
          <span><b>{newRequests.length - newOrders}</b><em>New enquiries</em><small>{newRequests.length - newOrders ? "Questions waiting for a reply" : "No new questions"}</small></span>
        </a>
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Recent orders</h2>
          <a className="inline-link" href="/admin/requests?filter=order">See all orders</a>
        </div>
        {recentOrders.length ? (
          <div className="admin-table-wrap is-compact">
            <table className="admin-table">
              <thead><tr><th className="is-center">S.No</th><th>Order ID</th><th>Customer</th><th>Items</th><th>Date</th><th>Total</th><th>Status</th><th className="is-right">Actions</th></tr></thead>
              <tbody>
                {recentOrders.map((order, index) => {
                  const status = order.status ?? "new";
                  const pieces = order.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
                  return (
                    <tr key={order.id}>
                      <td className="is-center admin-table-no">{index + 1}</td>
                      <td><b className="admin-table-id">{order.id}</b></td>
                      <td><b>{order.name}</b></td>
                      <td className="admin-table-muted">{pieces} {pieces === 1 ? "item" : "items"}</td>
                      <td className="admin-table-muted">{new Date(order.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</td>
                      <td className="admin-table-price"><b>₹{(order.total ?? 0).toLocaleString("en-IN")}</b></td>
                      <td><em className={`order-status is-${status}`}>{statusLabels[status]}</em></td>
                      <td className="is-right"><RowMenu><a className="row-menu-item" href={`/admin/requests?filter=order#${order.id}`}>View</a>
                          <form action={deleteRequestAction}>
                            <input type="hidden" name="id" value={order.id} />
                            <input type="hidden" name="returnTo" value="admin" />
                            <ConfirmSubmit className="row-menu-item is-delete" label="Delete" message={`Are you sure you want to delete ${order.id}?`} />
                          </form>
                        </RowMenu></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="admin-empty">No orders yet. New orders will show here.</p>}
      </div>

      <div className="admin-card" id="trending">
        <h2>🔥 Trending products ({trendingProducts.length})</h2>
        <p className="section-subtitle">Only these show in “Trending now” on the home page and the shop’s Trending filter. To add one, click ☆ Trending next to it in the product list below, or tick “Trending now” when adding or editing.</p>
        {trendingProducts.length ? (
          <div className="admin-table-wrap is-compact">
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
                        <a className="row-menu-item" href={`/admin?edit=${encodeURIComponent(product.id)}#product-form`}>Edit</a>
                        <form action={toggleTrendingAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <input type="hidden" name="trending" value="off" />
                          <button className="row-menu-item" type="submit">Remove from Trending</button>
                        </form>
                          <form action={deleteProductAction}>
                            <input type="hidden" name="id" value={product.id} />
                            <ConfirmSubmit className="row-menu-item is-delete" label="Delete" message={`Are you sure you want to delete ${`"${product.name}"`}?`} />
                          </form>
                      </RowMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="admin-empty">No trending products yet, so the Trending section is hidden on the home page.</p>}
      </div>

      <div className="admin-card">
        <h2>Recent updates</h2>
        <p className="section-subtitle">The last 12 products added or edited. These also show on the home page.</p>
        {recent.length ? (
          <div className="admin-table-wrap is-compact">
            <table className="admin-table">
              <thead><tr><th className="is-center">S.No</th><th>Image</th><th>Product</th><th>Category</th><th>Price</th><th>Updated</th><th className="is-right">Actions</th></tr></thead>
              <tbody>
                {recent.map((product, index) => (
                  <tr key={product.id}>
                    <td className="is-center admin-table-no">{index + 1}</td>
                    <td><div className="admin-thumb small admin-table-img" style={{ backgroundImage: `url("${product.image}")` }} role="img" aria-label={product.name} /></td>
                    <td><div className="admin-table-product"><div><b>{product.name}</b><small>{product.id}</small></div></div></td>
                    <td><span className="admin-chip">{categories.find((item) => item.slug === product.category)?.name ?? product.category}</span></td>
                    <td className="admin-table-price"><b>₹{product.price.toLocaleString("en-IN")}</b>{product.compareAtPrice ? <del>₹{product.compareAtPrice.toLocaleString("en-IN")}</del> : null}</td>
                    <td className="admin-table-muted">{new Date(lastChanged(product)).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</td>
                    <td className="is-right"><RowMenu><a className="row-menu-item" href={`/admin?edit=${encodeURIComponent(product.id)}#product-form`}>Edit</a>
                          <form action={deleteProductAction}>
                            <input type="hidden" name="id" value={product.id} />
                            <ConfirmSubmit className="row-menu-item is-delete" label="Delete" message={`Are you sure you want to delete ${`"${product.name}"`}?`} />
                          </form>
                        </RowMenu></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="admin-empty">No updates yet. Products you add or edit will show here.</p>}
      </div>

      <form id="product-form" action={saveProductAction} className="admin-form admin-card" key={editing?.id ?? "new"}>
        <h2>{editing ? `Edit: ${editing.name}` : "Add a new product"}</h2>
        <input type="hidden" name="returnCategory" value={category} />
        <input type="hidden" name="returnQuery" value={query} />
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <label>Name<input name="name" required defaultValue={editing?.name} /></label>
        {editing
          ? <label>Product code<input value={editing.id.toUpperCase()} readOnly /></label>
          : <label>Product code (optional, e.g. CHAINS-008, leave empty for automatic)<input name="code" maxLength={40} placeholder="Automatic" /></label>}
        <label>Category
          <select name="category" required defaultValue={editing?.category ?? categories[0].slug}>
            {categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </label>
        <div className="admin-row">
          <label>Price (₹)<input name="price" type="number" min="0" required defaultValue={editing?.price} /></label>
          <label>Old price (₹), optional<input name="compareAtPrice" type="number" min="0" defaultValue={editing?.compareAtPrice} /></label>
        </div>
        <label>Material / finish<input name="material" defaultValue={editing?.material} /></label>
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
          {editing && <a className="button button-outline" href={`/admin${listParams.size ? `?${listParams}` : ""}`}>Cancel</a>}
        </div>
      </form>

      <div className="admin-card" id="strip">
        <h2>Home page scrolling images ({SLIDE_COUNT})</h2>
        <p className="section-subtitle">These images scroll across the top of the home page, above the main banner. Until you set any, it shows 5 featured products.</p>
        <div className="admin-strip-grid">
          {slides.map((slide, slot) => (
            <div className="admin-strip-slot" key={slot}>
              <b>Image {slot + 1}</b>
              {slide.image
                ? <div className="admin-thumb" style={{ backgroundImage: `url("${slide.image}")` }} role="img" aria-label={`Image ${slot + 1}`} />
                : <div className="admin-strip-empty">Empty</div>}
              <form action={saveSlideAction} className="admin-form">
                <input type="hidden" name="slot" value={slot} />
                <ImageField label={slide.image ? "Replace image (optional)" : "Upload image"} />
                <label>Or image link<input name="imageUrl" type="url" placeholder="https://" /></label>
                <label>Title (optional)<input name="title" maxLength={60} defaultValue={slide.title} /></label>
                <label>Offer badge (optional, e.g. 50% OFF)<input name="offer" maxLength={30} defaultValue={slide.offer} placeholder="50% OFF" /></label>
                <div className="admin-row">
                  <label>Price (₹)<input name="price" type="number" min="0" defaultValue={slide.price} /></label>
                  <label>Old price (₹)<input name="oldPrice" type="number" min="0" defaultValue={slide.oldPrice} /></label>
                </div>
                <label>Product code for heart &amp; cart (optional, e.g. CHAINS-008)<input name="productId" maxLength={40} defaultValue={slide.productId?.toUpperCase()} placeholder="CHAINS-008" /></label>
                <label>Opens page (optional, e.g. /shop)<input name="link" defaultValue={slide.link} placeholder="/shop" /></label>
                <button className="button button-dark" type="submit">Save image {slot + 1}</button>
              </form>
              {slide.image && (
                <form action={clearSlideAction}>
                  <input type="hidden" name="slot" value={slot} />
                  <ConfirmSubmit className="button button-outline admin-delete" label="Remove" message={`Remove image ${slot + 1}?`} />
                </form>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="admin-card admin-products-card" id="products">
        <div className="admin-card-head"><h2>All products</h2><span className="admin-count">{visible.length} {visible.length === 1 ? "product" : "products"}</span></div>
      <form className="admin-search" action="/admin">
        <input type="hidden" name="category" value={category} />
        <label htmlFor="admin-product-search">Search products</label>
        <div>
          <input
            id="admin-product-search"
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search by product name or ID"
          />
          <button className="button button-dark" type="submit">Search</button>
          {query && <a className="button button-outline" href={`/admin${category !== "all" ? `?category=${encodeURIComponent(category)}` : ""}`}>Clear</a>}
        </div>
      </form>

      <div className="admin-filter">
        {["all", ...categories.map((item) => item.slug)].map((slug) => (
          <a
            key={slug}
            href={`/admin?${new URLSearchParams({ ...(query ? { q: query } : {}), category: slug })}`}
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
                        <input type="hidden" name="returnCategory" value={category} />
                        <input type="hidden" name="returnQuery" value={query} />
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
                      <a className="row-menu-item" href={`/admin?${editParams}#product-form`}>Edit</a>
                      <form action={deleteProductAction}>
                        <input type="hidden" name="id" value={product.id} />
                        <input type="hidden" name="returnCategory" value={category} />
                        <input type="hidden" name="returnQuery" value={query} />
                        <ConfirmSubmit className="row-menu-item is-delete" label="Delete" message={`Are you sure you want to delete "${product.name}"?`} />
                      </form>
                    </RowMenu>
                  </td>
                </tr>
              );
            }) : (
              <tr><td colSpan={9} className="admin-empty">No products match “{query}”.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {visible.length > 0 && <AdminPagination basePath="/admin" params={filterParams} total={visible.length} perPage={paging.perPage} current={paging.current} pages={paging.pages} anchor="#products" />}
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { CircleDot, Flame, Gem, Link2, MessageCircle, Package, Plus, Ribbon, ShoppingBag, Sparkles, type LucideIcon } from "lucide-react";
import { categories } from "@/data/categories";
import { getProducts } from "@/lib/productStore";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import RowMenu from "@/components/admin/RowMenu";
import ActionToasts from "@/components/admin/ActionToasts";
import { lastChanged, recentlyUpdated } from "@/lib/homeProducts";
import { statusLabels } from "@/data/orderStatus";
import { getRequests } from "@/lib/requestStore";
import { deleteProductAction, deleteRequestAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

const categoryIcons: Record<string, LucideIcon> = { jewellery: Gem, chains: Link2, bangles: CircleDot, earrings: Sparkles, accessories: Ribbon };

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string; deleted?: string }>;
}) {
  const { error, saved, deleted } = await searchParams;
  const [products, requests] = await Promise.all([getProducts(), getRequests()]);
  const recent = recentlyUpdated(products, 12);
  const trendingCount = products.filter((product) => product.trending).length;
  const newRequests = requests.filter((request) => (request.status ?? "new") === "new");
  const newOrders = newRequests.filter((request) => request.kind === "order").length;
  const newEnquiries = newRequests.length - newOrders;
  const recentOrders = requests
    .filter((request) => request.kind === "order")
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5);

  return (
    <section className="admin-page">
      <div className="admin-head">
        <h1>Dashboard</h1>
        <Link className="button button-dark" href="/admin/add"><Plus size={16} /> Add product</Link>
      </div>
      <ActionToasts saved={saved} deleted={deleted} error={error} />

      <div className="admin-stats">
        <a href="/admin/products" className="is-total">
          <i><Package size={20} /></i>
          <span><b>{products.length}</b><em>Total products</em><small>Everything in your shop</small></span>
        </a>
        {categories.map((item) => {
          const Icon = categoryIcons[item.slug] ?? Package;
          return (
            <a key={item.slug} href={`/admin/products?category=${item.slug}`}>
              <i><Icon size={20} /></i>
              <span><b>{products.filter((product) => product.category === item.slug).length}</b><em>{item.name}</em><small>Click to see these products</small></span>
            </a>
          );
        })}
        <a href="/admin/trending" className="is-trend">
          <i><Flame size={20} /></i>
          <span><b>{trendingCount}</b><em>Trending</em><small>Shown in Trending on home</small></span>
        </a>
        <a className={`is-alert${newOrders ? " has-new" : ""}`} href="/admin/requests?filter=order">
          <i><ShoppingBag size={20} /></i>
          <span><b>{newOrders}</b><em>New orders</em><small>{newOrders ? "Waiting for you to confirm" : "No new orders"}</small></span>
        </a>
        <a className={`is-alert${newEnquiries ? " has-new" : ""}`} href="/admin/requests?filter=enquiry">
          <i><MessageCircle size={20} /></i>
          <span><b>{newEnquiries}</b><em>New enquiries</em><small>{newEnquiries ? "Questions waiting for a reply" : "No new questions"}</small></span>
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
                      <td className="is-right">
                        <RowMenu>
                          <a className="row-menu-item" href={`/admin/requests?filter=order#${order.id}`}>View</a>
                          <form action={deleteRequestAction}>
                            <input type="hidden" name="id" value={order.id} />
                            <input type="hidden" name="returnTo" value="admin" />
                            <ConfirmSubmit className="row-menu-item is-delete" label="Delete" message={`Are you sure you want to delete ${order.id}?`} />
                          </form>
                        </RowMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="admin-empty">No orders yet. New orders will show here.</p>}
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Recent updates</h2>
          <a className="inline-link" href="/admin/products">See all products</a>
        </div>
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
                    <td className="is-right">
                      <RowMenu>
                        <a className="row-menu-item" href={`/admin/add?edit=${encodeURIComponent(product.id)}`}>Edit</a>
                        <form action={deleteProductAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <input type="hidden" name="returnPath" value="/admin" />
                          <ConfirmSubmit className="row-menu-item is-delete" label="Delete" message={`Are you sure you want to delete "${product.name}"?`} />
                        </form>
                      </RowMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="admin-empty">No updates yet. Products you add or edit will show here.</p>}
      </div>
    </section>
  );
}

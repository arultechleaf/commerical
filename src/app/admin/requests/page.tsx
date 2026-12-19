import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/adminAuth";
import { getRequests, REQUEST_STATUSES } from "@/lib/requestStore";
import AdminToast from "@/components/admin/AdminToast";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import StatusSelect from "@/components/admin/StatusSelect";
import { deleteRequestAction, logout, updateRequestStatusAction } from "../actions";

export const metadata: Metadata = { title: "Orders & enquiries", robots: { index: false } };

const filters = [
  { value: "", label: "All" },
  { value: "order", label: "Orders" },
  { value: "enquiry", label: "Enquiries" },
];

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; saved?: string; deleted?: string; error?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { filter = "", saved, deleted, error } = await searchParams;
  const renderId = crypto.randomUUID();
  const all = await getRequests();
  const requests = filter === "order" || filter === "enquiry" ? all.filter((r) => r.kind === filter) : all;
  const count = (kind?: string) => (kind ? all.filter((r) => r.kind === kind).length : all.length);
  const newCount = all.filter((r) => (r.status ?? "new") === "new").length;

  return (
    <section className="section shell admin-page">
      <div className="admin-head">
        <h1>Orders &amp; enquiries</h1>
        <div className="admin-row">
          <a className="button button-outline" href="/admin">Products</a>
          <a className="button button-outline" href="/admin/categories">Categories</a>
          <form action={logout}><button className="button button-outline" type="submit">Log out</button></form>
        </div>
      </div>
      {error && <AdminToast key={`e${renderId}`} tone="error" message={error} />}
      {saved && <AdminToast key={`s${renderId}`} message={`${saved} updated successfully.`} />}
      {deleted && <AdminToast key={`d${renderId}`} message={`${deleted} deleted successfully.`} />}

      <div className="admin-filter">
        <strong>{newCount} new</strong>
        {filters.map((item) => (
          <a
            key={item.value}
            href={`/admin/requests${item.value ? `?filter=${item.value}` : ""}`}
            className={filter === item.value ? "is-active" : ""}
          >
            {item.label} ({count(item.value)})
          </a>
        ))}
      </div>

      <div className="admin-list">
        {requests.length ? requests.map((r) => {
          const status = r.status ?? "new";
          return (
            <article className={`admin-card request-card is-${status}`} key={r.id} id={r.id}>
              <div className="request-head">
                <div>
                  <strong className="request-id">{r.id}</strong>
                  <span className={`request-kind is-${r.kind}`}>{r.kind === "order" ? "Order" : "Enquiry"}</span>
                </div>
                <small>{new Date(r.createdAt).toLocaleString("en-IN")}</small>
              </div>
              <p>
                <b>{r.name}</b>
                {r.phone && <> · <a href={`tel:${r.phone}`}>{r.phone}</a></>}
                {r.email && <> · <a href={`mailto:${r.email}`}>{r.email}</a></>}
              </p>
              {r.subject && <p>{r.subject}</p>}
              {r.message && <p>{r.message}</p>}
              {r.items && (
                <ul>
                  {r.items.map((item) => <li key={item.id}>{item.name} ({item.id.toUpperCase()}) × {item.quantity} = ₹{(item.price * item.quantity).toLocaleString("en-IN")}</li>)}
                  <li><b>Total ₹{(r.total ?? 0).toLocaleString("en-IN")}</b></li>
                </ul>
              )}
              <div className="request-actions">
                <form action={updateRequestStatusAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="returnFilter" value={filter} />
                  <label className="request-status">Status <StatusSelect value={status} statuses={REQUEST_STATUSES} /></label>
                </form>
                <form action={deleteRequestAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="returnFilter" value={filter} />
                  <ConfirmSubmit className="button button-outline admin-delete" label="Delete" message={`Are you sure you want to delete ${r.id}?`} />
                </form>
              </div>
            </article>
          );
        }) : <p className="admin-empty">No {filter === "order" ? "orders" : filter === "enquiry" ? "enquiries" : "orders or enquiries"} yet.</p>}
      </div>
    </section>
  );
}

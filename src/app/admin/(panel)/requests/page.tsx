import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/adminAuth";
import { getRequests, REQUEST_STATUSES } from "@/lib/requestStore";
import AdminToast from "@/components/admin/AdminToast";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import RowMenu from "@/components/admin/RowMenu";
import AdminPagination, { readPaging } from "@/components/admin/AdminPagination";
import StatusSelect from "@/components/admin/StatusSelect";
import { deleteRequestAction, setPaymentVerifiedAction, updateRequestStatusAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Orders & enquiries", robots: { index: false } };

const filters = [
  { value: "", label: "All" },
  { value: "order", label: "Orders" },
  { value: "enquiry", label: "Enquiries" },
];

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; per?: string; page?: string; saved?: string; deleted?: string; error?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { filter = "", per, page, saved, deleted, error } = await searchParams;
  const renderId = crypto.randomUUID();
  const all = await getRequests();
  const requests = filter === "order" || filter === "enquiry" ? all.filter((r) => r.kind === filter) : all;
  const count = (kind?: string) => (kind ? all.filter((r) => r.kind === kind).length : all.length);
  const paging = readPaging(requests.length, per, page);
  const pageRows = requests.slice(paging.start, paging.start + paging.perPage);
  const filterParams = new URLSearchParams(filter ? { filter } : {});
  const newCount = all.filter((r) => (r.status ?? "new") === "new").length;

  return (
    <section className="admin-page">
      <div className="admin-head">
        <h1>Orders &amp; enquiries</h1>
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

      {requests.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table admin-request-table">
            <thead><tr><th className="is-center">S.No</th><th>ID</th><th>Type</th><th>Date</th><th>Customer</th><th>Details</th><th>Total</th><th>Payment</th><th>Status</th><th className="is-right">Actions</th></tr></thead>
            <tbody>
              {pageRows.map((r, index) => {
                const status = r.status ?? "new";
                return (
                  <tr key={r.id} id={r.id} className={`is-${status}`}>
                    <td className="is-center admin-table-no">{paging.start + index + 1}</td>
                    <td><b className="admin-table-id">{r.id}</b></td>
                    <td><span className={`request-kind is-${r.kind}`}>{r.kind === "order" ? "Order" : "Enquiry"}</span></td>
                    <td className="admin-table-muted">{new Date(r.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</td>
                    <td>
                      <div className="admin-table-customer">
                        <b>{r.name}</b>
                        {r.phone && <a href={`tel:${r.phone}`}>{r.phone}</a>}
                        {r.email && <a href={`mailto:${r.email}`}>{r.email}</a>}
                      </div>
                    </td>
                    <td className="admin-table-details">
                      {r.subject && <b>{r.subject}</b>}
                      {r.message && <p>{r.message}</p>}
                      {r.items && (
                        <ul>
                          {r.items.map((item) => <li key={item.id}>{item.name} ({item.id.toUpperCase()}) × {item.quantity} = ₹{(item.price * item.quantity).toLocaleString("en-IN")}</li>)}
                        </ul>
                      )}
                    </td>
                    <td className="admin-table-price">{r.total ? <b>₹{r.total.toLocaleString("en-IN")}</b> : <span className="admin-table-muted">—</span>}</td>
                    <td>
                      {r.kind === "order" ? (
                        <div className="pay-cell">
                          <span className={`pay-chip is-${r.payment?.status ?? "unpaid"}`}>{r.payment?.status === "verified" ? "✓ Verified" : r.payment?.status === "claimed" ? "Paid · check" : "Not paid"}</span>
                          {r.payment?.utr && <small>UTR {r.payment.utr}</small>}
                          {r.payment?.claimedAt && <small>{new Date(r.payment.claimedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" })}</small>}
                        </div>
                      ) : <span className="admin-table-muted">—</span>}
                    </td>
                    <td>
                      <form action={updateRequestStatusAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="returnFilter" value={filter} />
                        <StatusSelect value={status} statuses={REQUEST_STATUSES} />
                      </form>
                    </td>
                    <td className="is-right">
                      <RowMenu>
                        {r.kind === "order" && (
                          <form action={setPaymentVerifiedAction}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="returnFilter" value={filter} />
                            <input type="hidden" name="verified" value={r.payment?.status === "verified" ? "0" : "1"} />
                            <button type="submit" className="row-menu-item">{r.payment?.status === "verified" ? "Undo payment verified" : "Mark payment verified"}</button>
                          </form>
                        )}
                        <form action={deleteRequestAction}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="returnFilter" value={filter} />
                          <ConfirmSubmit className="row-menu-item is-delete" label="Delete" message={`Are you sure you want to delete ${r.id}?`} />
                        </form>
                      </RowMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      {requests.length > 0 ? (
        <AdminPagination basePath="/admin/requests" params={filterParams} total={requests.length} perPage={paging.perPage} current={paging.current} pages={paging.pages} />
      ) : <p className="admin-empty">No {filter === "order" ? "orders" : filter === "enquiry" ? "enquiries" : "orders or enquiries"} yet.</p>}
    </section>
  );
}

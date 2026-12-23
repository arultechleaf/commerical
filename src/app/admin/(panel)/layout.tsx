import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/adminAuth";
import { getRequests } from "@/lib/requestStore";
import AdminSidebar from "@/components/admin/AdminSidebar";

// Every admin page except login: side menu on the left, the page on the right.
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const requests = await getRequests();
  const newRequests = requests.filter((request) => (request.status ?? "new") === "new").length;

  return (
    <div className="admin-shell">
      <AdminSidebar newRequests={newRequests} />
      <div className="admin-main">{children}</div>
    </div>
  );
}

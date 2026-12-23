"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, Images, LayoutDashboard, LogOut, MessageCircle, Package, PlusCircle, Store, Image as ImageIcon } from "lucide-react";
import { logout } from "@/app/admin/actions";

const links = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", Icon: Package },
  { href: "/admin/add", label: "Add product", Icon: PlusCircle },
  { href: "/admin/trending", label: "Trending", Icon: Flame },
  { href: "/admin/requests", label: "Orders & enquiries", Icon: MessageCircle, badge: "requests" },
  { href: "/admin/home-images", label: "Scrolling images", Icon: Images },
  { href: "/admin/categories", label: "Banner & categories", Icon: ImageIcon },
] as const;

export default function AdminSidebar({ newRequests }: { newRequests: number }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <aside className="admin-sidebar" aria-label="Admin menu">
      <div className="admin-sidebar-title">
        <b>Mithu Admin</b>
        <small>Manage your shop</small>
      </div>
      <nav className="admin-sidebar-nav">
        {links.map(({ href, label, Icon, ...rest }) => (
          <Link key={href} href={href} className={isActive(href) ? "is-active" : ""} aria-current={isActive(href) ? "page" : undefined}>
            <Icon size={18} />
            <span>{label}</span>
            {"badge" in rest && newRequests > 0 && <em>{newRequests}</em>}
          </Link>
        ))}
      </nav>
      <div className="admin-sidebar-foot">
        <Link href="/" target="_blank"><Store size={18} /><span>View shop</span></Link>
        <form action={logout}>
          <button type="submit"><LogOut size={18} /><span>Log out</span></button>
        </form>
      </div>
    </aside>
  );
}

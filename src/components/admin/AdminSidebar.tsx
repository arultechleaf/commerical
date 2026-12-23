"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, Flame, Image as ImageIcon, Images, LayoutDashboard, LogOut, MessageCircle, Package, PlusCircle, type LucideIcon } from "lucide-react";
import { logout } from "@/app/admin/actions";

type NavLink = { href: string; label: string; Icon: LucideIcon; badge?: boolean };

const groups: { title: string; links: NavLink[] }[] = [
  { title: "Overview", links: [{ href: "/admin", label: "Dashboard", Icon: LayoutDashboard }] },
  {
    title: "Catalog",
    links: [
      { href: "/admin/products", label: "Products", Icon: Package },
      { href: "/admin/add", label: "Add product", Icon: PlusCircle },
      { href: "/admin/trending", label: "Trending", Icon: Flame },
    ],
  },
  { title: "Sales", links: [{ href: "/admin/requests", label: "Orders & enquiries", Icon: MessageCircle, badge: true }] },
  {
    title: "Storefront",
    links: [
      { href: "/admin/home-images", label: "Scrolling images", Icon: Images },
      { href: "/admin/categories", label: "Banner & categories", Icon: ImageIcon },
    ],
  },
];

export default function AdminSidebar({ newRequests }: { newRequests: number }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <aside className="admin-sidebar" aria-label="Admin menu">
      <div className="admin-sidebar-brand">
        <span className="admin-sidebar-logo" aria-hidden="true">M</span>
        <span><b>Mithu Cute Corner</b><small>Admin</small></span>
      </div>
      <nav className="admin-sidebar-nav">
        {groups.map((group) => (
          <div className="admin-sidebar-group" key={group.title}>
            <p>{group.title}</p>
            {group.links.map(({ href, label, Icon, badge }) => {
              const active = isActive(href);
              return (
                <Link key={href} href={href} className={active ? "is-active" : ""} aria-current={active ? "page" : undefined}>
                  <Icon size={17} strokeWidth={1.9} />
                  <span>{label}</span>
                  {badge && newRequests > 0 && <em aria-label={`${newRequests} new`}>{newRequests}</em>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="admin-sidebar-foot">
        <Link href="/" target="_blank"><ExternalLink size={17} strokeWidth={1.9} /><span>View shop</span></Link>
        <form action={logout}>
          <button type="submit"><LogOut size={17} strokeWidth={1.9} /><span>Log out</span></button>
        </form>
      </div>
    </aside>
  );
}

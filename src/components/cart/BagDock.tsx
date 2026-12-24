"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronUp, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { removeFromCart, setQuantity } from "@/redux/slices/cartSlice";
import { openBag } from "@/redux/slices/uiSlice";
import type { Product } from "@/types/product";

const fmt = (value: number) => `₹${value.toLocaleString("en-IN")}`;

// Small side bag: shows what the customer has picked so far while they keep shopping.
export default function BagDock() {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const cart = useAppSelector((state) => state.cart);
  const drawerOpen = useAppSelector((state) => state.ui.bagOpen);
  const [products, setProducts] = useState<Product[]>([]);
  // Starts folded on phones so it does not cover the page.
  const [open, setOpen] = useState(() => typeof window === "undefined" || window.innerWidth > 600);
  const missing = cart.some((line) => !products.some((item) => item.id === line.productId));

  useEffect(() => {
    if (!missing) return;
    let alive = true;
    fetch("/api/products").then((response) => response.json()).then((list: Product[]) => { if (alive) setProducts(list); }).catch(() => {});
    return () => { alive = false; };
  }, [missing]);

  const lines = cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId);
    return product ? [{ product, quantity: line.quantity }] : [];
  });
  const pieces = cart.reduce((total, line) => total + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);

  if (!cart.length || drawerOpen || pathname === "/cart" || pathname.startsWith("/admin")) return null;

  // Rendered on the page body: inside the sticky header it could not sit above the chat helper.
  return createPortal(
    <aside className={`bag-dock${open ? " is-open" : ""}`} aria-label="Your picks">
      <button type="button" className="bag-dock-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="bag-dock-icon"><ShoppingBag size={18} /><b>{pieces}</b></span>
        <span className="bag-dock-title">My picks<small>{lines.length} {lines.length === 1 ? "product" : "products"} · {fmt(total)}</small></span>
        {open ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
      </button>
      {open && (
        <ul className="bag-dock-list">
          {lines.map(({ product, quantity }) => (
            <li key={product.id}>
              <span className="bag-dock-photo" style={{ backgroundImage: `url("${product.image}")` }} />
              <div className="bag-dock-copy">
                <span className="bag-dock-name">{product.name}</span>
                <strong>{fmt(product.price * quantity)}</strong>
                <div className="bag-dock-qty">
                  <button type="button" aria-label={`Decrease ${product.name}`} disabled={quantity <= 1} onClick={() => dispatch(setQuantity({ productId: product.id, quantity: quantity - 1 }))}><Minus size={12} /></button>
                  <span>{quantity}</span>
                  <button type="button" aria-label={`Increase ${product.name}`} onClick={() => dispatch(setQuantity({ productId: product.id, quantity: quantity + 1 }))}><Plus size={12} /></button>
                </div>
              </div>
              <button type="button" className="bag-dock-remove" aria-label={`Remove ${product.name}`} onClick={() => dispatch(removeFromCart(product.id))}><X size={15} /></button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="bag-dock-book" onClick={() => dispatch(openBag())}>
        Book {pieces} {pieces === 1 ? "item" : "items"} · {fmt(total)}
      </button>
    </aside>,
    document.body,
  );
}

"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import CartContent from "@/components/cart/CartContent";
import { useAppSelector } from "@/redux/hooks";
import type { Product } from "@/types/product";

export default function BagDrawer({ onClose }: { onClose: () => void }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const count = useAppSelector((state) => state.cart.reduce((total, line) => total + line.quantity, 0));

  useEffect(() => {
    let alive = true;
    fetch("/api/products").then((response) => response.json()).then((list: Product[]) => { if (alive) setProducts(list); }).catch(() => { if (alive) setProducts([]); });
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { alive = false; document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  return createPortal(
    <div className="bk-overlay" onClick={onClose}>
      <div className="bk-panel bag-drawer" role="dialog" aria-modal="true" aria-label="My bag" onClick={(event) => event.stopPropagation()} onClickCapture={(event) => { if ((event.target as HTMLElement).closest('a[href^="/"]')) onClose(); }}>
        <div className="bk-top">
          <h2>My Bag {count > 0 && <small>({count})</small>}</h2>
          <button type="button" className="bk-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        {products ? <CartContent products={products} /> : <p className="bag-loading">Loading your bag…</p>}
      </div>
    </div>,
    document.body,
  );
}

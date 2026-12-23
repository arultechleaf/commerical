"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { Minus, Plus, Trash2 } from "lucide-react";
import { storeInfo } from "@/data/storeInfo";
import type { Product } from "@/types/product";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { clearCart, removeFromCart, setQuantity } from "@/redux/slices/cartSlice";

export default function CartContent({ products }: { products: Product[] }) {
  const dispatch = useAppDispatch();
  const cart = useAppSelector((state) => state.cart);
  const lines = cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId);
    return product ? [{ product, quantity: line.quantity }] : [];
  });
  // Products the customer has unticked; everything else in the bag is booked.
  const [skipped, setSkipped] = useState<string[]>([]);
  const chosen = lines.filter((line) => !skipped.includes(line.product.id));
  const allChosen = chosen.length === lines.length;
  const pieces = chosen.reduce((total, line) => total + line.quantity, 0);
  const subtotal = chosen.reduce((total, line) => total + line.product.price * line.quantity, 0);
  const toggle = (id: string) => setSkipped((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<{ id: string; whatsapp: string; total: number } | null>(null);

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "");
    const phone = String(data.get("phone") ?? "");
    const note = String(data.get("note") ?? "").trim();
    if (!chosen.length) { setError("Please tick at least one product to book."); return; }
    // Open the WhatsApp tab right away (browsers block tabs opened after waiting for the server).
    const whatsappTab = window.open("", "_blank");
    setPlacing(true);
    setError("");
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "order", name, phone, message: note || undefined, items: chosen.map((line) => ({ id: line.product.id, quantity: line.quantity })) }),
      });
      const saved = await response.json();
      if (!response.ok) throw new Error(saved.error || "Could not place your order.");
      const text = [
        `Hi ${storeInfo.name}! I'd like to book these 🛍️`,
        `Booking no: ${saved.id}`,
        "",
        ...saved.items.map((item: { id: string; name: string; price: number; quantity: number }, index: number) => `${index + 1}. ${item.name} (${item.id.toUpperCase()}) × ${item.quantity} = ₹${(item.price * item.quantity).toLocaleString("en-IN")}`),
        "",
        `Total: ₹${saved.total.toLocaleString("en-IN")}`,
        "",
        `Name: ${name}`,
        `Phone: ${phone}`,
        ...(note ? [`Address / note: ${note}`] : []),
      ].join("\n");
      const whatsapp = `https://wa.me/${storeInfo.whatsapp}?text=${encodeURIComponent(text)}`;
      if (whatsappTab) whatsappTab.location.assign(whatsapp);
      else window.location.assign(whatsapp);
      setPlaced({ id: saved.id, total: saved.total, whatsapp });
      for (const line of chosen) dispatch(removeFromCart(line.product.id));
      setSkipped([]);
    } catch (err) {
      whatsappTab?.close();
      setError(err instanceof Error ? err.message : "Could not place your order.");
    } finally {
      setPlacing(false);
    }
  }

  if (placed) {
    return (
      <div className="empty-state">
        <span className="empty-state-icon">♡</span>
        <h2>Booking sent!</h2>
        <p className="request-id">Your booking number: <strong>{placed.id}</strong></p>
        <p>Total ₹{placed.total.toLocaleString("en-IN")}. WhatsApp has opened with your list. Just press send, and we’ll confirm payment and delivery with you there.</p>
        <a className="button whatsapp-button" href={placed.whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Open WhatsApp again</a>
        <Link href="/shop" className="summary-back">Keep browsing</Link>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="empty-state">
        <span className="empty-state-icon">♡</span>
        <h2>Your bag is taking a little break</h2>
        <p>Find something lovely and it’ll be waiting here while you browse.</p>
        <Link href="/shop" className="button button-dark">Explore the collection</Link>
      </div>
    );
  }

  return (
    <div className="cart-layout">
      <div className="cart-lines">
        <div className="booking-list-head">
          <label className="booking-check">
            <input type="checkbox" checked={allChosen} onChange={() => setSkipped(allChosen ? lines.map((line) => line.product.id) : [])} />
            <span>Select all ({lines.length})</span>
          </label>
          <small>Tick the products you want to book</small>
        </div>
        {lines.map(({ product, quantity }) => (
          <article className={`cart-line${skipped.includes(product.id) ? " is-skipped" : ""}`} key={product.id}>
            <label className="booking-check booking-check-line">
              <input type="checkbox" checked={!skipped.includes(product.id)} onChange={() => toggle(product.id)} aria-label={`Book ${product.name}`} />
            </label>
            <Link href={`/products/${product.id}`} className="cart-line-photo" style={{ backgroundImage: `url("${product.image}")` }} aria-label={product.name} />
            <div className="cart-line-copy">
              <span className="eyebrow">{product.category}</span>
              <Link href={`/products/${product.id}`} className="product-title">{product.name}</Link>
              <span className="cart-unit-price">₹{product.price.toLocaleString("en-IN")} each</span>
              <div className="quantity-control">
                <button aria-label={`Decrease ${product.name} quantity`} disabled={quantity <= 1} onClick={() => dispatch(setQuantity({ productId: product.id, quantity: quantity - 1 }))}><Minus size={14} /></button>
                <span>{quantity}</span>
                <button aria-label={`Increase ${product.name} quantity`} onClick={() => dispatch(setQuantity({ productId: product.id, quantity: quantity + 1 }))}><Plus size={14} /></button>
              </div>
            </div>
            <div className="cart-line-end">
              <strong>₹{(product.price * quantity).toLocaleString("en-IN")}</strong>
              <button className="remove-line" aria-label={`Remove ${product.name}`} onClick={() => dispatch(removeFromCart(product.id))}><Trash2 size={16} /></button>
            </div>
          </article>
        ))}
        <button className="text-button clear-cart" onClick={() => dispatch(clearCart())}>Clear bag</button>
      </div>
      <aside className="cart-summary">
        <h2>Book your picks</h2>
        <div className="summary-row"><span>Selected</span><strong>{chosen.length} {chosen.length === 1 ? "product" : "products"} · {pieces} {pieces === 1 ? "piece" : "pieces"}</strong></div>
        <div className="summary-row summary-total"><span>Total</span><strong>₹{subtotal.toLocaleString("en-IN")}</strong></div>
        <p>Your list goes straight to us on WhatsApp. We confirm shipping and payment with you there.</p>
        <form className="order-form" onSubmit={placeOrder}>
          <input name="name" required maxLength={100} autoComplete="name" placeholder="Your name" aria-label="Your name" />
          <input name="phone" type="tel" required maxLength={30} autoComplete="tel" placeholder="Phone number" aria-label="Phone number" />
          <textarea name="note" rows={2} maxLength={500} placeholder="Delivery address or note (optional)" aria-label="Delivery address or note" />
          {error && <p className="form-status error" role="alert">{error}</p>}
          <button className="button whatsapp-button summary-cta" type="submit" disabled={placing || !chosen.length}>
            <WhatsAppIcon /> {placing ? "Opening WhatsApp..." : chosen.length ? `Book ${chosen.length} on WhatsApp` : "Tick a product to book"}
          </button>
        </form>
        <Link href="/enquiry" className="summary-back">Or enquire about these items</Link>
        <Link href="/shop" className="summary-back">Keep browsing</Link>
        <small>We confirm payment and delivery with you on WhatsApp. No online payment is taken here.</small>
      </aside>
    </div>
  );
}

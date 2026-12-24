"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { Minus, Plus, Trash2 } from "lucide-react";
import UpiPayment from "./UpiPayment";
import { bookingWhatsApp, openWhatsApp, reportPayment, type PendingBooking } from "@/lib/bookingMessage";
import OrderConfirmed from "./OrderConfirmed";
import { closeBag } from "@/redux/slices/uiSlice";
import type { Product } from "@/types/product";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { clearCart, removeFromCart, setQuantity } from "@/redux/slices/cartSlice";

export default function CartContent({ products }: { products: Product[] }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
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
  const mrp = chosen.reduce((total, line) => total + Math.max(line.product.compareAtPrice ?? 0, line.product.price) * line.quantity, 0);
  const toggle = (id: string) => setSkipped((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<{ id: string; whatsapp: string; total: number; products: number; pieces: number; paid: boolean } | null>(null);

  const [pending, setPending] = useState<PendingBooking | null>(null);

  // Steps 1-2: save the booking, then show the UPI payment step.
  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "");
    const phone = String(data.get("phone") ?? "");
    const note = String(data.get("note") ?? "").trim();
    if (!chosen.length) { setError("Please tick at least one product to book."); return; }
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
      setPending({ id: saved.id, total: saved.total, items: saved.items, name, phone, note });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place your order.");
    } finally {
      setPlacing(false);
    }
  }

  // Step 3: the customer says they paid; send the booking on WhatsApp and celebrate.
  // paid = false: "Skip · Pay later"; the booking stays Not paid in admin.
  function paid(reference: string, isPaid = true) {
    if (!pending) return;
    const whatsapp = bookingWhatsApp(pending, reference, isPaid);
    openWhatsApp(whatsapp);
    if (isPaid) reportPayment(pending, reference);
    const bookedPieces = pending.items.reduce((sum, item) => sum + item.quantity, 0);
    setPlaced({ id: pending.id, total: pending.total, whatsapp, products: pending.items.length, pieces: bookedPieces, paid: isPaid });
    for (const item of pending.items) dispatch(removeFromCart(item.id));
    setSkipped([]);
    setPending(null);
  }

  if (placed) {
    return (
      <div className="oc-wrap"><OrderConfirmed {...placed} onContinue={() => { setPlaced(null); dispatch(closeBag()); router.push("/shop"); }} /></div>
    );
  }

  if (pending) {
    return <div className="oc-wrap"><UpiPayment id={pending.id} total={pending.total} onPaid={paid} onSkip={() => paid("", false)} onBack={() => setPending(null)} /></div>;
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

  const fmt = (value: number) => `₹${value.toLocaleString("en-IN")}`;

  return (
    <form className="mk-layout" onSubmit={placeOrder}>
      <div className="mk-main">
        <div className="mk-steps" aria-label="Booking steps">
          <span className="is-on">1 · Bag</span><i /><span>2 · Details</span><i /><span>3 · WhatsApp</span>
        </div>

        <div className="mk-card mk-head">
          <h1>My Bag <small>({lines.length} {lines.length === 1 ? "item" : "items"})</small></h1>
          <label className="mk-check">
            <input type="checkbox" checked={allChosen} onChange={() => setSkipped(allChosen ? lines.map((line) => line.product.id) : [])} />
            <span>Select all</span>
          </label>
        </div>

        <div className="mk-card mk-items">
          {lines.map(({ product, quantity }) => {
            const off = product.compareAtPrice && product.compareAtPrice > product.price ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
            const isSkipped = skipped.includes(product.id);
            return (
              <article className={`mk-item${isSkipped ? " is-skipped" : ""}`} key={product.id}>
                <label className="mk-check mk-item-check">
                  <input type="checkbox" checked={!isSkipped} onChange={() => toggle(product.id)} aria-label={`Book ${product.name}`} />
                </label>
                <div className="mk-item-left">
                  <Link href={`/products/${product.id}`} className="mk-photo" style={{ backgroundImage: `url("${product.image}")` }} aria-label={product.name} />
                  <div className="mk-qty">
                    <button type="button" aria-label={`Decrease ${product.name} quantity`} disabled={quantity <= 1} onClick={() => dispatch(setQuantity({ productId: product.id, quantity: quantity - 1 }))}><Minus size={14} /></button>
                    <span>{quantity}</span>
                    <button type="button" aria-label={`Increase ${product.name} quantity`} onClick={() => dispatch(setQuantity({ productId: product.id, quantity: quantity + 1 }))}><Plus size={14} /></button>
                  </div>
                </div>
                <div className="mk-item-body">
                  <Link href={`/products/${product.id}`} className="mk-name">{product.name}</Link>
                  <span className="mk-meta">{product.category} · {product.material}</span>
                  <div className="mk-price">
                    {off > 0 && <s>{fmt(product.compareAtPrice! * quantity)}</s>}
                    <strong>{fmt(product.price * quantity)}</strong>
                    {off > 0 && <em>{off}% off</em>}
                  </div>
                  <span className="mk-delivery">✓ Free delivery · Confirmed on WhatsApp</span>
                  <div className="mk-actions">
                    <button type="button" onClick={() => toggle(product.id)}>{isSkipped ? "Add to booking" : "Skip for now"}</button>
                    <button type="button" onClick={() => dispatch(removeFromCart(product.id))}><Trash2 size={14} /> Remove</button>
                  </div>
                </div>
              </article>
            );
          })}
          <div className="mk-items-foot">
            <Link href="/shop">+ Add more items</Link>
            <button type="button" onClick={() => dispatch(clearCart())}>Clear bag</button>
          </div>
        </div>

        <div className="mk-card mk-address">
          <h2><span>2</span> Delivery details</h2>
          <div className="mk-fields">
            <label>Full name<input name="name" required maxLength={100} autoComplete="name" placeholder="Your name" /></label>
            <label>Mobile number<input name="phone" type="tel" required maxLength={30} autoComplete="tel" placeholder="10-digit mobile number" /></label>
            <label className="mk-wide">Address / note<textarea name="note" rows={3} maxLength={500} placeholder="House no, street, area, city, pincode (optional)" /></label>
          </div>
        </div>
      </div>

      <aside className="mk-side">
        <div className="mk-card mk-summary">
          <h2>Price details</h2>
          <div className="mk-row"><span>Price ({pieces} {pieces === 1 ? "item" : "items"})</span><span>{fmt(mrp)}</span></div>
          <div className="mk-row"><span>Discount</span><span className="mk-green">− {fmt(mrp - subtotal)}</span></div>
          <div className="mk-row"><span>Delivery charges</span><span className="mk-green">FREE</span></div>
          <div className="mk-row mk-total"><span>Total amount</span><span>{fmt(subtotal)}</span></div>
          {mrp > subtotal && <p className="mk-save">You will save {fmt(mrp - subtotal)} on this booking 🎉</p>}
        </div>
        <div className="mk-trust">
          <span>🔒 No online payment here</span>
          <span>💬 Confirmed on WhatsApp</span>
          <span>🚚 Delivery across India</span>
        </div>
        <Link href="/enquiry" className="mk-link">Have a question? Enquire about these items</Link>
      </aside>

      <div className="mk-bar">
        <div className="mk-bar-total">
          {mrp > subtotal && <s>{fmt(mrp)}</s>}
          <strong>{fmt(subtotal)}</strong>
          <small>{chosen.length} selected</small>
        </div>
        {error && <p className="form-status error" role="alert">{error}</p>}
        <button className="mk-book" type="submit" disabled={placing || !chosen.length}>
          <WhatsAppIcon /> {placing ? "Saving..." : chosen.length ? "Continue to pay" : "Select an item"}
        </button>
      </div>
    </form>
  );
}

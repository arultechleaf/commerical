"use client";

import { FormEvent, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, X } from "lucide-react";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { storeInfo } from "@/data/storeInfo";
import type { Product } from "@/types/product";

const fmt = (value: number) => `₹${value.toLocaleString("en-IN")}`;

export default function BookNow({ product }: { product: Product }) {
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<{ id: string; total: number; whatsapp: string } | null>(null);

  const mrpEach = Math.max(product.compareAtPrice ?? 0, product.price);
  const total = product.price * quantity;
  const mrp = mrpEach * quantity;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [open]);

  function close() {
    setOpen(false);
    setPlaced(null);
    setError("");
  }

  async function book(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "");
    const phone = String(data.get("phone") ?? "");
    const note = String(data.get("note") ?? "").trim();
    // Open the tab now: browsers block tabs opened after waiting for the server.
    const whatsappTab = window.open("", "_blank");
    setPlacing(true);
    setError("");
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "order", name, phone, message: note || undefined, items: [{ id: product.id, quantity }] }),
      });
      const saved = await response.json();
      if (!response.ok) throw new Error(saved.error || "Could not place your booking.");
      const text = [
        `Hi ${storeInfo.name}! I'd like to book this 🛍️`,
        `Booking no: ${saved.id}`,
        "",
        `${product.name} (${product.id.toUpperCase()}) × ${quantity} = ${fmt(saved.total)}`,
        "",
        `Name: ${name}`,
        `Phone: ${phone}`,
        ...(note ? [`Address / note: ${note}`] : []),
      ].join("\n");
      const whatsapp = `https://wa.me/${storeInfo.whatsapp}?text=${encodeURIComponent(text)}`;
      if (whatsappTab) whatsappTab.location.assign(whatsapp);
      else window.location.assign(whatsapp);
      setPlaced({ id: saved.id, total: saved.total, whatsapp });
    } catch (err) {
      whatsappTab?.close();
      setError(err instanceof Error ? err.message : "Could not place your booking.");
    } finally {
      setPlacing(false);
    }
  }

  return (
    <>
      <button type="button" className="button bk-open" onClick={() => setOpen(true)}>
        <WhatsAppIcon /> Book now
      </button>
      {open && createPortal(
        <div className="bk-overlay" onClick={close}>
          <div className="bk-panel" role="dialog" aria-modal="true" aria-label={`Book ${product.name}`} onClick={(event) => event.stopPropagation()}>
            <div className="bk-top">
              <h2>{placed ? "Booking sent!" : "Book this item"}</h2>
              <button type="button" className="bk-close" onClick={close} aria-label="Close"><X size={20} /></button>
            </div>

            {placed ? (
              <div className="bk-done">
                <span className="bk-done-icon">✓</span>
                <p>Booking number <strong>{placed.id}</strong></p>
                <p>Total {fmt(placed.total)}. WhatsApp has opened with your booking. Just press <b>send</b>, and we’ll confirm payment and delivery with you there.</p>
                <a className="bk-submit" href={placed.whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Open WhatsApp again</a>
                <button type="button" className="bk-link" onClick={close}>Continue shopping</button>
              </div>
            ) : (
              <form className="bk-form" onSubmit={book}>
                <div className="bk-item">
                  <span className="bk-photo" style={{ backgroundImage: `url("${product.image}")` }} />
                  <div className="bk-item-copy">
                    <strong>{product.name}</strong>
                    <span className="bk-price">
                      {mrpEach > product.price && <s>{fmt(mrpEach)}</s>}
                      <b>{fmt(product.price)}</b>
                      {mrpEach > product.price && <em>{Math.round((1 - product.price / mrpEach) * 100)}% off</em>}
                    </span>
                    <div className="mk-qty">
                      <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}><Minus size={14} /></button>
                      <span>{quantity}</span>
                      <button type="button" aria-label="Increase quantity" disabled={quantity >= 20} onClick={() => setQuantity(quantity + 1)}><Plus size={14} /></button>
                    </div>
                  </div>
                </div>

                <h3><span>1</span> Delivery details</h3>
                <div className="mk-fields">
                  <label>Full name<input name="name" required maxLength={100} autoComplete="name" placeholder="Your name" /></label>
                  <label>Mobile number<input name="phone" type="tel" required maxLength={30} autoComplete="tel" placeholder="10-digit mobile number" /></label>
                  <label className="mk-wide">Address / note<textarea name="note" rows={2} maxLength={500} placeholder="House no, street, area, city, pincode (optional)" /></label>
                </div>

                <h3><span>2</span> Price details</h3>
                <div className="bk-summary">
                  <div className="mk-row"><span>Price ({quantity} {quantity === 1 ? "item" : "items"})</span><span>{fmt(mrp)}</span></div>
                  {mrp > total && <div className="mk-row"><span>Discount</span><span className="mk-green">− {fmt(mrp - total)}</span></div>}
                  <div className="mk-row"><span>Delivery charges</span><span className="mk-green">FREE</span></div>
                  <div className="mk-row mk-total"><span>Total amount</span><span>{fmt(total)}</span></div>
                </div>

                {error && <p className="form-status error" role="alert">{error}</p>}
                <button className="bk-submit" type="submit" disabled={placing}>
                  <WhatsAppIcon /> {placing ? "Opening WhatsApp..." : `Book on WhatsApp · ${fmt(total)}`}
                </button>
                <small className="bk-note">🔒 No online payment here. We confirm payment and delivery with you on WhatsApp.</small>
              </form>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

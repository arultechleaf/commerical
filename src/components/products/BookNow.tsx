"use client";

import { FormEvent, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, X } from "lucide-react";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { storeInfo } from "@/data/storeInfo";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { removeFromCart } from "@/redux/slices/cartSlice";
import type { Product } from "@/types/product";

const fmt = (value: number) => `₹${value.toLocaleString("en-IN")}`;
const mrpOf = (item: Product) => Math.max(item.compareAtPrice ?? 0, item.price);
type Line = { id: string; quantity: number };

export default function BookNow({ product }: { product: Product }) {
  const dispatch = useAppDispatch();
  const cart = useAppSelector((state) => state.cart);
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([{ id: product.id, quantity: 1 }]);
  const [catalog, setCatalog] = useState<Product[]>([product]);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<{ id: string; total: number; whatsapp: string } | null>(null);

  const find = (id: string) => catalog.find((item) => item.id === id);
  const chosen = lines.flatMap((line) => { const item = find(line.id); return item ? [{ item, quantity: line.quantity }] : []; });
  const pieces = chosen.reduce((sum, line) => sum + line.quantity, 0);
  const total = chosen.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
  const mrp = chosen.reduce((sum, line) => sum + mrpOf(line.item) * line.quantity, 0);

  // Ideas to add: the customer's other bag picks first, then the same category, then the rest.
  const taken = new Set(lines.map((line) => line.id));
  const fromBag = cart.flatMap((line) => { const item = find(line.productId); return item && !taken.has(item.id) ? [item] : []; });
  const bagIds = new Set(fromBag.map((item) => item.id));
  const similar = catalog.filter((item) => !taken.has(item.id) && !bagIds.has(item.id)).sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category));
  const ideas = [...fromBag, ...similar].slice(0, 12);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetch("/api/products").then((response) => response.json()).then((list: Product[]) => { if (alive && list.length) setCatalog(list); }).catch(() => {});
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { alive = false; document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [open]);

  function close() {
    setOpen(false);
    if (placed) setLines([{ id: product.id, quantity: 1 }]);
    setPlaced(null);
    setError("");
  }

  const add = (id: string) => setLines((list) => [...list, { id, quantity: 1 }]);
  const remove = (id: string) => setLines((list) => list.filter((line) => line.id !== id));
  const change = (id: string, quantity: number) => setLines((list) => list.map((line) => (line.id === id ? { ...line, quantity: Math.min(20, Math.max(1, quantity)) } : line)));

  async function book(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!chosen.length) { setError("Please add at least one item."); return; }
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
        body: JSON.stringify({ kind: "order", name, phone, message: note || undefined, items: chosen.map((line) => ({ id: line.item.id, quantity: line.quantity })) }),
      });
      const saved = await response.json();
      if (!response.ok) throw new Error(saved.error || "Could not place your booking.");
      const text = [
        `Hi ${storeInfo.name}! I'd like to book ${chosen.length > 1 ? "these" : "this"} 🛍️`,
        `Booking no: ${saved.id}`,
        "",
        ...saved.items.map((item: { id: string; name: string; price: number; quantity: number }, index: number) => `${index + 1}. ${item.name} (${item.id.toUpperCase()}) × ${item.quantity} = ${fmt(item.price * item.quantity)}`),
        "",
        `Total: ${fmt(saved.total)}`,
        "",
        `Name: ${name}`,
        `Phone: ${phone}`,
        ...(note ? [`Address / note: ${note}`] : []),
      ].join("\n");
      const whatsapp = `https://wa.me/${storeInfo.whatsapp}?text=${encodeURIComponent(text)}`;
      if (whatsappTab) whatsappTab.location.assign(whatsapp);
      else window.location.assign(whatsapp);
      setPlaced({ id: saved.id, total: saved.total, whatsapp });
      for (const line of chosen) dispatch(removeFromCart(line.item.id));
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
          <div className="bk-panel" role="dialog" aria-modal="true" aria-label="Book items" onClick={(event) => event.stopPropagation()}>
            <div className="bk-top">
              <h2>{placed ? "Booking sent!" : <>Book items <small>({pieces})</small></>}</h2>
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
                <div className="bk-lines">
                  {chosen.length ? chosen.map(({ item, quantity }) => (
                    <div className="bk-item" key={item.id}>
                      <span className="bk-photo" style={{ backgroundImage: `url("${item.image}")` }} />
                      <div className="bk-item-copy">
                        <strong>{item.name}</strong>
                        <span className="bk-price">
                          {mrpOf(item) > item.price && <s>{fmt(mrpOf(item) * quantity)}</s>}
                          <b>{fmt(item.price * quantity)}</b>
                          {mrpOf(item) > item.price && <em>{Math.round((1 - item.price / mrpOf(item)) * 100)}% off</em>}
                        </span>
                        <div className="mk-qty">
                          <button type="button" aria-label={`Decrease ${item.name}`} disabled={quantity <= 1} onClick={() => change(item.id, quantity - 1)}><Minus size={14} /></button>
                          <span>{quantity}</span>
                          <button type="button" aria-label={`Increase ${item.name}`} disabled={quantity >= 20} onClick={() => change(item.id, quantity + 1)}><Plus size={14} /></button>
                        </div>
                      </div>
                      <button type="button" className="bag-dock-remove bk-remove" aria-label={`Remove ${item.name}`} onClick={() => remove(item.id)}><X size={15} /></button>
                    </div>
                  )) : <p className="bk-empty">No items yet. Add something below 👇</p>}
                </div>

                {ideas.length > 0 && (
                  <div className="bk-more">
                    <h3><Plus size={14} /> Add more items</h3>
                    <div className="bk-ideas">
                      {ideas.map((item) => (
                        <div className="bk-idea" key={item.id}>
                          <span className="bk-idea-photo" style={{ backgroundImage: `url("${item.image}")` }}>{bagIds.has(item.id) && <i>In bag</i>}</span>
                          <span className="bk-idea-name">{item.name}</span>
                          <b>{fmt(item.price)}</b>
                          <button type="button" onClick={() => add(item.id)}><Plus size={13} /> Add</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <h3><span>1</span> Delivery details</h3>
                <div className="mk-fields">
                  <label>Full name<input name="name" required maxLength={100} autoComplete="name" placeholder="Your name" /></label>
                  <label>Mobile number<input name="phone" type="tel" required maxLength={30} autoComplete="tel" placeholder="10-digit mobile number" /></label>
                  <label className="mk-wide">Address / note<textarea name="note" rows={2} maxLength={500} placeholder="House no, street, area, city, pincode (optional)" /></label>
                </div>

                <h3><span>2</span> Price details</h3>
                <div className="bk-summary">
                  <div className="mk-row"><span>Price ({pieces} {pieces === 1 ? "item" : "items"})</span><span>{fmt(mrp)}</span></div>
                  {mrp > total && <div className="mk-row"><span>Discount</span><span className="mk-green">− {fmt(mrp - total)}</span></div>}
                  <div className="mk-row"><span>Delivery charges</span><span className="mk-green">FREE</span></div>
                  <div className="mk-row mk-total"><span>Total amount</span><span>{fmt(total)}</span></div>
                </div>

                {error && <p className="form-status error" role="alert">{error}</p>}
                <button className="bk-submit" type="submit" disabled={placing || !chosen.length}>
                  <WhatsAppIcon /> {placing ? "Opening WhatsApp..." : `Book ${pieces} on WhatsApp · ${fmt(total)}`}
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

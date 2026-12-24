"use client";

import { Check } from "lucide-react";
import { storeInfo } from "@/data/storeInfo";

// Fixed confetti pieces (no random values, so server and browser draw the same).
const COLORS = ["#c2185b", "#ffd54f", "#11834a", "#42a5f5", "#ff7043", "#ab47bc"];
const PIECES = Array.from({ length: 36 }, (_, i) => ({ left: (i * 37) % 100, delay: (i % 9) * 0.12, color: COLORS[i % COLORS.length], spin: i % 2 ? 1 : -1, size: 6 + (i % 4) * 2 }));

type Props = { id: string; products: number; pieces: number; total: number; whatsapp: string; paid?: boolean; onContinue: () => void };

// Thank-you card shown after a booking is sent on WhatsApp.
export default function OrderConfirmed({ id, products, pieces, total, whatsapp, paid = true, onContinue }: Props) {
  return (
    <div className="oc-card" role="status">
      <div className="oc-confetti" aria-hidden="true">
        {PIECES.map((piece, index) => (
          <i key={index} style={{ left: `${piece.left}%`, background: piece.color, width: piece.size, height: piece.size * 1.6, animationDelay: `${piece.delay}s`, ["--spin" as string]: piece.spin }} />
        ))}
      </div>
      <span className="oc-burst" aria-hidden="true">🎉</span>
      <span className="oc-check"><Check size={34} strokeWidth={3} /></span>
      <h2>Booking confirmed!</h2>
      <p className="oc-thanks">Thank you for your order!</p>
      <p className="oc-note">{paid ? "We’ll check your payment and confirm delivery with you on WhatsApp." : "Payment pending: we’ll share payment details with you on WhatsApp."}</p>
      <div className="oc-box">
        <div><span>Your picks</span><span>{products} {products === 1 ? "product" : "products"} · {pieces} {pieces === 1 ? "piece" : "pieces"}</span></div>
        <div className="oc-total"><span>{paid ? "Total" : "To pay"}</span><strong>₹{total.toLocaleString("en-IN")}</strong></div>
        <small>Booking no: {id}</small>
      </div>
      <button type="button" className="oc-continue" onClick={onContinue}>Continue shopping</button>
      <a className="oc-again" href={whatsapp} target="_blank" rel="noopener noreferrer">Didn’t open? Send on WhatsApp again</a>
      <span className="oc-brand">{storeInfo.name}</span>
    </div>
  );
}

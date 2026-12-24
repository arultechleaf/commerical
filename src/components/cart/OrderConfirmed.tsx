"use client";

import { Check } from "lucide-react";
import { storeInfo } from "@/data/storeInfo";

type Props = { id: string; products: number; pieces: number; total: number; whatsapp: string; onContinue: () => void };

// Thank-you card shown after a booking is sent on WhatsApp.
export default function OrderConfirmed({ id, products, pieces, total, whatsapp, onContinue }: Props) {
  return (
    <div className="oc-card" role="status">
      <span className="oc-check"><Check size={34} strokeWidth={3} /></span>
      <h2>Order confirmed!</h2>
      <p className="oc-thanks">Thank you for your order!</p>
      <p className="oc-note">We will message you on WhatsApp to confirm shipping and payment.</p>
      <div className="oc-box">
        <div><span>Your picks</span><span>{products} {products === 1 ? "product" : "products"} · {pieces} {pieces === 1 ? "piece" : "pieces"}</span></div>
        <div className="oc-total"><span>Total</span><strong>₹{total.toLocaleString("en-IN")}</strong></div>
        <small>Booking no: {id}</small>
      </div>
      <button type="button" className="oc-continue" onClick={onContinue}>Continue shopping</button>
      <a className="oc-again" href={whatsapp} target="_blank" rel="noopener noreferrer">Didn’t open? Send on WhatsApp again</a>
      <span className="oc-brand">{storeInfo.name}</span>
    </div>
  );
}

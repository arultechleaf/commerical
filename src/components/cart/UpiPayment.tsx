"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, ShieldCheck, Smartphone, X } from "lucide-react";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { storeInfo } from "@/data/storeInfo";

type Props = { id: string; total: number; onPaid: (reference: string) => void; onSkip: () => void; onBack: () => void };

// Payment step: UPI QR with the exact amount, then the customer confirms they have paid.
export default function UpiPayment({ id, total, onPaid, onSkip, onBack }: Props) {
  const upiLink = `upi://pay?${new URLSearchParams({ pa: storeInfo.upiId, pn: storeInfo.upiName, am: total.toFixed(2), cu: "INR", tn: `Mithu booking ${id}` }).toString()}`;
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [reference, setReference] = useState("");

  useEffect(() => {
    QRCode.toDataURL(upiLink, { width: 480, margin: 1, errorCorrectionLevel: "M" }).then(setQr).catch(() => setQr(""));
  }, [upiLink]);

  async function copyId() {
    try { await navigator.clipboard.writeText(storeInfo.upiId); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  }

  return (
    <div className="upi-card">
      <button type="button" className="upi-cancel" onClick={onBack} aria-label="Cancel payment" title="Cancel"><X size={18} /></button>
      <span className="upi-step">Step 3 of 3 · Payment</span>
      <h2>Scan &amp; pay</h2>
      <p className="upi-amount">₹{total.toLocaleString("en-IN")}</p>
      <p className="upi-sub">Booking no: {id}</p>
      <div className="upi-qr">
        {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
        {qr ? <img src={qr} alt={`UPI QR code to pay ₹${total} to ${storeInfo.upiName}`} width={220} height={220} /> : <span className="upi-qr-wait" />}
      </div>
      <p className="upi-payee">{storeInfo.upiName}</p>
      <button type="button" className="upi-id" onClick={copyId}>
        UPI ID: <b>{storeInfo.upiId}</b> <Copy size={13} /> {copied && <em>Copied!</em>}
      </button>
      <div className="upi-apps">GPay · PhonePe · Paytm · any UPI app</div>
      <a className="upi-app-button" href={upiLink}><Smartphone size={17} /> Pay ₹{total.toLocaleString("en-IN")} in UPI app</a>
      <label className="upi-ref">
        UPI transaction ID (optional)
        <input value={reference} onChange={(event) => setReference(event.target.value.slice(0, 40))} placeholder="12-digit UTR / reference no" inputMode="numeric" />
      </label>
      <button type="button" className="bk-submit upi-done" onClick={() => onPaid(reference.trim())}>
        <WhatsAppIcon /> I have paid · Confirm on WhatsApp
      </button>
      <button type="button" className="upi-skip" onClick={onSkip}>Skip · Pay later</button>
      <p className="upi-safe"><ShieldCheck size={14} /> We check your payment and confirm the order on WhatsApp.</p>
    </div>
  );
}

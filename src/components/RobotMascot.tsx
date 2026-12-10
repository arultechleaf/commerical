"use client";

import Image from "next/image";
import { RotateCw, X } from "lucide-react";
import { useEffect, useState } from "react";
import MithuGirl from "@/components/MithuGirl";
import { storeInfo } from "@/data/storeInfo";
import type { Product } from "@/types/product";

const speechLines = [
  "Safe ah\npay pannalam 🔒",
  "Vanakkam!\nHow can I help? 👋",
  "Payment 100%\nsecure ✅",
  "Click me\nto chat!",
];

export default function RobotMascot({ products }: { products: Product[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [speechIndex, setSpeechIndex] = useState(0);
  const [isSpeechFading, setIsSpeechFading] = useState(false);
  const [productStart, setProductStart] = useState(0);
  const visibleProducts = products.length > 4
    ? [...products.slice(productStart), ...products.slice(0, productStart)].slice(0, 4)
    : products.slice(0, 4);
  const whatsappNumber = storeInfo.phone.replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Vanakkam! I need help with my order.")}`;

  useEffect(() => {
    const interval = window.setInterval(() => {
      setIsSpeechFading(true);
      window.setTimeout(() => {
        setSpeechIndex((current) => (current + 1) % speechLines.length);
        setIsSpeechFading(false);
      }, 300);
    }, 4000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <>
      <div className={`robot-chat${isOpen ? " open" : ""}`} aria-hidden={!isOpen}>
        <header className="robot-chat-title">
          <Image className="robot-chat-avatar" src="/logo/logo.jpg" alt="" width={48} height={48} loading="eager" />
          <div className="robot-chat-heading">
            <strong>LS Assistant</strong>
            <span><i /> Online · Tamil / English</span>
          </div>
          <button
            type="button"
            className="robot-chat-refresh"
            onClick={() => setProductStart((current) => products.length ? (current + 1) % products.length : 0)}
            aria-label="Show other products"
          >
            <RotateCw size={22} />
          </button>
          <button type="button" className="robot-chat-close" onClick={() => setIsOpen(false)} aria-label="Close assistant">
            <X size={25} />
          </button>
        </header>
        <div className="robot-assistant-products" aria-label="Recommended products">
          {visibleProducts.length ? visibleProducts.map((product) => (
            <a className="robot-product-card" href={`/products/${product.id}`} key={product.id}>
              <span className="robot-product-photo" style={{ backgroundImage: `url("${product.image}")` }} aria-hidden="true" />
              <span className="robot-product-info">
                <strong>{product.name}</strong>
                <span className="robot-product-price">
                  <b>₹{product.price.toLocaleString("en-IN")}</b>
                  {product.compareAtPrice && <del>₹{product.compareAtPrice.toLocaleString("en-IN")}</del>}
                </span>
              </span>
            </a>
          )) : <p className="robot-products-empty">Our products are being updated. Please check back soon.</p>}
        </div>
        <footer className="robot-assistant-footer">
          <a href={whatsappUrl} target="_blank" rel="noreferrer">
            <span aria-hidden="true">📱</span> Chat with us on WhatsApp
          </a>
        </footer>
      </div>

      <div className="robot-dock">
        <div className={`robot-bubble${isSpeechFading ? " fade" : ""}`} aria-live="polite">
          {speechLines[speechIndex]}
        </div>
        <button
          className="robot-art"
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-label={isOpen ? "Close Mithu chat" : "Open Mithu chat"}
          aria-expanded={isOpen}
        >
          <MithuGirl />
          <span className="robot-notes" aria-hidden="true"><i>♪</i><i>♫</i><i>♪</i></span>
        </button>
      </div>
    </>
  );
}

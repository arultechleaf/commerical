"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

// Product row for the home page. On phones it swipes sideways and shows arrows with a
// progress bar; on larger screens it is the normal product grid (see .product-swipe).
export default function ProductSwipe({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  // Visible part of the row, from 0 to 1.
  const [view, setView] = useState({ start: 0, size: 1 });

  useEffect(() => {
    const element = row.current;
    if (!element) return;
    const update = () => setView({ start: element.scrollLeft / element.scrollWidth, size: element.clientWidth / element.scrollWidth });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", update);
    };
  }, [children]);

  const move = (direction: 1 | -1) => {
    const element = row.current;
    const card = element?.firstElementChild;
    if (!element || !card) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * (card.clientWidth + 12) * 2, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <>
      <div className="product-grid product-swipe" ref={row}>{children}</div>
      {view.size < 0.99 && (
        <div className="swipe-controls">
          <button type="button" onClick={() => move(-1)} disabled={view.start < 0.01} aria-label={`Previous ${label}`}><ChevronLeft size={22} /></button>
          <span className="swipe-track" aria-hidden="true"><i style={{ left: `${view.start * 100}%`, width: `${view.size * 100}%` }} /></span>
          <button type="button" onClick={() => move(1)} disabled={view.start + view.size > 0.99} aria-label={`Next ${label}`}><ChevronRight size={22} /></button>
        </div>
      )}
    </>
  );
}

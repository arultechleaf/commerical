"use client";

import { MoreVertical } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

// Three-dot button that opens a small Edit / Delete menu for a table row.
// The menu stays mounted while closed (just hidden) so a Delete confirm box opened from it keeps working.
export default function RowMenu({ children, label = "Actions" }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<{ top: number; left: number; up: boolean }>({ top: 0, left: 0, up: false });
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      const target = event.target as Node;
      if (menu.current?.contains(target) || button.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const onScroll = () => setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  function toggle() {
    if (!open && button.current) {
      const rect = button.current.getBoundingClientRect();
      const up = window.innerHeight - rect.bottom < 140;
      setPlace({ top: up ? rect.top - 6 : rect.bottom + 6, left: rect.right, up });
    }
    setOpen((value) => !value);
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`row-menu-button${open ? " is-open" : ""}`}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <MoreVertical size={18} strokeWidth={2.2} />
      </button>
      <div
        ref={menu}
        role="menu"
        className={`row-menu${place.up ? " is-up" : ""}`}
        hidden={!open}
        style={{ top: place.top, left: place.left }}
        onClick={(event) => {
          // Close after picking a link; the Delete button opens its own confirm box.
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }}
      >
        {children}
      </div>
    </>
  );
}

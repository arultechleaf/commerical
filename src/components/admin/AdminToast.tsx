"use client";

import { useEffect, useState } from "react";

export default function AdminToast({ message, tone = "ok" }: { message: string; tone?: "ok" | "error" }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Drop the status flag from the URL so a refresh doesn't show the message again.
    const url = new URL(window.location.href);
    ["saved", "deleted", "error"].forEach((key) => url.searchParams.delete(key));
    window.history.replaceState(null, "", url);
    if (tone === "error") return;
    const timer = setTimeout(() => setVisible(false), 4000);
    return () => clearTimeout(timer);
  }, [tone]);

  if (!visible) return null;
  return (
    <div className={`admin-toast ${tone === "error" ? "is-error" : ""}`} role={tone === "error" ? "alert" : "status"}>
      <span>{message}</span>
      <button type="button" aria-label="Close" onClick={() => setVisible(false)}>×</button>
    </div>
  );
}

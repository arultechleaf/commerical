"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { makeStore, type AppStore } from "@/redux/store";
import { setCart, type CartLine } from "@/redux/slices/cartSlice";

const BAG_KEY = "mithu-bag";

export default function Providers({ children }: { children: ReactNode }) {
  const [store] = useState<AppStore>(makeStore);

  // Keep the bag in the browser so picks survive a refresh or a new visit.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BAG_KEY) ?? "[]");
      if (Array.isArray(saved)) {
        const lines = saved.filter((line): line is CartLine => typeof line?.productId === "string" && Number.isInteger(line?.quantity) && line.quantity > 0);
        if (lines.length) store.dispatch(setCart(lines));
      }
    } catch {}
    let last = store.getState().cart;
    return store.subscribe(() => {
      const cart = store.getState().cart;
      if (cart === last) return;
      last = cart;
      try { localStorage.setItem(BAG_KEY, JSON.stringify(cart)); } catch {}
    });
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}

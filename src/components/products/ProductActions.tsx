"use client";

import { Heart, ShoppingBag } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { addToCart, removeFromCart } from "@/redux/slices/cartSlice";
import { toggleWishlist } from "@/redux/slices/wishlistSlice";
import type { Product } from "@/types/product";
import BookNow from "./BookNow";

export default function ProductActions({ product }: { product: Product }) {
  const dispatch = useAppDispatch();
  const saved = useAppSelector((state) => state.wishlist.includes(product.id));
  const inBag = useAppSelector((state) => state.cart.some((line) => line.productId === product.id));
  return (
    <div className="detail-actions">
      <BookNow product={product} />
      <button className={`button button-dark${inBag ? " is-added" : ""}`} aria-pressed={inBag} onClick={() => dispatch(inBag ? removeFromCart(product.id) : addToCart(product.id))}>
        <ShoppingBag size={17} /> {inBag ? "✓ In bag · Remove" : "Add to bag"}
      </button>
      <button className={`button button-outline save-detail ${saved ? "is-saved" : ""}`} onClick={() => dispatch(toggleWishlist(product.id))}>
        <Heart size={17} fill={saved ? "currentColor" : "none"} /> {saved ? "Saved to wishlist" : "Add to wishlist"}
      </button>
    </div>
  );
}

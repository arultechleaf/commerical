"use client";

import Link from "next/link";
import { Heart, ShoppingCart } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { Product } from "@/types/product";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import ProductImage from "./ProductImage";
import { addToCart, removeFromCart } from "@/redux/slices/cartSlice";
import { isNewArrival } from "@/lib/isNew";
import { categories } from "@/data/categories";
import { toggleWishlist } from "@/redux/slices/wishlistSlice";

// showTrending: also show the Trending pill on products the admin has not marked (used for "Recently updated").
export default function ProductCard({ product, showTrending = false }: { product: Product; showTrending?: boolean }) {
  const trending = showTrending || Boolean(product.trending);
  const dispatch = useAppDispatch();
  const saved = useAppSelector((state) => state.wishlist.includes(product.id));
  const inBag = useAppSelector((state) => state.cart.some((line) => line.productId === product.id));
  const toggleBag = () => dispatch(inBag ? removeFromCart(product.id) : addToCart(product.id));
  // Touch screens have no hover: a first tap or a finger sliding over the photo shows
  // the cart and heart buttons, the next tap opens the product. A tap outside the card hides them again.
  const card = useRef<HTMLElement>(null);
  const [actionsOpen, setActionsOpen] = useState(false);
  // Whether the buttons were already showing when this touch began (a slide can open them mid-touch).
  const openAtTouchStart = useRef(false);

  useEffect(() => {
    if (!actionsOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!card.current?.contains(event.target as Node)) setActionsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [actionsOpen]);

  function handlePhotoClick(event: MouseEvent) {
    // detail is 0 for keyboard and screen reader clicks: those open the product directly.
    if (openAtTouchStart.current || event.detail === 0 || !window.matchMedia("(hover: none)").matches) return;
    event.preventDefault();
    setActionsOpen(true);
  }

  const discount = product.compareAtPrice
    ? Math.round((1 - product.price / product.compareAtPrice) * 100)
    : 0;

  return (
    <article className={`product-card${actionsOpen ? " is-open" : ""}`} ref={card}>
      <div className="product-photo">
        <ProductImage src={product.image} alt={product.name} sizes="(max-width: 680px) 50vw, (max-width: 1100px) 33vw, 280px" />
        <Link
          href={`/products/${product.id}`}
          className="product-image-link"
          aria-label={`View ${product.name}`}
          onTouchStart={() => { openAtTouchStart.current = actionsOpen; }}
          onTouchMove={() => setActionsOpen(true)}
          onClick={handlePhotoClick}
        />
        <div className="card-tags">
          {trending && <span className="card-tag is-trending"><i aria-hidden="true" />Trending</span>}
          {discount > 0 && <span className="card-tag is-sale">-{discount}%</span>}
          {!trending && !discount && isNewArrival(product) && <span className="card-tag"><i aria-hidden="true" />Just arrived</span>}
        </div>
        <div className="product-actions">
          <button
            className={`add-to-cart-button${inBag ? " is-added" : ""}`}
            aria-label={inBag ? `Remove ${product.name} from bag` : `Add ${product.name} to bag`}
            aria-pressed={inBag}
            onClick={toggleBag}
          >
            <ShoppingCart size={24} strokeWidth={2.2} />
          </button>
          <button
            className={`wishlist-button ${saved ? "is-saved" : ""}`}
            aria-label={saved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            onClick={() => dispatch(toggleWishlist(product.id))}
          >
            <Heart size={24} strokeWidth={2.2} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
      <div className="product-card-info">
        <span className="card-category">{categories.find((item) => item.slug === product.category)?.name ?? product.category}</span>
        <Link href={`/products/${product.id}`} className="product-title">{product.name}</Link>
        <div className="product-price">
          {product.compareAtPrice && <del>₹{product.compareAtPrice.toLocaleString("en-IN")}</del>}
          <strong>₹{product.price.toLocaleString("en-IN")}</strong>
        </div>
        <button className={`card-add-button${inBag ? " is-added" : ""}`} onClick={toggleBag} aria-pressed={inBag}>
          {inBag ? <><span className="card-add-done">✓ Added</span><span className="card-add-remove">Remove</span></> : "Add to bag"}
        </button>
      </div>
    </article>
  );
}

import type { Metadata } from "next";
import ImageField from "@/components/forms/ImageField";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import ActionToasts from "@/components/admin/ActionToasts";
import { getSlides, SLIDE_COUNT } from "@/lib/marqueeStore";
import { clearSlideAction, saveSlideAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Scrolling images", robots: { index: false } };

export default async function AdminHomeImagesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { error, saved } = await searchParams;
  const slides = await getSlides();

  return (
    <section className="admin-page">
      <div className="admin-head">
        <h1>Scrolling images</h1>
      </div>
      <ActionToasts saved={saved} error={error} />

      <div className="admin-card" id="strip">
        <div className="admin-card-head"><h2>Home page scrolling images</h2><span className="admin-count">{slides.filter((slide) => slide.image).length} / {SLIDE_COUNT}</span></div>
        <p className="section-subtitle">These images scroll across the top of the home page, above the main banner. Until you set any, it shows 5 featured products.</p>
        <div className="admin-strip-grid">
          {slides.map((slide, slot) => (
            <div className="admin-strip-slot" key={slot}>
              <b>Image {slot + 1}</b>
              {slide.image
                ? <div className="admin-thumb" style={{ backgroundImage: `url("${slide.image}")` }} role="img" aria-label={`Image ${slot + 1}`} />
                : <div className="admin-strip-empty">Empty</div>}
              <form action={saveSlideAction} className="admin-form">
                <input type="hidden" name="slot" value={slot} />
                <ImageField label={slide.image ? "Replace image (optional)" : "Upload image"} />
                <label>Or image link<input name="imageUrl" type="url" placeholder="https://" /></label>
                <label>Title (optional)<input name="title" maxLength={60} defaultValue={slide.title} /></label>
                <label>Offer badge (optional, e.g. 50% OFF)<input name="offer" maxLength={30} defaultValue={slide.offer} placeholder="50% OFF" /></label>
                <div className="admin-row">
                  <label>Price (₹)<input name="price" type="number" min="0" defaultValue={slide.price} /></label>
                  <label>Old price (₹)<input name="oldPrice" type="number" min="0" defaultValue={slide.oldPrice} /></label>
                </div>
                <label>Product code for heart &amp; cart (optional, e.g. CHAINS-008)<input name="productId" maxLength={40} defaultValue={slide.productId?.toUpperCase()} placeholder="CHAINS-008" /></label>
                <label>Opens page (optional, e.g. /shop)<input name="link" defaultValue={slide.link} placeholder="/shop" /></label>
                <button className="button button-dark" type="submit">Save image {slot + 1}</button>
              </form>
              {slide.image && (
                <form action={clearSlideAction}>
                  <input type="hidden" name="slot" value={slot} />
                  <ConfirmSubmit className="button button-outline admin-delete" label="Remove" message={`Remove image ${slot + 1}?`} />
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useFormStatus } from "react-dom";
import { Pencil, X } from "lucide-react";
import ImageField from "@/components/forms/ImageField";
import { saveCategoryImageAction } from "@/app/admin/actions";

function SaveButton() {
  const { pending } = useFormStatus();
  return <button className="button button-dark" type="submit" disabled={pending}>{pending ? "Saving…" : "Save photo"}</button>;
}

// Admin-only pencil on a home page category card. The popup is put on <body>,
// because the moving card strip would otherwise carry it along.
export default function CategoryPhotoEdit({ slug, name, image, className = "" }: { slug: string; name: string; image: string; className?: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <>
      <button type="button" className={`category-edit-button ${className}`} aria-label={`Change ${name} photo`} onClick={() => setOpen(true)}>
        <Pencil size={16} />
      </button>
      {open && createPortal(
        <div className="category-edit-overlay" onClick={() => setOpen(false)}>
          <div className="category-edit-dialog" role="dialog" aria-modal="true" aria-label={`Change ${name} photo`} onClick={(event) => event.stopPropagation()}>
            <div className="category-edit-head">
              <strong>Change {name} photo</strong>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)}><X size={18} /></button>
            </div>
            <div className="category-edit-preview" style={{ backgroundImage: `url("${image}")` }} role="img" aria-label={`Current ${name} photo`} />
            <form action={saveCategoryImageAction} className="admin-form">
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="returnTo" value="/" />
              <ImageField label="Upload new photo" />
              <label>Or image link<input name="imageUrl" type="url" placeholder="https://" /></label>
              <SaveButton />
            </form>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

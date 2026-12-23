"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function ConfirmSubmit({ label, message, className }: { label: string; message: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button ref={buttonRef} className={className} type="button" onClick={() => setOpen(true)}>{label}</button>
      {open && createPortal(
        <div className="admin-modal-backdrop" role="presentation" onClick={() => setOpen(false)}>
          <div className="admin-modal" role="alertdialog" aria-modal="true" aria-label={message} onClick={(event) => event.stopPropagation()}>
            <p>{message}</p>
            <div className="admin-row">
              <button
                className="button button-dark"
                type="button"
                autoFocus
                onClick={() => {
                  setOpen(false);
                  buttonRef.current?.form?.requestSubmit();
                }}
              >
                Yes
              </button>
              <button className="button button-outline" type="button" onClick={() => setOpen(false)}>No</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

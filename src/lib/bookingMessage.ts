import { storeInfo } from "@/data/storeInfo";

export type SavedItem = { id: string; name: string; price: number; quantity: number };
export type PendingBooking = { id: string; total: number; items: SavedItem[]; name: string; phone: string; note: string };

const fmt = (value: number) => `₹${value.toLocaleString("en-IN")}`;

// WhatsApp link with the full booking and the payment the customer says they made.
// paid = false: the customer skipped the payment step and pays later.
export function bookingWhatsApp(booking: PendingBooking, reference: string, paid = true) {
  const text = [
    `Hi ${storeInfo.name}! I've booked ${booking.items.length > 1 ? "these" : "this"}${paid ? " and paid by UPI" : ""} 🛍️`,
    `Booking no: ${booking.id}`,
    "",
    ...booking.items.map((item, index) => `${index + 1}. ${item.name} (${item.id.toUpperCase()}) × ${item.quantity} = ${fmt(item.price * item.quantity)}`),
    "",
    ...(paid
      ? [`Total paid: ${fmt(booking.total)}`, `UPI ref: ${reference || "will share screenshot"}`]
      : [`Total: ${fmt(booking.total)}`, "Payment: I'll pay later"]),
    "",
    `Name: ${booking.name}`,
    `Phone: ${booking.phone}`,
    ...(booking.note ? [`Address / note: ${booking.note}`] : []),
  ].join("\n");
  return `https://wa.me/${storeInfo.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function openWhatsApp(url: string) {
  // No "noopener" flag here: with it the browser returns null even when the tab opens,
  // and the shop page would also leave for WhatsApp.
  const tab = window.open(url, "_blank");
  if (tab) tab.opener = null;
  else window.location.assign(url);
}

// Records "I have paid" on the booking so it shows in admin (keepalive: still sent if the page closes).
export function reportPayment(booking: PendingBooking, reference: string) {
  fetch("/api/requests", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: booking.id, phone: booking.phone, utr: reference }),
    keepalive: true,
  }).catch(() => {});
}

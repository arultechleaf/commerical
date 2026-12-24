import { storeInfo } from "@/data/storeInfo";

export type SavedItem = { id: string; name: string; price: number; quantity: number };
export type PendingBooking = { id: string; total: number; items: SavedItem[]; name: string; phone: string; note: string };

const fmt = (value: number) => `₹${value.toLocaleString("en-IN")}`;

// WhatsApp link with the full booking and the payment the customer says they made.
export function bookingWhatsApp(booking: PendingBooking, reference: string) {
  const text = [
    `Hi ${storeInfo.name}! I've booked ${booking.items.length > 1 ? "these" : "this"} and paid by UPI 🛍️`,
    `Booking no: ${booking.id}`,
    "",
    ...booking.items.map((item, index) => `${index + 1}. ${item.name} (${item.id.toUpperCase()}) × ${item.quantity} = ${fmt(item.price * item.quantity)}`),
    "",
    `Total paid: ${fmt(booking.total)}`,
    `UPI ref: ${reference || "will share screenshot"}`,
    "",
    `Name: ${booking.name}`,
    `Phone: ${booking.phone}`,
    ...(booking.note ? [`Address / note: ${booking.note}`] : []),
  ].join("\n");
  return `https://wa.me/${storeInfo.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function openWhatsApp(url: string) {
  const tab = window.open(url, "_blank", "noopener");
  if (!tab) window.location.assign(url);
}

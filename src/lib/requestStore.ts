import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { storageDir } from "@/lib/productStore";
import { blobEnabled, privateName, readJson, writeJson } from "@/lib/blobStore";

export type RequestKind = "enquiry" | "order";

export type RequestRecord = {
  id: string;
  kind: RequestKind;
  createdAt: number;
  name: string;
  phone?: string;
  email?: string;
  subject?: string;
  message?: string;
  items?: { id: string; name: string; price: number; quantity: number }[];
  total?: number;
  status?: RequestStatus;
  payment?: Payment;
};

// UPI payment for an order. "claimed": the customer pressed "I have paid"; "verified": the admin checked the money arrived.
export type PaymentStatus = "unpaid" | "claimed" | "verified";
export type Payment = { status: PaymentStatus; method: "upi"; utr?: string; claimedAt?: number; verifiedAt?: number };

// Customer side: marks the order as paid. The phone number must match the order's, so others cannot change it.
export async function claimPayment(id: string, phone: string, utr: string) {
  const all = await getRequests();
  const record = all.find((item) => item.id === id && item.kind === "order");
  const digits = (value?: string) => (value ?? "").replace(/\D/g, "").slice(-10);
  if (!record || digits(record.phone) !== digits(phone)) throw new Error("Booking not found.");
  if (record.payment?.status === "verified") return record.payment;
  record.payment = { status: "claimed", method: "upi", utr: utr || undefined, claimedAt: Date.now() };
  await writeRequests(all);
  return record.payment;
}

// Admin side: payment checked in the UPI app (or undone).
export async function setPaymentVerified(id: string, verified: boolean) {
  const all = await getRequests();
  const record = all.find((item) => item.id === id && item.kind === "order");
  if (!record) throw new Error(`No order ${id}.`);
  const current = record.payment ?? { status: "unpaid", method: "upi" };
  record.payment = verified
    ? { ...current, status: "verified", verifiedAt: Date.now() }
    : { ...current, status: current.claimedAt ? "claimed" : "unpaid", verifiedAt: undefined };
  if (verified && (record.status ?? "new") === "new") record.status = "confirmed";
  await writeRequests(all);
}

export const REQUEST_STATUSES = ["new", "confirmed", "shipped", "done", "cancelled"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

const requestsFile = path.join(storageDir, "requests.json");
const prefix: Record<RequestKind, string> = { enquiry: "ENQ", order: "ORD" };

export async function getRequests(): Promise<RequestRecord[]> {
  if (blobEnabled) {
    try { return (await readJson<RequestRecord[]>(privateName("data/requests"))) ?? []; } catch { return []; }
  }
  try {
    return JSON.parse(await fs.readFile(requestsFile, "utf8")) as RequestRecord[];
  } catch {
    return [];
  }
}

async function writeRequests(all: RequestRecord[]) {
  if (blobEnabled) return void (await writeJson(privateName("data/requests"), all));
  await fs.mkdir(storageDir, { recursive: true });
  const tmp = `${requestsFile}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(all, null, 2), "utf8");
  await fs.rename(tmp, requestsFile);
}

export async function updateRequestStatus(id: string, status: RequestStatus) {
  const all = await getRequests();
  const record = all.find((item) => item.id === id);
  if (!record) throw new Error(`No order or enquiry ${id}.`);
  record.status = status;
  await writeRequests(all);
}

export async function deleteRequest(id: string) {
  const all = await getRequests();
  const rest = all.filter((item) => item.id !== id);
  if (rest.length === all.length) throw new Error(`No order or enquiry ${id}.`);
  await writeRequests(rest);
}

// Saves the request and returns its number (ENQ-0001, ORD-0001 ...).
// On a read-only host the save fails; a unique time-based number is still
// returned so the customer can quote it, and `saved` is false.
export async function saveRequest(input: Omit<RequestRecord, "id" | "createdAt">) {
  const all = await getRequests();
  const used = all
    .filter((record) => record.kind === input.kind)
    .map((record) => Number(record.id.split("-").pop()) || 0);
  const id = `${prefix[input.kind]}-${String(Math.max(0, ...used) + 1).padStart(4, "0")}`;
  const record: RequestRecord = { ...input, id, createdAt: Date.now() };
  try {
    if (blobEnabled) {
      await writeJson(privateName("data/requests"), [record, ...all]);
      return { id, saved: true };
    }
    await fs.mkdir(storageDir, { recursive: true });
    const tmp = `${requestsFile}.tmp`;
    await fs.writeFile(tmp, JSON.stringify([record, ...all], null, 2), "utf8");
    await fs.rename(tmp, requestsFile);
    return { id, saved: true };
  } catch {
    return { id: `${prefix[input.kind]}-${Date.now().toString(36).toUpperCase()}`, saved: false };
  }
}

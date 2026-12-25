/** B44: the steps of a return, the same for the client (Account › Orders) and for the house (Admin › Returns). */
export type ReturnRow = { id: string; kind: string; order_ref: string | null; items: string | null; status: string; created_at: string; sent_on: string | null; tracking: string | null; arrived_on: string | null; checked_on: string | null; refund: number | null; refund_currency: string | null; refunded_on: string | null; reply: string | null };
export const STEPS = ["new", "accepted", "sent", "arrived", "checked", "done"] as const;
export type ReturnStep = (typeof STEPS)[number];
/** The last step reached (its place in STEPS). */
export const returnStep = (w: Pick<ReturnRow, "status" | "sent_on" | "arrived_on" | "checked_on">): number => (w.status === "done" ? 5 : w.checked_on ? 4 : w.arrived_on ? 3 : w.sent_on ? 2 : w.status === "accepted" ? 1 : 0);
export const addDays = (d: string, n: number) => { const x = new Date(d.length === 10 ? `${d}T12:00:00Z` : d); x.setUTCDate(x.getUTCDate() + n); return x; };
/** The money goes back within 14 days of the request (Act of 30 May 2014 on consumer rights, art. 32); the house may wait for the piece or for the proof that it was sent. */
export const REFUND_DAYS = 14;

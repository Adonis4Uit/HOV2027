import { redirect } from "next/navigation";
/** The notice of a new book order points here: the orders are in the price list. */
export default async function BookOrders({ params }: { params: Promise<{ locale: string }> }) { redirect(`/${(await params).locale}/admin/astro/prices#book`); }

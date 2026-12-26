import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/supabase/server";

/** After a change made straight in the database (restore point, bulk change, undo): every public page is built again. */
export async function POST() {
  const { profile } = await getSession();
  if (profile?.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}

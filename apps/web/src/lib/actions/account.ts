"use server";
import { normalizeMyLook } from "@/lib/my-look";
import { computeChart } from "@hov/astro";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { cityById } from "@/lib/cities";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

async function me() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, user: data.user };
}

/** Saves the birth data and the chart computed from it (recalculated on every save). */
export async function saveAstroProfile(input: { date: string; time?: string; cityId?: number | null; cityName?: string }): Promise<Result> {
  const { supabase, user } = await me();
  if (!user) return { ok: false, error: "auth" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { ok: false, error: "date" };
  const time = input.time && /^([01]\d|2[0-3]):[0-5]\d$/.test(input.time) ? input.time : undefined;
  const city = input.cityId ? cityById(input.cityId) : null;
  // A place typed by hand (not in the list) is kept by name; without coordinates the chart uses noon and no Ascendant.
  const typed = !city ? String(input.cityName ?? "").trim().slice(0, 120) : "";
  if (time && !city && !typed) return { ok: false, error: "city" };
  let chart;
  try {
    chart = computeChart({ date: input.date, time: city ? time : undefined, timeZone: city?.timeZone ?? "UTC", latitude: city?.latitude ?? 0, longitude: city?.longitude ?? 0 });
  } catch {
    return { ok: false, error: "date" };
  }
  const { error } = await supabase
    .from("profiles")
    .update({
      birth_date: input.date,
      birth_time: time ?? null,
      birth_city_id: city?.id ?? null,
      birth_city_name: city ? `${city.name}, ${city.country}` : typed || null,
      birth_tz: city?.timeZone ?? null,
      birth_lat: city?.latitude ?? null,
      birth_lng: city?.longitude ?? null,
      sun_sign: chart.sun.sign,
      moon_sign: chart.moon.sign,
      venus_sign: chart.venus.sign,
      ascendant_sign: chart.ascendant?.sign ?? null,
      element: chart.dominantElement,
      chart,
      chart_updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  if (error) return { ok: false, error: "save" };
  revalidatePath("/[locale]/account", "layout");
  return { ok: true };
}

export async function saveSettings(input: { full_name: string; phone: string; locale: string; newsletter: boolean; venus_alerts?: boolean; notify_off?: string[]; address: Record<string, string>; gender?: string }): Promise<Result> {
  const { supabase, user } = await me();
  if (!user) return { ok: false, error: "auth" };
  const clean = (s: unknown, n = 200) => String(s ?? "").trim().slice(0, n);
  const address = Object.fromEntries(["line1", "line2", "city", "postcode", "country"].map((k) => [k, clean(input.address?.[k], 160)]));
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: clean(input.full_name, 120) || null,
      phone: clean(input.phone, 40) || null,
      locale: ["en", "pl", "it"].includes(input.locale) ? input.locale : "en",
      newsletter: !!input.newsletter,
      venus_alerts: !!input.venus_alerts,
      notify_off: (input.notify_off ?? []).filter((k) => ["order", "reading", "reply", "venus"].includes(k)),
      address,
      gender: ["f", "m", "x"].includes(input.gender ?? "") ? input.gender : null,
    })
    .eq("id", user.id);
  if (error) return { ok: false, error: "save" };
  revalidatePath("/[locale]/account", "layout");
  return { ok: true };
}

export async function cancelMyOrder(orderId: string): Promise<Result> {
  const { supabase, user } = await me();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await supabase.rpc("cancel_my_order", { p_order: orderId });
  if (error) return { ok: false, error: "cancel" };
  revalidatePath("/[locale]/account", "layout");
  revalidatePath("/[locale]/shop", "layout");
  return { ok: true };
}

/** Saves the preferred language (site, dashboard and e-mails) and remembers it in this browser. */
export async function setMyLocale(locale: string): Promise<Result> {
  if (!["pl", "en", "it"].includes(locale)) return { ok: false, error: "locale" };
  const { supabase, user } = await me();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await supabase.from("profiles").update({ locale }).eq("id", user.id);
  if (error) return { ok: false, error: "save" };
  (await cookies()).set("NEXT_LOCALE", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return { ok: true };
}

/** Saves the light or dark theme in the profile, so it follows the visitor to other devices. */
export async function setMyTheme(theme: string): Promise<Result> {
  if (theme !== "light" && theme !== "dark") return { ok: false, error: "theme" };
  const { supabase, user } = await me();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await supabase.from("profiles").update({ theme }).eq("id", user.id);
  return error ? { ok: false, error: "save" } : { ok: true };
}

/** The look a member chose for herself (lib/my-look.ts); an empty one gives back the look of the house. */
export async function setMyLook(look: unknown): Promise<Result> {
  const { supabase, user } = await me();
  if (!user) return { ok: false, error: "auth" };
  const n = normalizeMyLook(look);
  const { error } = await supabase.from("profiles").update({ look: n.skin || n.font || n.voice ? n : null } as never).eq("id", user.id);
  return error ? { ok: false, error: "save" } : { ok: true };
}

/** Removes the birth data and the chart from the profile. */
export async function clearAstroProfile(): Promise<Result> {
  const { supabase, user } = await me();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await supabase
    .from("profiles")
    .update({ birth_date: null, birth_time: null, birth_city_id: null, birth_city_name: null, birth_tz: null, birth_lat: null, birth_lng: null, sun_sign: null, moon_sign: null, venus_sign: null, ascendant_sign: null, element: null, chart: null, chart_updated_at: null })
    .eq("id", user.id);
  if (error) return { ok: false, error: "save" };
  revalidatePath("/[locale]/account", "layout");
  return { ok: true };
}

const RELATIONS = ["me", "partner", "friend", "family", "client", "other"] as const;
export type SavedChartInput = { id?: string; label: string; relation: string; date: string; time?: string; cityId?: number | null; cityName?: string };

/** Another person's birth data kept in the account (partner, friends, clients): computed on save. */
export async function saveChart(input: SavedChartInput): Promise<Result & { id?: string }> {
  const { supabase, user } = await me();
  if (!user) return { ok: false, error: "auth" };
  const label = String(input.label ?? "").trim().slice(0, 60);
  if (!label) return { ok: false, error: "label" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { ok: false, error: "date" };
  const time = input.time && /^([01]\d|2[0-3]):[0-5]\d$/.test(input.time) ? input.time : undefined;
  const city = input.cityId ? cityById(input.cityId) : null;
  // A place typed by hand (not in the list) is kept by name; without coordinates the chart uses noon and no Ascendant.
  const typed = !city ? String(input.cityName ?? "").trim().slice(0, 120) : "";
  if (time && !city && !typed) return { ok: false, error: "city" };
  let chart;
  try {
    chart = computeChart({ date: input.date, time: city ? time : undefined, timeZone: city?.timeZone ?? "UTC", latitude: city?.latitude ?? 0, longitude: city?.longitude ?? 0 });
  } catch {
    return { ok: false, error: "date" };
  }
  if (!input.id) {
    const { count } = await supabase.from("saved_charts").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    if ((count ?? 0) >= 40) return { ok: false, error: "limit" };
  }
  const row = {
    user_id: user.id,
    label,
    relation: (RELATIONS as readonly string[]).includes(input.relation) ? input.relation : "other",
    birth_date: input.date,
    birth_time: time ?? null,
    birth_city_id: city?.id ?? null,
    birth_city_name: city ? `${city.name}, ${city.country}` : typed || null,
    sun_sign: chart.sun.sign,
    moon_sign: chart.moon.sign,
    venus_sign: chart.venus.sign,
    ascendant_sign: chart.ascendant?.sign ?? null,
    chart,
    updated_at: new Date().toISOString(),
  };
  const q = input.id ? supabase.from("saved_charts").update(row).eq("id", input.id).eq("user_id", user.id).select("id").single() : supabase.from("saved_charts").insert(row).select("id").single();
  const { data, error } = await q;
  if (error) return { ok: false, error: "save" };
  revalidatePath("/[locale]/account", "layout");
  return { ok: true, id: (data as { id: string }).id };
}

export async function deleteChart(id: string): Promise<Result> {
  const { supabase, user } = await me();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await supabase.from("saved_charts").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: "save" };
  revalidatePath("/[locale]/account", "layout");
  return { ok: true };
}

/** Mobile navigation chosen by the visitor (bottom bar or menu). */
export async function setMyMobileNav(v: "bar" | "menu"): Promise<Result> {
  const { supabase, user } = await me();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await supabase.from("profiles").update({ mobile_nav: v === "menu" ? "menu" : "bar" }).eq("id", user.id);
  if (error) return { ok: false, error: "save" };
  return { ok: true };
}

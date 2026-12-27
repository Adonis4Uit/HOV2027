import { getDesks } from "@/lib/desk-server";
import { STAFF_COLS, type StaffCard } from "@/lib/staff";
import { DeskHead, l } from "../kit";
import { MyCard } from "./MyCard";
import { type Hours, MyPage } from "./MyPage";

const T = { t: l("Moja wizytówka", "My card", "La mia scheda"), d: l("Tak widzą Cię klientki: imię, zdjęcie i kilka słów. Pojawia się obok Twoich odczytów i przy stole na żywo.", "This is how clients see you: name, photo and a few words. It appears next to your readings and at the live table.", "Così ti vedono le clienti: nome, foto e qualche parola. Compare accanto alle tue letture e al tavolo dal vivo.") };
export default async function CardPage() {
  const { supabase, user, profile, lang } = await getDesks(), [{ data }, { data: h }] = await Promise.all([supabase.from("staff_cards" as never).select(STAFF_COLS).eq("user_id", user!.id).maybeSingle(), supabase.from("staff_hours" as never).select("week, off").eq("user_id", user!.id).maybeSingle()]), card = (data as StaffCard | null) ?? null;
  return <div><DeskHead title={T.t[lang]} lead={T.d[lang]} /><MyCard uid={user!.id} first={card} name={(profile as { full_name?: string | null } | null)?.full_name ?? ""} />{card && <MyPage first={card} hours={(h as Hours | null) ?? null} />}</div>;
}

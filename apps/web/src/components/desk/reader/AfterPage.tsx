import { getDesks } from "@/lib/desk-server";
import { DeskHead, l } from "../kit";
import { AfterList, type AfterRow } from "./AfterList";

const T = { t: l("Po czytaniu", "After the reading", "Dopo la lettura"), d: l("Dodatkowe pytania, na które ktoś czeka, i to, jak było. Słowa pojawiają się na stronie tylko wtedy, gdy klientka się zgodziła, a Ty je przyjmiesz.", "Extra questions somebody is waiting on, and how it went. Words appear on the site only when the client agreed and you accept them.", "Le domande in più che aspettano risposta e com'è andata. Le parole compaiono sul sito solo se la cliente ha accettato e tu le approvi.") };
export default async function AfterPage() {
  const { supabase, lang } = await getDesks(), { data } = await supabase.from("reading_after" as never).select("reading_id, stars, words, said_at, show, ok, q, q_at, a, a_at, who:profiles!reading_after_user_id_fkey(full_name), reading:readings!reading_after_reading_id_fkey(number)").or("q.not.is.null,said_at.not.is.null").order("q_at", { ascending: false, nullsFirst: false }).limit(80);
  return <div><DeskHead title={T.t[lang]} lead={T.d[lang]} /><AfterList first={(data ?? []) as unknown as AfterRow[]} /></div>;
}

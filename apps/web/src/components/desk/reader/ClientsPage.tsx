import { getAdmin } from "@/lib/admin";
import { getDesks } from "@/lib/desk-server";
import { tableKit } from "@/lib/table-kit";
import { DeskHead, l } from "../kit";
import { Clients } from "./Clients";

const T = { t: l("Klientki", "Clients", "Clienti"), d: l("Osoby, dla których czytasz: ich niebo, liczby, karty i wcześniejsze odczyty.", "The people you read for: their sky, numbers, cards and earlier readings.", "Le persone per cui leggi: il loro cielo, i numeri, le carte e le letture precedenti.") };
export default async function ClientsPage() {
  const { lang } = await getDesks(), [{ d }, kit] = await Promise.all([getAdmin(), tableKit(lang)]);
  return <div><DeskHead title={T.t[lang]} lead={T.d[lang]} /><Clients kinds={d.readings.kinds as Record<string, string>} spreads={kit.spreads} cards={kit.cards} /></div>;
}

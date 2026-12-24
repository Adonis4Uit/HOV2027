"use client";
import { MyVenusRoom, type MyVenusData } from "@/components/account/MyVenusRoom";
import { BirthSetup } from "./BirthSetup";
import { useMyChart } from "./useMyChart";

/** HOV APP › Venus › My Venus: the same room as the account, from the birth data on the phone. */
export function MyVenusApp({ data }: { data: MyVenusData }) {
  const { chart, birth } = useMyChart();
  if (!birth.date) return <BirthSetup />;
  if (!chart) return <div className="h-96 animate-pulse rounded-3xl bg-white/5" aria-busy />;
  return <MyVenusRoom app data={data} me={{ sign: chart.venus.sign, degree: chart.venus.degree, rising: chart.ascendant?.sign ?? null, date: birth.date, time: birth.time, city: birth.city ? String(birth.city.id) : "" }} />;
}

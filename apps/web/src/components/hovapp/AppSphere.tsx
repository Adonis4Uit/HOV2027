"use client";
import { Armillary } from "@/components/sky/Armillary";
import { useLiveSky } from "@/lib/offline/live";

type Lon = { venusLon: number; sunLon: number; moonLon: number };
/** The sphere of Venus of the app: the sky of now also on a page kept on the phone. */
export function AppSphere({ at, ...made }: Lon & { at: string }) {
  const sky = useLiveSky<Lon>(made, at, (m, now) => m.lonsNow(now));
  return <Armillary {...sky} signBase="/hovapp/venus" />;
}

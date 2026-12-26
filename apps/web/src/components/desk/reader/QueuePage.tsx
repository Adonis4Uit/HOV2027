import { getDesks } from "@/lib/desk-server";
import { readingQueue } from "@/lib/reading-queue";
import { DeskHead, l } from "../kit";
import { ReadingQueue } from "./ReadingQueue";

const T = { t: l("Do napisania", "To write", "Da scrivere"), d: l("Opłacone odczyty, od najbliższego terminu. «Biorę to» mówi zespołowi, że piszesz Ty.", "The paid readings, the nearest deadline first. «I take it» tells the team that you are writing it.", "Le letture pagate, dalla scadenza più vicina. «La prendo io» dice al team che la scrivi tu.") };
export default async function QueuePage() { const { lang } = await getDesks(); return <div><DeskHead title={T.t[lang]} lead={T.d[lang]} /><ReadingQueue {...(await readingQueue())} /></div>; }

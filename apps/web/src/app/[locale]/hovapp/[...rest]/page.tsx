import { notFound } from "next/navigation";

/** Any unknown address in here stays in here, with its own page. */
export default function CatchAll() {
  notFound();
}

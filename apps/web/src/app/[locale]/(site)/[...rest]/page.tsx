import { notFound } from "next/navigation";

/** Any unknown address inside the site shows the house's own "lost in the stars" page. */
export default function CatchAll() {
  notFound();
}

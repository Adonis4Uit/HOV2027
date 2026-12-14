import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "House of Venus",
    short_name: "HOV",
    start_url: "/",
    display: "standalone",
    background_color: "#0C0B0D",
    theme_color: "#0C0B0D",
    icons: [],
  };
}

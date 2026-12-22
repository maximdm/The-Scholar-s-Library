import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site-url";

/** Installable-app manifest (offline reading and solo verses). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_TITLE,
    short_name: "Scholar's Library",
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#ece1c8",
    theme_color: "#ece1c8",
    icons: [
      { src: "/images/emblem.jpg", sizes: "500x500", type: "image/jpeg", purpose: "any" },
      { src: "/images/hero-library.jpg", sizes: "1080x1080", type: "image/jpeg", purpose: "any" },
    ],
  };
}

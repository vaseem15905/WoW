import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Words of Wisdom",
    short_name: "Wisdom",
    start_url: "/",
    display: "standalone",
    background_color: "#eef7e6",
    theme_color: "#c8ea6a",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}

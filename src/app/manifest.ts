import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Words of Wisdom",
    short_name: "Wisdom",
    start_url: "/",
    display: "standalone",
    background_color: "#fdf6e3",
    theme_color: "#ffd93d",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}

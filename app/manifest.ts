import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Prime Wealth Care Portal",
    short_name: "Prime Wealth",
    description: "Insurance & Financial Services Management Platform",
    start_url: "/",
    display: "standalone",
    background_color: "#F4F8FB",
    theme_color: "#238F83",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}

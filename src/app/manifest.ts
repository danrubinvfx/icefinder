import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IceFinder — Metro Vancouver Ice Times",
    short_name: "IceFinder",
    description: "Live drop-in hockey, stick & puck, figure buy-on and public skate availability across Metro Vancouver.",
    start_url: "/?source=pwa",
    display: "standalone",
    background_color: "#090d16",
    theme_color: "#0c2a43",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}

import { createFileRoute } from "@tanstack/react-router";
import { MoonApp } from "@/components/moon-app";
export const Route = createFileRoute("/sun-moon-paths")({
  head: () => ({
    meta: [
      {
        title:
          "Sun & Moon Paths – Interactive 3D Sun and Moon Path Diagram | MoonGeometry",
      },
      {
        name: "description",
        content:
          "Explore the apparent paths of the Sun and Moon on an interactive 3D sky grid. Compare altitude and azimuth throughout a day or at the same solar time across a year.",
      },
    ],
    links: [
      { rel: "canonical", href: "https://moongeometry.com/sun-moon-paths/" },
    ],
  }),
  component: SunMoonPaths,
});
function SunMoonPaths() {
  return <MoonApp pathsPage />;
}

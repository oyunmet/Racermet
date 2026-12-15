import { createFileRoute } from "@tanstack/react-router";
import MainMenu from "@/components/menu/MainMenu";

export const Route = createFileRoute("/")({
  component: MainMenu,
  head: () => ({
    meta: [
      { title: "APEX ANADOLU — İstanbul Boğaz Pisti" },
      {
        name: "description",
        content:
          "APEX ANADOLU: İstanbul Boğazı'nda 3D yarış oyunu. 4 oyun modu, farklı pist engelleri, garaj, mağaza, motor yükseltmeleri ve para–elmas ekonomisi.",
      },
    ],
  }),
});
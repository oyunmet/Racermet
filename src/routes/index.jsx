import { createFileRoute } from "@tanstack/react-router";
import MainMenu from "@/components/menu/MainMenu";

export const Route = createFileRoute("/")({
  component: MainMenu,
  head: () => ({
    meta: [
      { title: "APEX ANADOLU — İstanbul Boğaz Gecesi Yarışı" },
      {
        name: "description",
        content:
          "APEX ANADOLU: İstanbul Boğazı'nda geçen 3D yarış oyunu. 8 araç, 3 tur, gece yarışı, drift, nitro ve garaj.",
      },
    ],
  }),
});
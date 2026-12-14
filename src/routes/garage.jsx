import { createFileRoute } from "@tanstack/react-router";
import GarageScreen from "@/components/GarageScreen";

export const Route = createFileRoute("/garage")({
  ssr: false,
  component: GarageScreen,
  head: () => ({
    meta: [
      { title: "Garaj — APEX ANADOLU" },
      { name: "description", content: "Aracını boya, motorunu ve lastiklerini yükselt." },
    ],
  }),
});
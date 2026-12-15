import { createFileRoute } from "@tanstack/react-router";
import ShopScreen from "@/components/ShopScreen";

export const Route = createFileRoute("/shop")({
  ssr: false,
  component: ShopScreen,
  head: () => ({
    meta: [
      { title: "Mağaza — Apex Anadolu" },
      { name: "description", content: "Araba, aksesuar ve motor yükseltmeleri satın al." },
    ],
  }),
});
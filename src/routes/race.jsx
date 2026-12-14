import { createFileRoute } from "@tanstack/react-router";
import RaceScreen from "@/components/RaceScreen";

export const Route = createFileRoute("/race")({
  ssr: false,
  validateSearch: (search) => ({
    quick: search.quick === true || search.quick === "true" ? true : undefined,
  }),
  component: RaceScreen,
  head: () => ({
    meta: [
      { title: "Yarış — APEX ANADOLU" },
      { name: "description", content: "Boğaz Gecesi pistinde 3 tur, 8 araç." },
    ],
  }),
});
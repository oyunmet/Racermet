import { createFileRoute } from "@tanstack/react-router";
import RaceGame from "@/components/RaceGame";
import { getTrack } from "@/game/catalog";
import { CAREER_EVENTS } from "@/game/career";

export const Route = createFileRoute("/yaris")({
  validateSearch: (search) => ({
    track: search.track || undefined,
    car: search.car || undefined,
    laps: search.laps ? Number(search.laps) : undefined,
    mode: search.mode || undefined,
    event: search.event || undefined,
  }),
  head: () => ({
    meta: [
      { title: "Yarış — APEX ANADOLU" },
      { name: "description", content: "Anadolu pistlerinde 3D yarış." },
    ],
  }),
  component: RacePage,
});

function RacePage() {
  const { track, car, laps, mode, event } = Route.useSearch();
  const trackDef = getTrack(track || "bogaz");
  const careerEvent = CAREER_EVENTS.find((e) => e.id === event);

  return (
    <RaceGame
      key={`${trackDef.id}-${event || "quick"}`}
      trackId={trackDef.id}
      carId={car}
      laps={laps || careerEvent?.laps || trackDef.laps}
      mode={mode || "quick"}
      eventId={event || null}
      reward={careerEvent?.reward || 800}
      opponents={careerEvent?.opponents ?? 5}
    />
  );
}
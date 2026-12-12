import { createFileRoute } from "@tanstack/react-router";
import RaceGame from "@/components/RaceGame";
import { getTrack } from "@/game/catalog";
import { getSeasonEvent } from "@/game/season";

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
  const seasonEvent = getSeasonEvent(event);
  const timeTrial = mode === "time";

  return (
    <RaceGame
      key={`${trackDef.id}-${event || mode || "quick"}`}
      trackId={trackDef.id}
      carId={car}
      laps={laps || seasonEvent?.laps || trackDef.laps}
      mode={mode || "quick"}
      eventId={seasonEvent?.id || null}
      reward={seasonEvent?.reward || (timeTrial ? 350 : 800)}
      opponents={timeTrial ? 0 : seasonEvent?.opponents ?? 5}
      difficulty={seasonEvent?.difficulty}
    />
  );
}
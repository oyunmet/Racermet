import { createFileRoute, useNavigate } from "@tanstack/react-router";
import RaceGame from "@/components/RaceGame";
import { findEvent } from "@/game/career";

export const Route = createFileRoute("/oyun")({
  ssr: false,
  head: () => ({ meta: [{ title: "Yarış · APEX ANADOLU" }] }),
  validateSearch: (search) => ({
    track: search.track,
    mode: search.mode,
    event: search.event,
  }),
  component: RacePage,
});

function RacePage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const trackId = search.track || "istanbul";
  const mode = search.mode || "quick";
  const event = search.event ? findEvent(search.event) : null;

  return (
    <RaceGame
      trackId={trackId}
      mode={mode}
      event={event}
      onExit={() => navigate({ to: mode === "kariyer" ? "/kariyer" : "/yaris" })}
    />
  );
}
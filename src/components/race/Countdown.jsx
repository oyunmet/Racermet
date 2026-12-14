export default function Countdown({ data }) {
  if (!data) return null;
  const showGo = data.state === "racing" && data.raceTime < 1.4;

  if (data.state === "intro") {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-[38%] z-10 text-center animate-fade">
        <p className="apex-eyebrow text-accent">İstanbul · Boğaz Gecesi</p>
        <p className="mt-1 font-display text-3xl font-extrabold uppercase tracking-[0.1em] text-white/90 sm:text-5xl">
          Hazır ol
        </p>
      </div>
    );
  }

  if (data.state === "countdown") {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
        <span
          key={data.countdown}
          className="animate-fade font-display text-[26vw] font-extrabold leading-none text-white drop-shadow-[0_0_60px_rgba(200,16,46,0.6)] sm:text-[13rem]"
        >
          {data.countdown > 0 ? data.countdown : ""}
        </span>
      </div>
    );
  }

  if (showGo) {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
        <span className="animate-fade font-display text-[18vw] font-extrabold uppercase leading-none text-accent drop-shadow-[0_0_60px_rgba(224,165,42,0.6)] sm:text-[10rem]">
          Başla!
        </span>
      </div>
    );
  }

  return null;
}
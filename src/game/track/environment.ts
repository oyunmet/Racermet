export type WeatherCondition = "clear" | "rain" | "fog" | "snow" | "dust" | "wind";
export type TimeOfDay = "day" | "sunset" | "night";
export type RegionTheme =
  | "istanbul"
  | "cappadocia"
  | "aegean"
  | "pamukkale"
  | "black-sea"
  | "eastern-mountains"
  | "southeast"
  | "ankara";

export type RegionEnvironmentProfile = {
  id: string;
  name: string;
  theme: RegionTheme;
  groundColor: string;
  distantColor: string;
  accentColor: string;
  waterColor: string;
  sky: Record<TimeOfDay, string>;
  hasWater: boolean;
};

export type TrackConditions = {
  weather: WeatherCondition;
  timeOfDay: TimeOfDay;
};

export const WEATHER_OPTIONS: Array<{
  id: WeatherCondition;
  label: string;
  gripMultiplier: number;
  lateralGustMps2: number;
  roadColor: string;
  skyTint: string;
  fogDensity: number;
}> = [
  {
    id: "clear",
    label: "Açık",
    gripMultiplier: 1,
    lateralGustMps2: 0,
    roadColor: "#AAB6B9",
    skyTint: "#8EB7D1",
    fogDensity: 0,
  },
  {
    id: "rain",
    label: "Yağmur",
    gripMultiplier: 0.78,
    lateralGustMps2: 0.08,
    roadColor: "#9CA9AE",
    skyTint: "#A8BBC8",
    fogDensity: 0.08,
  },
  {
    id: "fog",
    label: "Sis",
    gripMultiplier: 0.94,
    lateralGustMps2: 0.04,
    roadColor: "#B4BEC1",
    skyTint: "#CBD5D6",
    fogDensity: 0.72,
  },
  {
    id: "snow",
    label: "Kar",
    gripMultiplier: 0.62,
    lateralGustMps2: 0.16,
    roadColor: "#D2DEE1",
    skyTint: "#DBE8EA",
    fogDensity: 0.22,
  },
  {
    id: "dust",
    label: "Toz",
    gripMultiplier: 0.84,
    lateralGustMps2: 0.18,
    roadColor: "#B7A083",
    skyTint: "#E0BD91",
    fogDensity: 0.32,
  },
  {
    id: "wind",
    label: "Rüzgâr",
    gripMultiplier: 0.96,
    lateralGustMps2: 0.62,
    roadColor: "#AEBBBC",
    skyTint: "#B8D2D8",
    fogDensity: 0.02,
  },
];

export const TIME_OPTIONS: Array<{ id: TimeOfDay; label: string }> = [
  { id: "day", label: "Gündüz" },
  { id: "sunset", label: "Gün batımı" },
  { id: "night", label: "Gece" },
];

export function getWeather(condition: WeatherCondition) {
  return WEATHER_OPTIONS.find((weather) => weather.id === condition) ?? WEATHER_OPTIONS[0]!;
}

export function getRegionSky(
  region: RegionEnvironmentProfile,
  _timeOfDay: TimeOfDay,
  weather: WeatherCondition,
): string {
  return weather === "clear" ? region.sky.day : getWeather(weather).skyTint;
}

export const DYNAMIC_WEATHER_INTERVAL_SECONDS = 45;
export const DYNAMIC_TIME_INTERVAL_SECONDS = 60;

export function getRaceConditions(
  initial: TrackConditions,
  raceTimeSeconds: number,
  dynamic: boolean,
): TrackConditions {
  if (!dynamic || !Number.isFinite(raceTimeSeconds) || raceTimeSeconds <= 0) {
    return initial;
  }

  const weatherIndex = WEATHER_OPTIONS.findIndex(({ id }) => id === initial.weather);
  const timeIndex = TIME_OPTIONS.findIndex(({ id }) => id === initial.timeOfDay);
  if (weatherIndex < 0 || timeIndex < 0) {
    throw new Error("Race conditions must use a supported weather and time of day.");
  }

  const elapsed = Math.max(0, raceTimeSeconds);
  const weatherStep = Math.floor(elapsed / DYNAMIC_WEATHER_INTERVAL_SECONDS);
  const timeStep = Math.floor(elapsed / DYNAMIC_TIME_INTERVAL_SECONDS);

  return {
    weather: WEATHER_OPTIONS[(weatherIndex + weatherStep) % WEATHER_OPTIONS.length]!.id,
    timeOfDay: TIME_OPTIONS[(timeIndex + timeStep) % TIME_OPTIONS.length]!.id,
  };
}

import { cn } from "@/lib/utils";
import { CloudRain, Gauge, Moon, Music2, SkipForward, Sun, Sunset, Volume2, VolumeX } from "lucide-react";

const TIME = [
  { id: "night", label: "Gece", icon: Moon },
  { id: "sunset", label: "Gün Batımı", icon: Sunset },
  { id: "day", label: "Gündüz", icon: Sun },
];

const QUALITY = [
  { id: "auto", label: "Otomatik" },
  { id: "low", label: "Düşük" },
  { id: "medium", label: "Orta" },
  { id: "high", label: "Yüksek" },
];

function Segmented({ options, value, onSelect }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-black/30 p-1">
      {options.map((option) => {
        const Icon = option.icon;
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onSelect(option.id)}
            aria-pressed={active}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors",
              active ? "bg-white/12 text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default function SettingsPanel({ settings, onChange, musicInfo, onNextTrack }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <p className="apex-eyebrow text-muted-foreground">Günün Saati</p>
        <Segmented options={TIME} value={settings.timeOfDay} onSelect={(v) => onChange({ timeOfDay: v })} />
      </div>

      <div className="space-y-1.5">
        <p className="apex-eyebrow flex items-center gap-1.5 text-muted-foreground">
          <Gauge className="h-3 w-3" /> Grafik Kalitesi
        </p>
        <Segmented options={QUALITY} value={settings.quality} onSelect={(v) => onChange({ quality: v })} />
      </div>

      <div className="flex items-center justify-between rounded-lg border border-white/10 bg-black/20 px-3 py-2.5">
        <span className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground">
          <CloudRain className="h-4 w-4" /> Yağmur / Islak asfalt
        </span>
        <button
          type="button"
          onClick={() => onChange({ rain: !settings.rain })}
          aria-pressed={settings.rain}
          aria-label="Yağmuru aç veya kapat"
          className={cn(
            "relative h-5 w-9 rounded-full transition-colors",
            settings.rain ? "bg-accent" : "bg-white/15"
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform",
              settings.rain ? "translate-x-[18px]" : "translate-x-0.5"
            )}
          />
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="apex-eyebrow text-muted-foreground">Ses Ayarları</p>
          <button
            type="button"
            onClick={() => onChange({ muted: !settings.muted })}
            aria-pressed={settings.muted}
            className="flex items-center gap-1 text-[11px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
          >
            {settings.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {settings.muted ? "Sessiz" : "Açık"}
          </button>
        </div>
        <label className="block space-y-1.5">
          <span className="flex justify-between text-[11px] text-muted-foreground">
            <span>Genel Ses</span><span>{Math.round((settings.volume ?? 0.7) * 100)}%</span>
          </span>
          <input
            type="range" min="0" max="100"
            value={Math.round((settings.volume ?? 0.7) * 100)}
            onChange={(event) => onChange({ volume: Number(event.target.value) / 100, muted: false })}
            aria-label="Genel ses seviyesi"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-accent"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="flex justify-between text-[11px] text-muted-foreground">
            <span>Müzik</span><span>{Math.round((settings.musicVolume ?? 0.58) * 100)}%</span>
          </span>
          <input
            type="range" min="0" max="100"
            value={Math.round((settings.musicVolume ?? 0.58) * 100)}
            onChange={(event) => onChange({ musicVolume: Number(event.target.value) / 100, muted: false })}
            aria-label="Müzik seviyesi"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-accent"
          />
        </label>
        <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/25 px-3 py-2.5">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-accent">
              <Music2 className="h-3 w-3" /> Şimdi çalıyor
            </p>
            <p className="mt-1 truncate text-xs font-bold text-foreground">{musicInfo?.name || "Apex Overdrive"}</p>
            <p className="text-[10px] text-muted-foreground">{musicInfo?.style || "Hard Rock"} · {musicInfo?.index || 1}/{musicInfo?.total || 4} parça</p>
          </div>
          <button
            type="button"
            onClick={onNextTrack}
            className="flex shrink-0 items-center gap-1.5 rounded-md border border-accent/40 bg-accent/10 px-2.5 py-2 text-[10px] font-bold uppercase tracking-wider text-foreground transition-colors hover:bg-accent/20"
            aria-label="Sonraki rock parçasına geç"
          >
            <SkipForward className="h-3.5 w-3.5" /> Sonraki
          </button>
        </div>
        <label className="block space-y-1.5">
          <span className="flex justify-between text-[11px] text-muted-foreground">
            <span>Motor ve Efektler</span><span>{Math.round((settings.sfxVolume ?? 0.8) * 100)}%</span>
          </span>
          <input
            type="range" min="0" max="100"
            value={Math.round((settings.sfxVolume ?? 0.8) * 100)}
            onChange={(event) => onChange({ sfxVolume: Number(event.target.value) / 100, muted: false })}
            aria-label="Motor ve efekt ses seviyesi"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-accent"
          />
        </label>
      </div>
    </div>
  );
}
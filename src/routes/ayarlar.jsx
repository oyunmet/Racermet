import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Gauge, RotateCcw, Smartphone, Cpu } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/components/AppShell";
import TopBar from "@/components/game/TopBar";
import ControlTester from "@/components/game/ControlTester";
import { resetProgress, updateSettings, useProfile } from "@/lib/gameStore";

export const Route = createFileRoute("/ayarlar")({
  ssr: false,
  head: () => ({ meta: [{ title: "Ayarlar · APEX ANADOLU" }] }),
  component: SettingsPage,
});

const STEERING = [
  { id: "touch", label: "Dokunmatik", desc: "Joystick veya ekranın yarısı", icon: Smartphone },
  { id: "tilt", label: "Jiroskop", desc: "Cihazı eğerek direksiyon", icon: Gauge },
];

const QUALITY = [
  { id: "low", label: "Düşük" },
  { id: "medium", label: "Orta" },
  { id: "high", label: "Yüksek" },
];

function SettingsPage() {
  const profile = useProfile();
  const settings = profile.settings;
  const [confirmReset, setConfirmReset] = useState(false);

  const enableTilt = async () => {
    try {
      if (
        typeof DeviceOrientationEvent !== "undefined" &&
        typeof DeviceOrientationEvent.requestPermission === "function"
      ) {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== "granted") {
          toast.error("Jiroskop izni verilmedi");
          return;
        }
      }
      updateSettings({ steering: "tilt" });
      toast.success("Jiroskop açıldı");
    } catch {
      updateSettings({ steering: "tilt" });
    }
  };

  return (
    <AppShell>
      <TopBar title="Ayarlar" back="/" />

      <div className="space-y-4">
        <section className="panel rounded-2xl p-4">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.25em] text-white/65">
            Direksiyon
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {STEERING.map((s) => {
              const Icon = s.icon;
              const active = settings.steering === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => (s.id === "tilt" ? enableTilt() : updateSettings({ steering: s.id }))}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-primary/60 bg-[#ff8a0d]/15"
                      : "border-white/10 bg-white/[0.04] hover:border-white/25"
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? "text-primary" : "text-white/45"}`} />
                  <div>
                    <p className="font-display text-sm font-bold uppercase tracking-wide text-white">
                      {s.label}
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.15em] text-white/40">
                      {s.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          <label className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
            <span className="font-display text-xs uppercase tracking-[0.2em] text-white/65">
              Jiroskop yönünü ters çevir
            </span>
            <input
              type="checkbox"
              checked={!!settings.tiltInvert}
              onChange={(e) => updateSettings({ tiltInvert: e.target.checked })}
              className="h-4 w-4 accent-[#ff8a0d]"
            />
          </label>
          <label className="mt-2 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
            <span className="font-display text-xs uppercase tracking-[0.2em] text-white/65">
              Otomatik gaz (gaz butonu kapanır)
            </span>
            <input
              type="checkbox"
              checked={!!settings.autoAccel}
              onChange={(e) => updateSettings({ autoAccel: e.target.checked })}
              className="h-4 w-4 accent-[#ff8a0d]"
            />
          </label>
        </section>

        <section className="panel rounded-2xl p-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-white/40" />
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.25em] text-white/65">
              Grafik Kalitesi
            </h2>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {QUALITY.map((q) => (
              <button
                key={q.id}
                onClick={() => updateSettings({ quality: q.id })}
                className={`rounded-xl border py-2.5 font-display text-xs font-bold uppercase tracking-[0.2em] transition ${
                  settings.quality === q.id
                    ? "border-accent/60 bg-accent/12 text-accent"
                    : "border-white/10 bg-white/[0.04] text-white/45 hover:border-white/25"
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] uppercase tracking-[0.15em] text-white/35">
            Düşük ayar eski telefonlarda 60 FPS için önerilir.
          </p>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.25em] text-white/65">
              Kontrol Testi
            </h2>
            <span className="font-display text-[9px] uppercase tracking-[0.2em] text-white/35">
              Sol = sola · Sağ = sağa
            </span>
          </div>
          <ControlTester />
          <p className="mt-2 px-1 text-[11px] leading-relaxed text-white/45">
            Joystick'i sürükle veya ekranın sol/sağ yarısına bas. Gaz, fren ve nitro butonları sağ
            altta ayrı çalışır. Gaz bırakılınca araç yavaşlar, kendi kendine hızlanmaz.
          </p>
        </section>

        <section className="panel rounded-2xl p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.25em] text-white/65">
                İlerlemeyi Sıfırla
              </h2>
              <p className="mt-1 text-[10px] uppercase tracking-[0.15em] text-white/35">
                Yıldızlar, altınlar ve araçlar silinir
              </p>
            </div>
            <button
              onClick={() => {
                if (confirmReset) {
                  resetProgress();
                  setConfirmReset(false);
                  toast.success("İlerleme sıfırlandı");
                } else {
                  setConfirmReset(true);
                  setTimeout(() => setConfirmReset(false), 4000);
                }
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 font-display text-[10px] font-bold uppercase tracking-[0.2em] transition ${
                confirmReset
                  ? "border-destructive bg-destructive text-white"
                  : "border-white/15 text-white/45 hover:border-destructive/60 hover:text-destructive"
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {confirmReset ? "Emin misin?" : "Sıfırla"}
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
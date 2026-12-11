import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Gauge, RotateCcw, Settings2, ShieldAlert, Volume2 } from "lucide-react";
import Layout from "@/components/Layout";
import { clearSave, defaultSave, persist, useSave } from "@/lib/gameStore";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ayarlar")({
  head: () => ({
    meta: [
      { title: "Ayarlar — APEX ANADOLU" },
      { name: "description", content: "Grafik kalitesi, kamera sarsıntısı ve direksiyon hassasiyeti." },
    ],
  }),
  component: SettingsPage,
});

const QUALITIES = [
  { id: "low", label: "Düşük", desc: "Daha fazla FPS, daha az gölge" },
  { id: "medium", label: "Orta", desc: "Dengeli görünüm ve akıcılık" },
  { id: "high", label: "Yüksek", desc: "Keskin gölgeler, tam çevre" },
];

function SettingsPage() {
  const [save, updateSave] = useSave();
  const [confirming, setConfirming] = useState(false);

  if (!save) {
    return (
      <Layout>
        <div className="py-24 text-center text-sm text-muted-foreground">Ayarlar yükleniyor…</div>
      </Layout>
    );
  }

  const settings = save.settings;

  return (
    <Layout>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-primary">
          Sistem
        </p>
        <h1 className="mt-2 font-display text-4xl leading-none text-foreground sm:text-5xl">
          AYARLAR
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          Grafik kalitesi bir sonraki yarışta uygulanır. Diğer ayarlar anında geçerli olur.
        </p>
      </div>

      <section className="mt-6 rounded-3xl border border-border/70 bg-card/60 p-5">
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 text-primary" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Grafik kalitesi
          </h2>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {QUALITIES.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() =>
                updateSave((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, quality: q.id },
                }))
              }
              className={cn(
                "rounded-2xl border p-4 text-left transition-colors",
                settings.quality === q.id
                  ? "border-primary bg-primary/10"
                  : "border-border/60 bg-secondary/30 hover:border-border"
              )}
            >
              <p className="text-sm font-semibold text-foreground">{q.label}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{q.desc}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-4 rounded-3xl border border-border/70 bg-card/60 p-5">
        <div className="flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-primary" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Sürüş
          </h2>
        </div>

        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-foreground">Kamera sarsıntısı</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Çarpışma ve inişlerde ekran sarsılsın
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.shake}
            onClick={() =>
              updateSave((prev) => ({
                ...prev,
                settings: { ...prev.settings, shake: !prev.settings.shake },
              }))
            }
            className={cn(
              "relative h-7 w-12 shrink-0 rounded-full transition-colors",
              settings.shake ? "bg-primary" : "bg-secondary"
            )}
          >
            <span
              className={cn(
                "absolute top-1 h-5 w-5 rounded-full bg-background transition-all",
                settings.shake ? "left-6" : "left-1"
              )}
            />
          </button>
        </div>

        <div className="mt-6 border-t border-border/60 pt-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">Direksiyon hassasiyeti</p>
            <span className="font-mono-num text-xs text-muted-foreground">
              {settings.sensitivity.toFixed(1)}×
            </span>
          </div>
          <input
            type="range"
            min="0.5"
            max="1.6"
            step="0.1"
            value={settings.sensitivity}
            onChange={(e) =>
              updateSave((prev) => ({
                ...prev,
                settings: { ...prev.settings, sensitivity: Number(e.target.value) },
              }))
            }
            className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-[hsl(var(--primary))]"
          />
          <div className="mt-1.5 flex justify-between text-[10px] uppercase tracking-wider text-muted-foreground">
            <span>Yumuşak</span>
            <span>Keskin</span>
          </div>
        </div>
      </section>

      <section className="mt-4 rounded-3xl border border-border/70 bg-card/60 p-5">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-primary" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Ses
          </h2>
        </div>

        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-foreground">Motor ve lastik sesi</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Cihazda üretilir, dosya indirmez
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.sound !== false}
            onClick={() =>
              updateSave((prev) => ({
                ...prev,
                settings: { ...prev.settings, sound: prev.settings.sound === false },
              }))
            }
            className={cn(
              "relative h-7 w-12 shrink-0 rounded-full transition-colors",
              settings.sound !== false ? "bg-primary" : "bg-secondary"
            )}
          >
            <span
              className={cn(
                "absolute top-1 h-5 w-5 rounded-full bg-background transition-all",
                settings.sound !== false ? "left-6" : "left-1"
              )}
            />
          </button>
        </div>

        <div className="mt-6 border-t border-border/60 pt-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">Ses seviyesi</p>
            <span className="font-mono-num text-xs text-muted-foreground">
              {Math.round((settings.sfx ?? 0.7) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.sfx ?? 0.7}
            onChange={(e) =>
              updateSave((prev) => ({
                ...prev,
                settings: { ...prev.settings, sfx: Number(e.target.value) },
              }))
            }
            className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-[hsl(var(--primary))]"
          />
        </div>
      </section>

      <section className="mt-4 rounded-3xl border border-destructive/30 bg-destructive/5 p-5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-destructive" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-destructive">
            Kayıt
          </h2>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Altın, araçlar, yükseltmeler ve pist rekorları bu cihazda saklanır. Sıfırlarsan
          hepsi silinir.
        </p>
        {confirming ? (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                clearSave();
                persist(defaultSave());
                updateSave(() => defaultSave());
                setConfirming(false);
              }}
              className="h-10 flex-1 rounded-full bg-destructive text-xs font-semibold uppercase tracking-wider text-destructive-foreground"
            >
              Evet, sıfırla
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="h-10 flex-1 rounded-full border border-border text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Vazgeç
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="mt-3 inline-flex h-10 items-center gap-2 rounded-full border border-destructive/40 px-4 text-xs font-semibold uppercase tracking-wider text-destructive"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Kaydı sıfırla
          </button>
        )}
      </section>
    </Layout>
  );
}
import { Camera, Flag, Home, Play, RotateCcw, Settings2, Wrench } from "lucide-react";
import SettingsPanel from "@/components/SettingsPanel";

export default function PauseMenu({
  settings,
  onSettingsChange,
  musicInfo,
  onNextTrack,
  camera,
  onCamera,
  onResume,
  onRestart,
  onGarage,
  onMenu,
}) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#04060b]/80 px-4 backdrop-blur-md">
      <div className="apex-glass w-full max-w-md rounded-2xl p-6 animate-rise">
        <p className="apex-eyebrow text-accent">Duraklatıldı</p>
        <h2 className="mt-1 font-display text-4xl font-extrabold uppercase leading-none">Mola</h2>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onResume}
            className="apex-btn col-span-2 rounded-xl bg-primary px-4 py-3 text-sm text-white hover:bg-[#e5161f]"
          >
            <Play className="h-4 w-4 fill-current" /> Devam Et
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="apex-btn rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-[12px] hover:bg-white/[0.09]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Yeniden
          </button>
          <button
            type="button"
            onClick={onCamera}
            className="apex-btn rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-[12px] hover:bg-white/[0.09]"
          >
            <Camera className="h-3.5 w-3.5" /> {camera || "Kamera"}
          </button>
          <button
            type="button"
            onClick={onGarage}
            className="apex-btn rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-[12px] hover:bg-white/[0.09]"
          >
            <Wrench className="h-3.5 w-3.5" /> Garaj
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="apex-btn rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-[12px] hover:bg-white/[0.09]"
          >
            <Home className="h-3.5 w-3.5" /> Menü
          </button>
        </div>

        <div className="mt-5 border-t border-white/10 pt-4">
          <p className="apex-eyebrow mb-3 flex items-center gap-1.5 text-muted-foreground">
            <Settings2 className="h-3 w-3" /> Ayarlar
          </p>
          <SettingsPanel settings={settings} onChange={onSettingsChange} musicInfo={musicInfo} onNextTrack={onNextTrack} />
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-muted-foreground">
          <Flag className="h-3 w-3" /> ESC ile devam edebilirsin
        </p>
      </div>
    </div>
  );
}
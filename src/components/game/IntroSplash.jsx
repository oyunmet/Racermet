import { useEffect, useState } from "react";
import { motion } from "framer-motion";

export default function IntroSplash({ onDone }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / 2600);
      setProgress(p);
      if (p >= 1) {
        clearInterval(id);
        onDone?.();
      }
    }, 40);
    return () => clearInterval(id);
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050507] no-select"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
    >
      <div className="pointer-events-none absolute inset-0 opacity-70">
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/12 blur-[120px] apex-pulse" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.86 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex flex-col items-center"
      >
        <div className="relative flex h-24 w-24 items-center justify-center">
          <motion.span
            className="absolute inset-0 rounded-full border border-primary/40"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
          />
          <motion.span
            className="absolute inset-2 rounded-full border border-primary/20"
            animate={{ rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
          />
          <span className="font-heading text-2xl font-bold tracking-[0.08em] gold-text">MET</span>
        </div>

        <motion.h1
          className="mt-7 font-heading text-[13px] font-semibold uppercase tracking-[0.62em] text-foreground/90"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.9 }}
        >
          Production
        </motion.h1>

        <motion.div
          className="mt-5 h-px w-56 hairline"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.6, duration: 1 }}
        />

        <motion.p
          className="mt-5 text-[11px] uppercase tracking-[0.34em] text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.9 }}
        >
          Muhammed Emin Türkoğlu Yapımı
        </motion.p>
      </motion.div>

      <div className="absolute bottom-16 flex w-56 flex-col items-center gap-3">
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#ffe9a8] to-[#c8922f] transition-[width] duration-100"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <span className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground">YÜKLENİYOR</span>
      </div>

      <button
        type="button"
        onClick={() => onDone?.()}
        className="absolute bottom-7 right-7 text-[11px] uppercase tracking-[0.28em] text-muted-foreground transition hover:text-foreground"
      >
        Geç
      </button>
    </motion.div>
  );
}
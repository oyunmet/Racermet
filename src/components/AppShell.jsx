import { cn } from "@/lib/utils";

export default function AppShell({ children, className, wide = false }) {
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(78%_52%_at_6%_-10%,rgba(255,138,13,0.20),transparent_60%),radial-gradient(66%_50%_at_100%_-2%,rgba(24,214,190,0.16),transparent_58%),radial-gradient(96%_64%_at_50%_116%,rgba(74,110,255,0.20),transparent_64%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:linear-gradient(rgba(255,255,255,0.09)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.09)_1px,transparent_1px)] [background-size:46px_46px]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      <div
        className={cn(
          "relative z-10 mx-auto flex min-h-screen w-full flex-col px-5 py-5 sm:px-8 sm:py-7",
          wide ? "max-w-7xl" : "max-w-6xl",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}
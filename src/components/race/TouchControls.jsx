import { ChevronLeft, ChevronRight, Flame, Hand, Zap } from "lucide-react";

function PadButton({ onTouch, action, children, className = "", active = false }) {
  const press = (value) => (event) => {
    event.preventDefault();
    event.stopPropagation();
    onTouch(action, value);
  };
  const beginPress = (event) => {
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture may be unavailable in older embedded browsers.
    }
    press(true)(event);
  };
  const endPress = (event) => {
    press(false)(event);
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // The browser may already have released the pointer.
    }
  };
  return (
    <button
      type="button"
      aria-label={action}
      onPointerDown={beginPress}
      onPointerUp={endPress}
      onPointerCancel={endPress}
      onLostPointerCapture={press(false)}
      onContextMenu={(event) => event.preventDefault()}
      className={`pointer-events-auto flex select-none items-center justify-center rounded-2xl border backdrop-blur-md transition-[transform,background-color] duration-75 active:scale-95 ${
        active ? "border-accent/70 bg-accent/25 text-white" : "border-white/20 bg-white/10 text-white/85"
      } ${className}`}
      style={{ touchAction: "none" }}
    >
      {children}
    </button>
  );
}

export default function TouchControls({ onTouch }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 pb-3 sm:hidden">
      <div className="flex items-end gap-2.5">
        <PadButton onTouch={onTouch} action="left" className="h-[68px] w-[68px]">
          <ChevronLeft className="h-8 w-8" />
        </PadButton>
        <PadButton onTouch={onTouch} action="right" className="h-[68px] w-[68px]">
          <ChevronRight className="h-8 w-8" />
        </PadButton>
      </div>

      <div className="flex items-end gap-2">
        <div className="flex flex-col gap-2">
          <PadButton onTouch={onTouch} action="nitro" className="h-[52px] w-[52px]">
            <Zap className="h-5 w-5 text-accent" />
          </PadButton>
          <PadButton onTouch={onTouch} action="handbrake" className="h-[52px] w-[52px]">
            <Hand className="h-5 w-5" />
          </PadButton>
        </div>
        <div className="flex flex-col gap-2">
          <PadButton onTouch={onTouch} action="brake" className="h-[60px] w-[60px]">
            <span className="font-display text-[13px] font-bold uppercase tracking-widest">Fren</span>
          </PadButton>
          <PadButton onTouch={onTouch} action="throttle" className="h-[76px] w-[76px]">
            <Flame className="h-7 w-7 text-primary" />
          </PadButton>
        </div>
      </div>
    </div>
  );
}
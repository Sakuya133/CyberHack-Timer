"use client";

import type {
  AppMode,
  TimerPhase,
  WarningEvent,
} from "@/types/timer";

interface TimerDisplayProps {
  activeWarning: WarningEvent | null;
  displayMode: boolean;
  formattedTime: string;
  mode: AppMode;
  phase: TimerPhase;
  progressPercent: number;
  sessionTitle: string;
  statusText: string;
  teamName: string;
  wakeLockLabel: string;
}

const phaseTextClass: Record<TimerPhase, string> = {
  safe: "text-cyan-100",
  warning: "text-amber-200",
  danger: "text-orange-200",
  final: "text-red-100",
  complete: "text-red-100",
};

const progressClass: Record<TimerPhase, string> = {
  safe: "from-emerald-300 via-cyan-300 to-cyan-100",
  warning: "from-yellow-300 via-amber-300 to-orange-300",
  danger: "from-orange-400 via-red-400 to-amber-200",
  final: "from-red-500 via-orange-300 to-white",
  complete: "from-red-600 via-white to-red-500",
};

export function TimerDisplay({
  activeWarning,
  displayMode,
  formattedTime,
  mode,
  phase,
  progressPercent,
  sessionTitle,
  statusText,
  teamName,
  wakeLockLabel,
}: TimerDisplayProps) {
  const timerModeLabel = mode === "timer" ? "TIMER" : "STOPWATCH";

  return (
    <section
      className="relative flex min-h-[calc(100svh-1.5rem)] w-full flex-col items-center justify-center overflow-hidden px-3 py-6 text-center sm:px-6 lg:min-h-[calc(100svh-2rem)]"
      aria-live="polite"
    >
      <div className="flex w-full max-w-[1600px] flex-col items-center justify-center gap-5 sm:gap-7">
        <div className="flex max-w-5xl flex-col items-center gap-2">
          <p className="font-display text-sm font-black uppercase text-emerald-200 sm:text-base md:text-lg">
            {teamName}
          </p>
          <h1 className="max-w-[min(92vw,1200px)] text-balance font-sans text-xl font-semibold text-slate-100 sm:text-3xl lg:text-4xl">
            {sessionTitle}
          </h1>
        </div>

        <div className="relative w-full">
          {activeWarning ? (
            <div className="pointer-events-none absolute inset-x-0 -top-5 z-10 flex justify-center sm:-top-7">
              <span className="rounded-md border border-amber-200 bg-black px-3 py-2 font-display text-xs font-black uppercase text-amber-100 shadow-[0_0_28px_rgba(251,191,36,0.45)] sm:text-sm">
                {activeWarning.kind === "complete"
                  ? "TIME'S UP"
                  : `FOCUS FLASH - ${activeWarning.label}`}
              </span>
            </div>
          ) : null}

          <p
            className={`timer-glyph mx-auto w-full select-none leading-none ${phaseTextClass[phase]} ${
              displayMode
                ? "text-[clamp(4.8rem,20vmin,17rem)]"
                : "text-[clamp(3.8rem,16vmin,13.5rem)]"
            }`}
          >
            {formattedTime}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <span
            className={`rounded-md border px-4 py-2 font-display text-sm font-black uppercase sm:text-base ${
              phase === "complete"
                ? "border-red-200 bg-red-500/25 text-white"
                : "border-cyan-300/35 bg-cyan-300/10 text-cyan-100"
            }`}
          >
            {statusText}
          </span>
          <span className="rounded-md border border-emerald-300/25 bg-emerald-300/10 px-3 py-2 font-mono text-sm text-emerald-100">
            {timerModeLabel}
          </span>
          <span className="rounded-md border border-slate-500/40 bg-slate-900/60 px-3 py-2 font-mono text-xs text-slate-300 sm:text-sm">
            {wakeLockLabel}
          </span>
        </div>

        <div className="w-full max-w-5xl">
          <div className="h-3 overflow-hidden rounded-md border border-cyan-200/30 bg-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.12)]">
            <div
              className={`h-full bg-gradient-to-r transition-[width] duration-200 ${progressClass[phase]}`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

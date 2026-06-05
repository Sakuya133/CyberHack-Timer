"use client";

import { formatDuration } from "@/lib/time";
import type { StopwatchLap, StopwatchStatus } from "@/types/timer";

interface StopwatchPanelProps {
  elapsedMs: number;
  formattedElapsed: string;
  laps: StopwatchLap[];
  onLap: () => void;
  onPause: () => void;
  onReset: () => void;
  onResume: () => void;
  onStart: () => void;
  status: StopwatchStatus;
}

const actionButtonClass =
  "min-h-11 rounded-md border border-cyan-300/30 px-4 py-2 text-sm font-semibold text-cyan-50 transition hover:border-cyan-200 hover:bg-cyan-200/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-40";
const primaryButtonClass =
  "border-emerald-300 bg-emerald-300/15 text-emerald-50 shadow-[0_0_18px_rgba(52,211,153,0.16)] hover:bg-emerald-300/20";

export function StopwatchPanel({
  elapsedMs,
  formattedElapsed,
  laps,
  onLap,
  onPause,
  onReset,
  onResume,
  onStart,
  status,
}: StopwatchPanelProps) {
  const primaryAction =
    status === "running" ? onPause : status === "paused" ? onResume : onStart;
  const primaryLabel =
    status === "running" ? "Pause" : status === "paused" ? "Resume" : "Start";

  return (
    <section className="rounded-lg border border-emerald-300/20 bg-black/45 p-4 shadow-[0_0_28px_rgba(16,185,129,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-black uppercase text-emerald-100">
            Stopwatch
          </h2>
          <p className="font-mono text-sm text-slate-400">{formattedElapsed}</p>
        </div>
        <span className="rounded-md border border-emerald-300/25 px-2 py-1 font-mono text-xs uppercase text-emerald-200">
          {status}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          className={`${actionButtonClass} ${primaryButtonClass}`}
          onClick={primaryAction}
        >
          {primaryLabel}
        </button>
        <button
          type="button"
          className={actionButtonClass}
          onClick={onReset}
        >
          Reset
        </button>
        <button
          type="button"
          className="col-span-2 min-h-11 rounded-md border border-amber-300/35 px-4 py-2 text-sm font-semibold text-amber-100 transition hover:border-amber-200 hover:bg-amber-200/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          disabled={elapsedMs <= 0}
          onClick={onLap}
        >
          Lap / Mark Time
        </button>
      </div>

      <div className="mt-5">
        <h3 className="font-display text-xs font-black uppercase text-slate-300">
          Laps
        </h3>
        <ol className="mt-2 max-h-60 space-y-2 overflow-auto pr-1">
          {laps.length === 0 ? (
            <li className="rounded-md border border-slate-700/70 px-3 py-3 font-mono text-sm text-slate-500">
              No marks yet
            </li>
          ) : (
            laps.map((lap, index) => (
              <li
                key={lap.id}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-md border border-slate-700/80 bg-slate-950/70 px-3 py-2 font-mono text-sm"
              >
                <span className="text-emerald-200">#{laps.length - index}</span>
                <span className="text-slate-100">
                  {formatDuration(lap.elapsedMs, { rounding: "floor" })}
                </span>
                <span className="text-slate-400">
                  +{formatDuration(lap.splitMs, { rounding: "floor" })}
                </span>
              </li>
            ))
          )}
        </ol>
      </div>
    </section>
  );
}

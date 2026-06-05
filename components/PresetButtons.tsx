"use client";

import { TIMER_PRESETS } from "@/types/timer";

interface PresetButtonsProps {
  currentMinutes: number;
  onSelectPreset: (minutes: number) => void;
}

const baseButtonClass =
  "min-h-11 rounded-md border border-cyan-400/25 px-3 py-2 text-sm font-semibold text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-300/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
const activeButtonClass =
  "border-emerald-300 bg-emerald-300/15 text-emerald-100 shadow-[0_0_18px_rgba(52,211,153,0.18)]";

export function PresetButtons({
  currentMinutes,
  onSelectPreset,
}: PresetButtonsProps) {
  const customActive = !TIMER_PRESETS.some(
    (preset) => Math.abs(preset.minutes - currentMinutes) < 0.01,
  );

  return (
    <div className="grid grid-cols-2 gap-2">
      {TIMER_PRESETS.map((preset) => {
        const isActive = Math.abs(preset.minutes - currentMinutes) < 0.01;

        return (
          <button
            key={preset.id}
            type="button"
            className={`${baseButtonClass} ${isActive ? activeButtonClass : ""}`}
            onClick={() => onSelectPreset(preset.minutes)}
          >
            <span className="block">{preset.label}</span>
            <span className="block text-xs text-cyan-200/70">
              {preset.minutes} min
            </span>
          </button>
        );
      })}
      <button
        type="button"
        className={`${baseButtonClass} ${
          customActive ? activeButtonClass : ""
        }`}
        onClick={() => onSelectPreset(currentMinutes)}
      >
        <span className="block">Custom</span>
        <span className="block text-xs text-cyan-200/70">Current</span>
      </button>
    </div>
  );
}

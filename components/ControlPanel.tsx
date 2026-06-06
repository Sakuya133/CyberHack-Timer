"use client";

import { useEffect, useState } from "react";
import { PresetButtons } from "@/components/PresetButtons";
import {
  formatCompactTimeInput,
  parseCompactTimeInput,
} from "@/lib/time";
import {
  SOUND_MODES,
  type AppMode,
  type RunStatus,
  type SoundMode,
  type TimerSettings,
  type WarningMark,
} from "@/types/timer";

type NumericSettingKey =
  | "durationMinutes"
  | "focusFlashIntervalMinutes"
  | "focusFlashDurationSeconds"
  | "finalWarningMinutes";

interface CompactTimeInputProps {
  id: string;
  label: string;
  maxSeconds: number;
  minSeconds: number;
  onSecondsChange: (seconds: number) => void;
  valueSeconds: number;
}

interface TimerControls {
  onPause: () => void;
  onReset: () => void;
  onResume: () => void;
  onStart: () => void;
  status: RunStatus;
}

interface ControlPanelProps {
  displayMode: boolean;
  isFullscreen: boolean;
  mode: AppMode;
  onApplyPreset: (minutes: number) => void;
  onDisplayModeChange: (displayMode: boolean) => void;
  onFullscreenToggle: () => void;
  onModeChange: (mode: AppMode) => void;
  onResetSettings: () => void;
  onSettingsChange: (settings: TimerSettings) => void;
  settings: TimerSettings;
  timerControls: TimerControls;
  wakeLockLabel: string;
  warningMarks: WarningMark[];
}

const fieldClass =
  "mt-2 min-h-11 w-full rounded-md border border-cyan-300/25 bg-slate-950/80 px-3 py-2 font-mono text-sm text-slate-50 outline-none transition placeholder:text-slate-600 focus:border-cyan-200 focus:ring-2 focus:ring-cyan-300/20";
const sectionClass =
  "rounded-lg border border-cyan-300/18 bg-black/42 p-4 shadow-[0_0_28px_rgba(34,211,238,0.08)]";
const actionButtonClass =
  "min-h-11 rounded-md border border-cyan-300/30 px-4 py-2 text-sm font-semibold text-cyan-50 transition hover:border-cyan-200 hover:bg-cyan-200/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-40";
const activeSegmentClass =
  "border-emerald-300 bg-emerald-300/15 text-emerald-50 shadow-[0_0_18px_rgba(52,211,153,0.16)]";

const soundLabels: Record<SoundMode, string> = {
  visual: "Visual only",
  beep: "Beep on warning",
  "final-alarm": "Final alarm only",
};

function CompactTimeInput({
  id,
  label,
  maxSeconds,
  minSeconds,
  onSecondsChange,
  valueSeconds,
}: CompactTimeInputProps) {
  const [draftValue, setDraftValue] = useState(
    formatCompactTimeInput(valueSeconds),
  );
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      const timeoutId = window.setTimeout(() => {
        setDraftValue(formatCompactTimeInput(valueSeconds));
      }, 0);

      return () => {
        window.clearTimeout(timeoutId);
      };
    }
  }, [isFocused, valueSeconds]);

  const commitSeconds = (seconds: number) => {
    const clampedSeconds = Math.min(
      Math.max(Math.round(seconds), minSeconds),
      maxSeconds,
    );

    onSecondsChange(clampedSeconds);
    setDraftValue(formatCompactTimeInput(clampedSeconds));
  };

  return (
    <div>
      <label htmlFor={id} className="font-mono text-sm text-slate-300">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        className={fieldClass}
        value={draftValue}
        placeholder="00.01"
        onBlur={() => {
          setIsFocused(false);

          if (draftValue.trim().length === 0) {
            setDraftValue(formatCompactTimeInput(valueSeconds));
            return;
          }

          const parsedSeconds = parseCompactTimeInput(draftValue);

          if (parsedSeconds === null) {
            setDraftValue(formatCompactTimeInput(valueSeconds));
            return;
          }

          commitSeconds(parsedSeconds);
        }}
        onChange={(event) => {
          const nextValue = event.currentTarget.value;
          setDraftValue(nextValue);

          const parsedSeconds = parseCompactTimeInput(nextValue);

          if (
            parsedSeconds !== null &&
            parsedSeconds >= minSeconds &&
            parsedSeconds <= maxSeconds
          ) {
            onSecondsChange(parsedSeconds);
          }
        }}
        onFocus={() => setIsFocused(true)}
      />
    </div>
  );
}

export function ControlPanel({
  displayMode,
  isFullscreen,
  mode,
  onApplyPreset,
  onDisplayModeChange,
  onFullscreenToggle,
  onModeChange,
  onResetSettings,
  onSettingsChange,
  settings,
  timerControls,
  wakeLockLabel,
  warningMarks,
}: ControlPanelProps) {
  const updateSetting = <K extends keyof TimerSettings>(
    key: K,
    value: TimerSettings[K],
  ) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  const updateNumberSetting = (key: NumericSettingKey, value: number) => {
    updateSetting(key, value);
  };

  const primaryTimerAction =
    timerControls.status === "running" || timerControls.status === "overtime"
      ? timerControls.onPause
      : timerControls.status === "paused"
        ? timerControls.onResume
        : timerControls.onStart;
  const primaryTimerLabel =
    timerControls.status === "running" || timerControls.status === "overtime"
      ? "Pause"
      : timerControls.status === "paused"
        ? "Resume"
        : "Start";

  return (
    <aside className="max-h-none overflow-auto lg:max-h-[calc(100svh-2rem)]">
      <div className="space-y-4">
        <section className={sectionClass}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-black uppercase text-cyan-100">
                Control Deck
              </h2>
              <p className="font-mono text-xs text-slate-400">
                {wakeLockLabel}
              </p>
            </div>
            <button
              type="button"
              className={actionButtonClass}
              onClick={onFullscreenToggle}
            >
              {isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {(["timer", "stopwatch"] as const).map((nextMode) => (
              <button
                key={nextMode}
                type="button"
                className={`${actionButtonClass} ${
                  mode === nextMode ? activeSegmentClass : ""
                }`}
                onClick={() => onModeChange(nextMode)}
              >
                {nextMode === "timer" ? "Timer" : "Stopwatch"}
              </button>
            ))}
          </div>

          <label className="mt-4 flex min-h-11 items-center justify-between gap-3 rounded-md border border-slate-700/80 bg-slate-950/70 px-3 py-2">
            <span className="font-mono text-sm text-slate-200">
              Display Mode
            </span>
            <input
              type="checkbox"
              className="h-5 w-5 accent-cyan-300"
              checked={displayMode}
              onChange={(event) =>
                onDisplayModeChange(event.currentTarget.checked)
              }
            />
          </label>
        </section>

        {mode === "timer" ? (
          <section className={sectionClass}>
            <h2 className="font-display text-base font-black uppercase text-cyan-100">
              Timer Controls
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                className={`${actionButtonClass} ${activeSegmentClass}`}
                onClick={primaryTimerAction}
              >
                {primaryTimerLabel}
              </button>
              <button
                type="button"
                className={actionButtonClass}
                onClick={timerControls.onReset}
              >
                Reset
              </button>
            </div>
          </section>
        ) : null}

        <section className={sectionClass}>
          <h2 className="font-display text-base font-black uppercase text-cyan-100">
            Presets
          </h2>
          <div className="mt-3">
            <PresetButtons
              currentMinutes={settings.durationMinutes}
              onSelectPreset={onApplyPreset}
            />
          </div>
        </section>

        <section className={sectionClass}>
          <h2 className="font-display text-base font-black uppercase text-cyan-100">
            Session
          </h2>
          <div className="mt-4 grid gap-4">
            <div>
              <label
                htmlFor="team-name"
                className="font-mono text-sm text-slate-300"
              >
                Team name
              </label>
              <input
                id="team-name"
                type="text"
                className={fieldClass}
                value={settings.teamName}
                onChange={(event) =>
                  updateSetting("teamName", event.currentTarget.value)
                }
              />
            </div>
            <div>
              <label
                htmlFor="session-title"
                className="font-mono text-sm text-slate-300"
              >
                Session title
              </label>
              <input
                id="session-title"
                type="text"
                className={fieldClass}
                value={settings.sessionTitle}
                onChange={(event) =>
                  updateSetting("sessionTitle", event.currentTarget.value)
                }
              />
            </div>
          </div>
        </section>

        <section className={sectionClass}>
          <h2 className="font-display text-base font-black uppercase text-cyan-100">
            Timing
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <CompactTimeInput
              id="duration-minutes"
              label="Duration"
              minSeconds={1}
              maxSeconds={180 * 60}
              valueSeconds={settings.durationMinutes * 60}
              onSecondsChange={(seconds) =>
                updateNumberSetting("durationMinutes", seconds / 60)
              }
            />
            <CompactTimeInput
              id="flash-interval"
              label="Focus Flash Interval"
              minSeconds={1}
              maxSeconds={60 * 60}
              valueSeconds={settings.focusFlashIntervalMinutes * 60}
              onSecondsChange={(seconds) =>
                updateNumberSetting("focusFlashIntervalMinutes", seconds / 60)
              }
            />
            <CompactTimeInput
              id="flash-duration"
              label="Focus Flash Duration"
              minSeconds={1}
              maxSeconds={30}
              valueSeconds={settings.focusFlashDurationSeconds}
              onSecondsChange={(seconds) =>
                updateNumberSetting("focusFlashDurationSeconds", seconds)
              }
            />
            <CompactTimeInput
              id="final-warning"
              label="Final Warning"
              minSeconds={1}
              maxSeconds={60 * 60}
              valueSeconds={settings.finalWarningMinutes * 60}
              onSecondsChange={(seconds) =>
                updateNumberSetting("finalWarningMinutes", seconds / 60)
              }
            />
          </div>

          <p className="mt-3 font-mono text-xs text-slate-500">
            Format: 1 = 1 minute, 00.01 = 1 second.
          </p>

          <label className="mt-4 flex min-h-11 items-center justify-between gap-3 rounded-md border border-cyan-300/20 bg-slate-950/70 px-3 py-2">
            <span className="font-mono text-sm text-slate-200">
              Enable Focus Flash
            </span>
            <input
              type="checkbox"
              className="h-5 w-5 accent-cyan-300"
              checked={settings.focusFlashEnabled}
              onChange={(event) =>
                updateSetting(
                  "focusFlashEnabled",
                  event.currentTarget.checked,
                )
              }
            />
          </label>
        </section>

        <section className={sectionClass}>
          <h2 className="font-display text-base font-black uppercase text-cyan-100">
            Sound
          </h2>
          <div className="mt-4 grid gap-2">
            {SOUND_MODES.map((soundMode) => (
              <button
                key={soundMode}
                type="button"
                className={`${actionButtonClass} ${
                  settings.soundMode === soundMode ? activeSegmentClass : ""
                }`}
                onClick={() => updateSetting("soundMode", soundMode)}
              >
                {soundLabels[soundMode]}
              </button>
            ))}
          </div>
        </section>

        <section className={sectionClass}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-black uppercase text-cyan-100">
              Warning Marks
            </h2>
            <button
              type="button"
              className="min-h-10 rounded-md border border-red-300/35 px-3 py-2 text-sm font-semibold text-red-100 transition hover:border-red-200 hover:bg-red-300/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
              onClick={onResetSettings}
            >
              Reset Defaults
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {warningMarks.map((mark) => (
              <span
                key={`${mark.kind}-${mark.remainingMs}`}
                className="rounded-md border border-slate-700 bg-slate-950/70 px-2 py-1 font-mono text-xs text-slate-300"
              >
                {mark.label}
              </span>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
}

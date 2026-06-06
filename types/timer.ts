export const SOUND_MODES = [
  "visual",
  "beep",
  "final-alarm",
] as const;

export type AppMode = "timer" | "stopwatch";
export type RunStatus =
  | "ready"
  | "running"
  | "paused"
  | "complete"
  | "overtime";
export type StopwatchStatus = "ready" | "running" | "paused";
export type SoundMode = (typeof SOUND_MODES)[number];
export type TimerPhase =
  | "safe"
  | "warning"
  | "danger"
  | "final"
  | "complete"
  | "overtime";
export type WarningKind = "interval" | "final" | "complete";

export interface TimerSettings {
  teamName: string;
  sessionTitle: string;
  durationMinutes: number;
  focusFlashEnabled: boolean;
  focusFlashIntervalMinutes: number;
  focusFlashDurationSeconds: number;
  finalWarningMinutes: number;
  soundMode: SoundMode;
}

export interface WarningMark {
  remainingMs: number;
  remainingSeconds: number;
  kind: WarningKind;
  label: string;
}

export interface WarningEvent extends WarningMark {
  id: string;
  createdAt: number;
}

export interface StopwatchLap {
  id: string;
  elapsedMs: number;
  splitMs: number;
  createdAt: number;
}

export interface TimerPreset {
  id: string;
  label: string;
  minutes: number;
}

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  teamName: "CyberHack Finalist",
  sessionTitle: "Final Presentation",
  durationMinutes: 25,
  focusFlashEnabled: true,
  focusFlashIntervalMinutes: 5,
  focusFlashDurationSeconds: 5,
  finalWarningMinutes: 1,
  soundMode: "visual",
};

export const TIMER_PRESETS: TimerPreset[] = [
  { id: "presentation", label: "Presentation", minutes: 25 },
  { id: "qa", label: "Q & A", minutes: 10 },
];

import {
  DEFAULT_TIMER_SETTINGS,
  SOUND_MODES,
  type SoundMode,
  type TimerPhase,
  type TimerSettings,
  type WarningKind,
  type WarningMark,
} from "@/types/timer";

export const SECOND_MS = 1_000;
export const MINUTE_MS = 60 * SECOND_MS;

interface FormatDurationOptions {
  alwaysHours?: boolean;
  rounding?: "ceil" | "floor";
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function minutesToMs(minutes: number): number {
  return Math.round(Math.max(0, minutes) * MINUTE_MS);
}

export function secondsToMs(seconds: number): number {
  return Math.round(Math.max(0, seconds) * SECOND_MS);
}

export function parseCompactTimeInput(value: string): number | null {
  const normalizedValue = value.trim().replace(":", ".");

  if (normalizedValue.length === 0) {
    return null;
  }

  if (/^\d+$/.test(normalizedValue)) {
    return Number(normalizedValue) * 60;
  }

  const match = normalizedValue.match(/^(\d*)\.(\d{1,2})$/);

  if (!match) {
    return null;
  }

  const minutes = match[1] ? Number(match[1]) : 0;
  const seconds = Number(match[2]);

  if (!Number.isFinite(minutes) || !Number.isFinite(seconds) || seconds > 59) {
    return null;
  }

  return minutes * 60 + seconds;
}

export function formatCompactTimeInput(totalSeconds: number): string {
  const normalizedSeconds = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(normalizedSeconds / 60);
  const seconds = normalizedSeconds % 60;

  if (seconds === 0) {
    return minutes.toString();
  }

  const minuteLabel = minutes === 0 ? "00" : minutes.toString();

  return `${minuteLabel}.${seconds.toString().padStart(2, "0")}`;
}

export function generateWarningMarkSeconds(
  totalDurationSeconds: number,
  focusFlashIntervalMinutes: number,
  finalWarningMinutes: number,
): number[] {
  const marks = new Set<number>();
  const normalizedDurationSeconds = Math.max(
    0,
    Math.round(totalDurationSeconds),
  );
  const intervalSeconds = Math.round(
    Math.max(0, focusFlashIntervalMinutes) * 60,
  );
  const finalWarningSeconds = Math.round(Math.max(0, finalWarningMinutes) * 60);

  if (intervalSeconds > 0) {
    for (
      let elapsedSeconds = intervalSeconds;
      elapsedSeconds < normalizedDurationSeconds;
      elapsedSeconds += intervalSeconds
    ) {
      marks.add(normalizedDurationSeconds - elapsedSeconds);
    }
  }

  if (
    finalWarningSeconds > 0 &&
    finalWarningSeconds < normalizedDurationSeconds
  ) {
    marks.add(finalWarningSeconds);
  }

  marks.add(0);

  return Array.from(marks).sort((a, b) => b - a);
}

export function formatDuration(
  ms: number,
  options: FormatDurationOptions = {},
): string {
  const normalizedMs = Math.max(0, ms);
  const rounding = options.rounding ?? "ceil";
  const totalSeconds =
    rounding === "floor"
      ? Math.floor(normalizedMs / SECOND_MS)
      : Math.ceil(normalizedMs / SECOND_MS);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (options.alwaysHours || hours > 0) {
    return [
      hours.toString().padStart(2, "0"),
      minutes.toString().padStart(2, "0"),
      seconds.toString().padStart(2, "0"),
    ].join(":");
  }

  return [
    minutes.toString().padStart(2, "0"),
    seconds.toString().padStart(2, "0"),
  ].join(":");
}

export function formatSignedDuration(
  ms: number,
  options: FormatDurationOptions = {},
): string {
  const sign = ms < 0 ? "-" : "";

  return `${sign}${formatDuration(Math.abs(ms), options)}`;
}

export function getTimerPhase(
  remainingMs: number,
  finalWarningMs: number,
): TimerPhase {
  if (remainingMs < 0) {
    return "overtime";
  }

  if (remainingMs === 0) {
    return "complete";
  }

  const finalThresholdMs = Math.min(Math.max(finalWarningMs, 0), MINUTE_MS);

  if (finalThresholdMs > 0 && remainingMs <= finalThresholdMs) {
    return "final";
  }

  if (remainingMs <= 5 * MINUTE_MS) {
    return "danger";
  }

  if (remainingMs <= 10 * MINUTE_MS) {
    return "warning";
  }

  return "safe";
}

export function getProgressPercent(totalMs: number, remainingMs: number): number {
  if (totalMs <= 0) {
    return 100;
  }

  return clampNumber(((totalMs - remainingMs) / totalMs) * 100, 0, 100);
}

export function buildWarningMarks(
  settings: TimerSettings,
  totalDurationMs: number,
): WarningMark[] {
  const totalDurationSeconds = Math.round(totalDurationMs / SECOND_MS);
  const finalWarningSeconds = Math.round(settings.finalWarningMinutes * 60);

  return generateWarningMarkSeconds(
    totalDurationSeconds,
    settings.focusFlashIntervalMinutes,
    settings.finalWarningMinutes,
  ).map((remainingSeconds) => {
    let kind: WarningKind = "interval";

    if (remainingSeconds === 0) {
      kind = "complete";
    } else if (remainingSeconds === finalWarningSeconds) {
      kind = "final";
    }

    const remainingMs = secondsToMs(remainingSeconds);

    return {
      remainingMs,
      remainingSeconds,
      kind,
      label:
        kind === "complete"
          ? "TIME'S UP"
          : `${formatDuration(remainingMs)} REMAINING`,
    };
  });
}

export function getStatusText(status: string): string {
  switch (status) {
    case "running":
      return "RUNNING";
    case "paused":
      return "PAUSED";
    case "complete":
      return "TIME'S UP";
    case "overtime":
      return "OVERTIME";
    default:
      return "READY";
  }
}

export function sanitizeTimerSettings(value: unknown): TimerSettings {
  const record =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {};

  const readString = (key: keyof TimerSettings, fallback: string) => {
    const item = record[key];
    return typeof item === "string" && item.trim().length > 0
      ? item.trim()
      : fallback;
  };

  const readBoolean = (key: keyof TimerSettings, fallback: boolean) => {
    const item = record[key];
    return typeof item === "boolean" ? item : fallback;
  };

  const readNumber = (
    key: keyof TimerSettings,
    fallback: number,
    min: number,
    max: number,
    legacyKey?: string,
  ) => {
    const item =
      typeof record[key] === "undefined" && legacyKey
        ? record[legacyKey]
        : record[key];
    const parsed =
      typeof item === "number"
        ? item
        : typeof item === "string"
          ? Number(item)
          : Number.NaN;

    return Number.isFinite(parsed) ? clampNumber(parsed, min, max) : fallback;
  };

  const readSoundMode = (): SoundMode => {
    const item = record.soundMode;
    return typeof item === "string" && SOUND_MODES.includes(item as SoundMode)
      ? (item as SoundMode)
      : DEFAULT_TIMER_SETTINGS.soundMode;
  };

  return {
    teamName: readString("teamName", DEFAULT_TIMER_SETTINGS.teamName),
    sessionTitle: readString("sessionTitle", DEFAULT_TIMER_SETTINGS.sessionTitle),
    durationMinutes: readNumber(
      "durationMinutes",
      DEFAULT_TIMER_SETTINGS.durationMinutes,
      1 / 60,
      180,
    ),
    focusFlashEnabled: readBoolean(
      "focusFlashEnabled",
      DEFAULT_TIMER_SETTINGS.focusFlashEnabled,
    ),
    focusFlashIntervalMinutes: readNumber(
      "focusFlashIntervalMinutes",
      DEFAULT_TIMER_SETTINGS.focusFlashIntervalMinutes,
      1 / 60,
      60,
      "flashIntervalMinutes",
    ),
    focusFlashDurationSeconds: readNumber(
      "focusFlashDurationSeconds",
      DEFAULT_TIMER_SETTINGS.focusFlashDurationSeconds,
      1,
      30,
      "flashDurationSeconds",
    ),
    finalWarningMinutes: readNumber(
      "finalWarningMinutes",
      DEFAULT_TIMER_SETTINGS.finalWarningMinutes,
      1 / 60,
      60,
    ),
    soundMode: readSoundMode(),
  };
}

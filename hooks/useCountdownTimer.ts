"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildWarningMarks,
  formatDuration,
  getProgressPercent,
  getTimerPhase,
  minutesToMs,
} from "@/lib/time";
import type {
  RunStatus,
  TimerPhase,
  TimerSettings,
  WarningEvent,
  WarningMark,
} from "@/types/timer";

interface CountdownTimerState {
  activeWarning: WarningEvent | null;
  formattedRemaining: string;
  isFocusFlashing: boolean;
  pause: () => void;
  phase: TimerPhase;
  progressPercent: number;
  remainingMs: number;
  reset: () => void;
  resume: () => void;
  start: () => void;
  status: RunStatus;
  totalDurationMs: number;
  triggeredWarningMarks: number[];
  warningMarks: WarningMark[];
}

export function useCountdownTimer(
  settings: TimerSettings,
): CountdownTimerState {
  const totalDurationMs = useMemo(
    () => minutesToMs(settings.durationMinutes),
    [settings.durationMinutes],
  );
  const finalWarningMs = useMemo(
    () => minutesToMs(settings.finalWarningMinutes),
    [settings.finalWarningMinutes],
  );
  const warningMarks = useMemo(
    () => buildWarningMarks(settings, totalDurationMs),
    [settings, totalDurationMs],
  );

  const [status, setStatus] = useState<RunStatus>("ready");
  const [remainingMs, setRemainingMs] = useState(totalDurationMs);
  const [activeWarning, setActiveWarning] = useState<WarningEvent | null>(null);
  const [isFocusFlashing, setIsFocusFlashing] = useState(false);
  const [triggeredWarningMarks, setTriggeredWarningMarks] = useState<number[]>(
    [],
  );

  const remainingAtRunStartRef = useRef(totalDurationMs);
  const runStartedAtRef = useRef(0);
  const previousRemainingRef = useRef(totalDurationMs);
  const triggeredWarningMarksRef = useRef<Set<number>>(new Set());
  const warningConfigKey = `${totalDurationMs}-${settings.focusFlashIntervalMinutes}-${settings.finalWarningMinutes}`;

  const clearTriggeredWarnings = useCallback(() => {
    triggeredWarningMarksRef.current.clear();
    setTriggeredWarningMarks([]);
    setActiveWarning(null);
    setIsFocusFlashing(false);
  }, []);

  const readRunningRemaining = useCallback(() => {
    if (runStartedAtRef.current === 0) {
      return remainingAtRunStartRef.current;
    }

    return Math.max(
      remainingAtRunStartRef.current - (Date.now() - runStartedAtRef.current),
      0,
    );
  }, []);

  const triggerWarnings = useCallback(
    (previousRemainingMs: number, currentRemainingMs: number) => {
      const previousRemainingSeconds = Math.ceil(previousRemainingMs / 1_000);
      const currentRemainingSeconds = Math.ceil(currentRemainingMs / 1_000);
      const crossedMarks = warningMarks.filter(
        (mark) =>
          previousRemainingSeconds > mark.remainingSeconds &&
          currentRemainingSeconds <= mark.remainingSeconds &&
          !triggeredWarningMarksRef.current.has(mark.remainingSeconds),
      );

      if (crossedMarks.length === 0) {
        return;
      }

      crossedMarks.forEach((mark) => {
        triggeredWarningMarksRef.current.add(mark.remainingSeconds);
      });
      setTriggeredWarningMarks(
        Array.from(triggeredWarningMarksRef.current).sort((a, b) => b - a),
      );

      if (!settings.focusFlashEnabled) {
        return;
      }

      const urgentMark = crossedMarks.reduce((lowestMark, mark) =>
        mark.remainingSeconds < lowestMark.remainingSeconds ? mark : lowestMark,
      );

      setActiveWarning({
        ...urgentMark,
        id: `${urgentMark.remainingSeconds}-${Date.now()}`,
        createdAt: Date.now(),
      });
      setIsFocusFlashing(true);
    },
    [settings.focusFlashEnabled, warningMarks],
  );

  const start = useCallback(() => {
    clearTriggeredWarnings();
    setRemainingMs(totalDurationMs);
    remainingAtRunStartRef.current = totalDurationMs;
    previousRemainingRef.current = totalDurationMs;
    runStartedAtRef.current = Date.now();
    setStatus("running");
  }, [clearTriggeredWarnings, totalDurationMs]);

  const pause = useCallback(() => {
    if (status !== "running") {
      return;
    }

    const currentRemainingMs = readRunningRemaining();
    setRemainingMs(currentRemainingMs);
    remainingAtRunStartRef.current = currentRemainingMs;
    previousRemainingRef.current = currentRemainingMs;
    runStartedAtRef.current = 0;
    setStatus("paused");
  }, [readRunningRemaining, status]);

  const resume = useCallback(() => {
    if (status !== "paused" || remainingMs <= 0) {
      return;
    }

    remainingAtRunStartRef.current = remainingMs;
    previousRemainingRef.current = remainingMs;
    runStartedAtRef.current = Date.now();
    setStatus("running");
  }, [remainingMs, status]);

  const reset = useCallback(() => {
    clearTriggeredWarnings();
    setRemainingMs(totalDurationMs);
    remainingAtRunStartRef.current = totalDurationMs;
    previousRemainingRef.current = totalDurationMs;
    runStartedAtRef.current = 0;
    setStatus("ready");
  }, [clearTriggeredWarnings, totalDurationMs]);

  useEffect(() => {
    triggeredWarningMarksRef.current.clear();

    const timeoutId = window.setTimeout(() => {
      setTriggeredWarningMarks([]);
      setActiveWarning(null);
      setIsFocusFlashing(false);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [warningConfigKey]);

  useEffect(() => {
    if (status !== "ready") {
      return;
    }

    triggeredWarningMarksRef.current.clear();
    remainingAtRunStartRef.current = totalDurationMs;
    previousRemainingRef.current = totalDurationMs;
    runStartedAtRef.current = 0;

    const timeoutId = window.setTimeout(() => {
      setTriggeredWarningMarks([]);
      setActiveWarning(null);
      setIsFocusFlashing(false);
      setRemainingMs(totalDurationMs);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [status, totalDurationMs]);

  useEffect(() => {
    if (settings.focusFlashEnabled) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setActiveWarning(null);
      setIsFocusFlashing(false);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [settings.focusFlashEnabled]);

  useEffect(() => {
    if (status !== "running") {
      return;
    }

    const tick = () => {
      const currentRemainingMs = readRunningRemaining();

      triggerWarnings(previousRemainingRef.current, currentRemainingMs);
      previousRemainingRef.current = currentRemainingMs;
      setRemainingMs(currentRemainingMs);

      if (currentRemainingMs <= 0) {
        remainingAtRunStartRef.current = 0;
        runStartedAtRef.current = 0;
        setStatus("complete");
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 100);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [readRunningRemaining, status, triggerWarnings]);

  useEffect(() => {
    if (!activeWarning) {
      return;
    }

    const timeoutId = window.setTimeout(
      () => {
        setActiveWarning((currentWarning) =>
          currentWarning?.id === activeWarning.id ? null : currentWarning,
        );
        setIsFocusFlashing(false);
      },
      Math.max(1, settings.focusFlashDurationSeconds) * 1_000,
    );

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [activeWarning, settings.focusFlashDurationSeconds]);

  return {
    activeWarning,
    formattedRemaining: formatDuration(remainingMs),
    isFocusFlashing,
    pause,
    phase: getTimerPhase(remainingMs, finalWarningMs),
    progressPercent: getProgressPercent(totalDurationMs, remainingMs),
    remainingMs,
    reset,
    resume,
    start,
    status,
    totalDurationMs,
    triggeredWarningMarks,
    warningMarks,
  };
}

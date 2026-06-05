"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatDuration } from "@/lib/time";
import type { StopwatchLap, StopwatchStatus } from "@/types/timer";

interface StopwatchState {
  addLap: () => void;
  elapsedMs: number;
  formattedElapsed: string;
  laps: StopwatchLap[];
  pause: () => void;
  reset: () => void;
  resume: () => void;
  start: () => void;
  status: StopwatchStatus;
}

export function useStopwatch(): StopwatchState {
  const [status, setStatus] = useState<StopwatchStatus>("ready");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<StopwatchLap[]>([]);

  const elapsedAtRunStartRef = useRef(0);
  const runStartedAtRef = useRef(0);

  const readRunningElapsed = useCallback(() => {
    if (runStartedAtRef.current === 0) {
      return elapsedAtRunStartRef.current;
    }

    return Math.max(
      elapsedAtRunStartRef.current + Date.now() - runStartedAtRef.current,
      0,
    );
  }, []);

  const readCurrentElapsed = useCallback(() => {
    return status === "running" ? readRunningElapsed() : elapsedMs;
  }, [elapsedMs, readRunningElapsed, status]);

  const start = useCallback(() => {
    setElapsedMs(0);
    setLaps([]);
    elapsedAtRunStartRef.current = 0;
    runStartedAtRef.current = Date.now();
    setStatus("running");
  }, []);

  const pause = useCallback(() => {
    if (status !== "running") {
      return;
    }

    const currentElapsedMs = readRunningElapsed();
    setElapsedMs(currentElapsedMs);
    elapsedAtRunStartRef.current = currentElapsedMs;
    runStartedAtRef.current = 0;
    setStatus("paused");
  }, [readRunningElapsed, status]);

  const resume = useCallback(() => {
    if (status !== "paused") {
      return;
    }

    elapsedAtRunStartRef.current = elapsedMs;
    runStartedAtRef.current = Date.now();
    setStatus("running");
  }, [elapsedMs, status]);

  const reset = useCallback(() => {
    setElapsedMs(0);
    setLaps([]);
    elapsedAtRunStartRef.current = 0;
    runStartedAtRef.current = 0;
    setStatus("ready");
  }, []);

  const addLap = useCallback(() => {
    const currentElapsedMs = readCurrentElapsed();

    if (currentElapsedMs <= 0) {
      return;
    }

    setLaps((currentLaps) => {
      const previousElapsedMs = currentLaps[0]?.elapsedMs ?? 0;
      const splitMs = Math.max(currentElapsedMs - previousElapsedMs, 0);

      return [
        {
          id: `${Date.now()}-${currentLaps.length + 1}`,
          elapsedMs: currentElapsedMs,
          splitMs,
          createdAt: Date.now(),
        },
        ...currentLaps,
      ];
    });
  }, [readCurrentElapsed]);

  useEffect(() => {
    if (status !== "running") {
      return;
    }

    const tick = () => {
      setElapsedMs(readRunningElapsed());
    };

    tick();
    const intervalId = window.setInterval(tick, 100);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [readRunningElapsed, status]);

  return {
    addLap,
    elapsedMs,
    formattedElapsed: formatDuration(elapsedMs, { rounding: "floor" }),
    laps,
    pause,
    reset,
    resume,
    start,
    status,
  };
}

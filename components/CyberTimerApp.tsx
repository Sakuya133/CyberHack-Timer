"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { ControlPanel } from "@/components/ControlPanel";
import { StopwatchPanel } from "@/components/StopwatchPanel";
import { TimerDisplay } from "@/components/TimerDisplay";
import { useCountdownTimer } from "@/hooks/useCountdownTimer";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useStopwatch } from "@/hooks/useStopwatch";
import { useWakeLock, type WakeLockState } from "@/hooks/useWakeLock";
import { getStatusText, MINUTE_MS, sanitizeTimerSettings } from "@/lib/time";
import {
  DEFAULT_TIMER_SETTINGS,
  type AppMode,
  type TimerPhase,
  type TimerSettings,
  type WarningKind,
} from "@/types/timer";

const SETTINGS_STORAGE_KEY = "cyberhack-timekeeper-settings-v1";

const wakeLockLabels: Record<WakeLockState, string> = {
  enabled: "Screen awake enabled",
  error: "Screen awake unavailable",
  inactive: "Screen awake inactive",
  unsupported: "Screen awake unsupported",
};

type AudioContextConstructor = new () => AudioContext;

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: AudioContextConstructor;
}

function getStopwatchProgress(elapsedMs: number): number {
  return ((elapsedMs % MINUTE_MS) / MINUTE_MS) * 100;
}

function playWarningTone(kind: WarningKind) {
  if (typeof window === "undefined") {
    return;
  }

  const AudioContextCtor =
    window.AudioContext ??
    (window as WindowWithWebkitAudio).webkitAudioContext;

  if (!AudioContextCtor) {
    return;
  }

  const audioContext = new AudioContextCtor();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const durationSeconds = kind === "complete" ? 0.7 : 0.18;
  const frequency = kind === "complete" ? 220 : 880;

  oscillator.type = kind === "complete" ? "sawtooth" : "square";
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
  gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.08, audioContext.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    audioContext.currentTime + durationSeconds,
  );

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + durationSeconds);
  oscillator.onended = () => {
    void audioContext.close();
  };
}

export function CyberTimerApp() {
  const [settings, setSettings] = useState<TimerSettings>(
    DEFAULT_TIMER_SETTINGS,
  );
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [mode, setMode] = useState<AppMode>("timer");
  const [displayMode, setDisplayMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const playedWarningIdRef = useRef<string | null>(null);

  const countdown = useCountdownTimer(settings);
  const stopwatch = useStopwatch();
  const activeWarning = mode === "timer" ? countdown.activeWarning : null;
  const activeStatus = mode === "timer" ? countdown.status : stopwatch.status;
  const timerIsActive =
    countdown.status === "running" || countdown.status === "overtime";
  const isOvertime = mode === "timer" && countdown.status === "overtime";
  const phase: TimerPhase = mode === "timer" ? countdown.phase : "safe";
  const progressPercent =
    mode === "timer"
      ? countdown.progressPercent
      : getStopwatchProgress(stopwatch.elapsedMs);
  const formattedTime =
    mode === "timer" ? countdown.formattedRemaining : stopwatch.formattedElapsed;
  const wakeLockState = useWakeLock(
    (activeStatus === "running" || activeStatus === "overtime") &&
      (mode === "timer" || mode === "stopwatch"),
  );
  const wakeLockLabel = wakeLockLabels[wakeLockState];

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      try {
        const storedSettings = window.localStorage.getItem(SETTINGS_STORAGE_KEY);

        if (storedSettings) {
          setSettings(sanitizeTimerSettings(JSON.parse(storedSettings)));
        }
      } catch {
        setSettings(DEFAULT_TIMER_SETTINGS);
      } finally {
        setSettingsLoaded(true);
      }
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    if (!settingsLoaded) {
      return;
    }

    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify(sanitizeTimerSettings(settings)),
    );
  }, [settings, settingsLoaded]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (!countdown.activeWarning) {
      return;
    }

    if (playedWarningIdRef.current === countdown.activeWarning.id) {
      return;
    }

    playedWarningIdRef.current = countdown.activeWarning.id;

    if (settings.soundMode === "visual") {
      return;
    }

    if (
      settings.soundMode === "final-alarm" &&
      countdown.activeWarning.kind !== "complete"
    ) {
      return;
    }

    playWarningTone(countdown.activeWarning.kind);
  }, [countdown.activeWarning, settings.soundMode]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }

      await document.documentElement.requestFullscreen();
    } catch {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  }, []);

  const runPrimaryAction = useCallback(() => {
    if (mode === "timer") {
      if (timerIsActive) {
        countdown.pause();
        return;
      }

      if (countdown.status === "paused") {
        countdown.resume();
        return;
      }

      countdown.start();
      return;
    }

    if (stopwatch.status === "running") {
      stopwatch.pause();
      return;
    }

    if (stopwatch.status === "paused") {
      stopwatch.resume();
      return;
    }

    stopwatch.start();
  }, [countdown, mode, stopwatch, timerIsActive]);

  const resetActiveMode = useCallback(() => {
    if (mode === "timer") {
      countdown.reset();
      return;
    }

    stopwatch.reset();
  }, [countdown, mode, stopwatch]);

  const switchMode = useCallback(
    (nextMode?: AppMode) => {
      const resolvedMode =
        nextMode ?? (mode === "timer" ? "stopwatch" : "timer");

      if (resolvedMode === mode) {
        return;
      }

      if (
        mode === "timer" &&
        (countdown.status === "running" || countdown.status === "overtime")
      ) {
        countdown.pause();
      }

      if (mode === "stopwatch" && stopwatch.status === "running") {
        stopwatch.pause();
      }

      setMode(resolvedMode);
    },
    [countdown, mode, stopwatch],
  );

  const addStopwatchLap = useCallback(() => {
    if (mode === "stopwatch") {
      stopwatch.addLap();
    }
  }, [mode, stopwatch]);

  useKeyboardShortcuts({
    onFullscreenToggle: toggleFullscreen,
    onLap: addStopwatchLap,
    onModeSwitch: () => switchMode(),
    onPrimaryAction: runPrimaryAction,
    onReset: resetActiveMode,
    onToggleControls: () => setDisplayMode((current) => !current),
  });

  const layoutClass = displayMode
    ? "cyber-content min-h-[100svh] p-3 sm:p-4"
    : "cyber-content grid min-h-[100svh] gap-4 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(360px,430px)] lg:p-4";
  const focusFlashOverlayStyle = {
    "--focus-flash-duration": `${Math.max(
      1,
      settings.focusFlashDurationSeconds,
    )}s`,
  } as CSSProperties;

  const statusText = useMemo(() => getStatusText(activeStatus), [activeStatus]);

  return (
    <div className="cyber-screen">
      <div
        className={`focus-flash-overlay ${
          countdown.isFocusFlashing ? "is-active" : ""
        } ${isOvertime ? "is-overtime" : ""}`}
        style={focusFlashOverlayStyle}
        aria-hidden="true"
      />
      <main className={layoutClass}>
        <TimerDisplay
          activeWarning={activeWarning}
          displayMode={displayMode}
          formattedTime={formattedTime}
          phase={phase}
          progressPercent={progressPercent}
          sessionTitle={settings.sessionTitle}
          statusText={statusText}
          teamName={settings.teamName}
          isOvertime={isOvertime}
        />

        {!displayMode ? (
          <div className="space-y-4">
            <ControlPanel
              displayMode={displayMode}
              isFullscreen={isFullscreen}
              mode={mode}
              onApplyPreset={(minutes) =>
                setSettings((currentSettings) => ({
                  ...currentSettings,
                  durationMinutes: minutes,
                }))
              }
              onDisplayModeChange={setDisplayMode}
              onFullscreenToggle={toggleFullscreen}
              onModeChange={switchMode}
              onResetSettings={() => setSettings(DEFAULT_TIMER_SETTINGS)}
              onSettingsChange={setSettings}
              settings={settings}
              timerControls={{
                onPause: countdown.pause,
                onReset: countdown.reset,
                onResume: countdown.resume,
                onStart: countdown.start,
                status: countdown.status,
              }}
              wakeLockLabel={wakeLockLabel}
              warningMarks={countdown.warningMarks}
            />

            {mode === "stopwatch" ? (
              <StopwatchPanel
                elapsedMs={stopwatch.elapsedMs}
                formattedElapsed={stopwatch.formattedElapsed}
                laps={stopwatch.laps}
                onLap={stopwatch.addLap}
                onPause={stopwatch.pause}
                onReset={stopwatch.reset}
                onResume={stopwatch.resume}
                onStart={stopwatch.start}
                status={stopwatch.status}
              />
            ) : null}
          </div>
        ) : null}
      </main>
    </div>
  );
}

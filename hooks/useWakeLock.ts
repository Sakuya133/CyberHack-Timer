"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type WakeLockState = "inactive" | "enabled" | "unsupported" | "error";

export function useWakeLock(shouldLock: boolean): WakeLockState {
  const [state, setState] = useState<WakeLockState>("inactive");
  const sentinelRef = useRef<WakeLockSentinel | null>(null);

  const releaseWakeLock = useCallback(async () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;

    if (sentinel && !sentinel.released) {
      try {
        await sentinel.release();
      } catch {
        setState("error");
        return;
      }
    }

    setState("inactive");
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (typeof navigator === "undefined" || typeof document === "undefined") {
      return;
    }

    if (sentinelRef.current && !sentinelRef.current.released) {
      setState("enabled");
      return;
    }

    const wakeLockApi =
      typeof navigator.wakeLock === "undefined" ? undefined : navigator.wakeLock;

    if (!wakeLockApi) {
      setState("unsupported");
      return;
    }

    if (document.visibilityState !== "visible") {
      setState("inactive");
      return;
    }

    try {
      const sentinel = await wakeLockApi.request("screen");
      sentinelRef.current = sentinel;
      setState("enabled");

      sentinel.addEventListener("release", () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
          setState("inactive");
        }
      });
    } catch {
      sentinelRef.current = null;
      setState("error");
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      if (shouldLock) {
        void requestWakeLock();
        return;
      }

      void releaseWakeLock();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [releaseWakeLock, requestWakeLock, shouldLock]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && shouldLock) {
        void requestWakeLock();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [requestWakeLock, shouldLock]);

  useEffect(() => {
    const onBeforeUnload = () => {
      void releaseWakeLock();
    };

    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      void releaseWakeLock();
    };
  }, [releaseWakeLock]);

  return state;
}

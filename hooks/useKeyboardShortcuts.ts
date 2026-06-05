"use client";

import { useEffect } from "react";

interface KeyboardShortcutHandlers {
  onFullscreenToggle: () => void;
  onLap: () => void;
  onModeSwitch: () => void;
  onPrimaryAction: () => void;
  onReset: () => void;
  onToggleControls: () => void;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return Boolean(
    target.closest('input, textarea, select, button, [contenteditable="true"]'),
  );
}

export function useKeyboardShortcuts({
  onFullscreenToggle,
  onLap,
  onModeSwitch,
  onPrimaryAction,
  onReset,
  onToggleControls,
}: KeyboardShortcutHandlers): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        onPrimaryAction();
        return;
      }

      switch (event.key.toLowerCase()) {
        case "r":
          event.preventDefault();
          onReset();
          break;
        case "f":
          event.preventDefault();
          onFullscreenToggle();
          break;
        case "h":
          event.preventDefault();
          onToggleControls();
          break;
        case "s":
          event.preventDefault();
          onModeSwitch();
          break;
        case "l":
          event.preventDefault();
          onLap();
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [
    onFullscreenToggle,
    onLap,
    onModeSwitch,
    onPrimaryAction,
    onReset,
    onToggleControls,
  ]);
}

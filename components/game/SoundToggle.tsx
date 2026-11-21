"use client";
import { useEffect, useSyncExternalStore } from "react";
import { armSound, isSoundOn, setSoundOn, subscribeSound } from "@/lib/sfx";

/** Mute / unmute button shown in the top bar. Persists in localStorage ("treason:sound"). */
export function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, isSoundOn, () => true);
  useEffect(() => armSound(), []);
  return (
    <button
      type="button"
      className={`btn tiny sound-toggle${on ? "" : " off"}`}
      aria-pressed={on}
      aria-label="Sound"
      title={on ? "Sound on (click to mute)" : "Sound off (click to unmute)"}
      onClick={() => setSoundOn(!on)}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.2v13.6l-4.8-4.3H4z" fill="currentColor" />
        {on ? (
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M15.2 9.2a4 4 0 0 1 0 5.6" />
            <path d="M17.8 6.6a7.6 7.6 0 0 1 0 10.8" />
          </g>
        ) : (
          <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
            <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" />
          </g>
        )}
      </svg>
    </button>
  );
}

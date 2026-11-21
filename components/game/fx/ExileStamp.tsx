"use client";

export const STAMP_MS = 1900;

/** A brief ink-stamp moment when a player is exiled. Pointer-events none, removed by the caller. */
export function ExileStamp({ name, you }: { name: string; you: boolean }) {
  return (
    <div className="fx-stamp-layer" aria-hidden="true">
      <div className="fx-stamp">
        <span className="fx-stamp-word">Exiled</span>
        <span className="fx-stamp-name">{you ? "You" : name}</span>
      </div>
    </div>
  );
}

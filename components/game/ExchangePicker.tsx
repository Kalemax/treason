"use client";
import { useState } from "react";
import { PlayingCard } from "@/components/cards";
import type { Role } from "@/lib/roles";
import type { Send } from "./shared";

/** Envoy exchange: choose which of the offered cards to keep. */
export function ExchangePicker({ options, keepCount, send, busy }: { options: Role[]; keepCount: number; send: Send; busy: boolean }) {
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (i: number) => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : s.length < keepCount ? [...s, i] : s));
  return (
    <div className="prompt">
      <h3>
        Exchange: keep {keepCount} card{keepCount === 1 ? "" : "s"}
      </h3>
      <p className="muted small">The first {keepCount} are your current hand; the rest were drawn from the Court.</p>
      <div className="exchange-cards">
        {options.map((r, i) => (
          <PlayingCard key={i} role={r} size="md" onPick={() => toggle(i)} selected={sel.includes(i)} />
        ))}
      </div>
      <button className="btn primary" disabled={busy || sel.length !== keepCount} onClick={() => send({ type: "exchange", keep: sel })}>
        Keep selected
      </button>
    </div>
  );
}

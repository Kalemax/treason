"use client";
import { useState } from "react";
import { PlayingCard } from "@/components/cards";
import type { Role } from "@/lib/roles";
import { roleStyle, type Send } from "./shared";

/** Envoy exchange (or Twins' Grand Exchange, `title`; or Rose & Thorn's Confessor Consult): choose which of the offered cards to keep. */
export function ExchangePicker({
  title,
  options,
  keepCount,
  send,
  busy,
  consult = false,
}: {
  title?: string;
  options: Role[];
  keepCount: number;
  send: Send;
  busy: boolean;
  consult?: boolean;
}) {
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (i: number) => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : s.length < keepCount ? [...s, i] : s));
  const done = sel.length === keepCount;
  // The first keepCount options are the hand you already held; the rest were drawn from the Court.
  const slot = (r: Role, i: number) => {
    const on = sel.includes(i);
    return (
      <div key={i} className={`xc-slot${on ? " on" : ""}${done && !on ? " out" : ""}`}>
        <PlayingCard role={r} size="md" onPick={() => toggle(i)} selected={on} />
        <span className="xc-tag" aria-hidden="true">
          {on ? "Keep" : done ? "Return" : ""}
        </span>
      </div>
    );
  };
  const hand = options.slice(0, keepCount);
  const drawn = options.slice(keepCount);
  return (
    <div key="exchange" className="prompt prompt-exchange" style={roleStyle(consult ? "confessor" : "envoy")}>
      <p className="prompt-eyebrow">{title ?? (consult ? "Consult" : "Exchange")}</p>
      <h3 className="prompt-title">
        Keep {keepCount} card{keepCount === 1 ? "" : "s"}
      </h3>
      <div className={`xc-groups${options.length > 4 ? " many" : ""}`}>
        <div className="xc-group">
          <span className="xc-label">Your hand</span>
          <div className="xc-cards">{hand.map((r, i) => slot(r, i))}</div>
        </div>
        <div className="xc-group drawn">
          <span className="xc-label">From the Court</span>
          <div className="xc-cards">{drawn.map((r, i) => slot(r, i + keepCount))}</div>
        </div>
      </div>
      <div className="xc-foot">
        <span className={`xc-count${done ? " done" : ""}`} aria-live="polite">
          {sel.length} of {keepCount} chosen
        </span>
        <button className="btn primary" disabled={busy || sel.length !== keepCount} onClick={() => send({ type: "exchange", keep: sel })}>
          Keep selected
        </button>
      </div>
    </div>
  );
}

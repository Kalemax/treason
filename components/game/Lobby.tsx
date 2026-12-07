"use client";
import { useEffect, useRef, useState } from "react";
import { joinGameReq, type Seat } from "@/lib/client";
import { MAX_PLAYERS } from "@/lib/roles";
import { variantOf } from "@/lib/variant";
import type { GameView } from "@/lib/view";
import type { Send } from "./shared";
import { VariantPicker, VariantRules } from "./VariantPicker";
import { CourtPicker } from "./variants/CourtPicker";
import { courtRoles } from "@/lib/rules";
import { isRivalCourt } from "@/lib/variants/rivalCourt";

const NAME_KEY = "treason:name";

/** Remember the player's name between visits. Storage may be unavailable; never throw. */
export function rememberName(name: string) {
  try {
    if (name.trim()) localStorage.setItem(NAME_KEY, name.trim());
  } catch {}
}

/** Name state prefilled from localStorage after mount (keeps server and client markup identical). */
export function useRememberedName(): [string, (n: string) => void] {
  const [name, setName] = useState("");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(NAME_KEY);
      if (saved) setName((cur) => cur || saved);
    } catch {}
  }, []);
  return [name, setName];
}

/** Deterministic hue from an id, so a player keeps their colour. */
function hueOf(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 2654435761) >>> 0;
  h ^= h >>> 15;
  return (h >>> 0) % 360;
}

function monogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const second = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + second).toUpperCase();
}

/** Copy text; falls back to a hidden textarea where the async clipboard is blocked. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyButton({ label, getText }: { label: string; getText: () => string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  return (
    <button
      type="button"
      className={`btn lobby-copy-btn${done ? " done" : ""}`}
      onClick={async () => {
        if (await copyText(getText())) {
          setDone(true);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => setDone(false), 1800);
        }
      }}
    >
      <span aria-live="polite">{done ? "Copied" : label}</span>
    </button>
  );
}

/** Shown to someone who opened an invite link and has no seat yet. */
export function JoinHere({ code, onJoined }: { code: string; onJoined: (s: Seat) => void }) {
  const [name, setName] = useRememberedName();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const join = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await joinGameReq(code, name);
      rememberName(name);
      onJoined({ token: r.token, playerId: r.playerId });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="panel narrow invite">
      <p className="eyebrow">You are summoned</p>
      <h2 className="invite-title">Join the court</h2>
      <p className="muted invite-sub">You have been invited to game</p>
      <div className="code-plate" aria-label={`Game code ${code.split("").join(" ")}`}>
        {code.split("").map((c, i) => (
          <span key={i}>{c}</span>
        ))}
      </div>
      <label>
        Your name
        <input
          value={name}
          maxLength={20}
          autoFocus
          autoComplete="nickname"
          placeholder="e.g. Natasha"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && name.trim() && !busy && join()}
        />
      </label>
      <button className="btn primary big" disabled={busy || !name.trim()} onClick={join}>
        {busy ? "Taking your seat…" : "Take a seat"}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Lobby({ view, send, leave, busy }: { view: GameView; send: Send; leave: () => void; busy: boolean }) {
  const isHost = view.youId === view.hostId;
  const n = view.players.length;
  const seats = Array.from({ length: MAX_PLAYERS }, (_, i) => view.players[i] ?? null);
  const need = 2 - n;
  return (
    <div className="lobby">
      <header className="lobby-head">
        <p className="eyebrow">The court is gathering</p>
        <div className="code-plate big" aria-label={`Game code ${view.code.split("").join(" ")}`}>
          {view.code.split("").map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </div>
        <div className="btn-row">
          <CopyButton label="Copy code" getText={() => view.code} />
          <CopyButton label="Copy invite link" getText={() => `${window.location.origin}/g/${view.code}`} />
        </div>
      </header>

      <section className="lobby-table" aria-label="Players">
        <ul className="lobby-seats">
          {seats.map((p, i) =>
            p ? (
              <li key={p.id} className={`lobby-seat filled${p.id === view.youId ? " me" : ""}`} style={{ ["--hue" as string]: hueOf(p.id) }}>
                <span className="lobby-avatar" aria-hidden="true">
                  {p.isBot ? (
                    <svg viewBox="0 0 24 24">
                      <rect x="5" y="8" width="14" height="11" rx="3" />
                      <path d="M12 4v4M9.5 13h.01M14.5 13h.01M9 16.5h6" />
                    </svg>
                  ) : (
                    monogram(p.name)
                  )}
                </span>
                <span className="lobby-seat-name" title={p.name}>
                  {p.name}
                </span>
                <span className="lobby-seat-badges">
                  {p.id === view.hostId && <span className="badge gold">host</span>}
                  {p.isBot && <span className="badge bot">bot</span>}
                  {p.id === view.youId && <span className="badge you">you</span>}
                  {p.id === view.lastWinnerId && <span className="badge gold">last winner</span>}
                </span>
                {isHost && p.id !== view.youId && (
                  <button
                    className="btn tiny danger lobby-seat-kick"
                    disabled={busy}
                    aria-label={`Kick ${p.name}`}
                    onClick={() => send({ type: "kick", playerId: p.id })}
                  >
                    Kick
                  </button>
                )}
              </li>
            ) : (
              <li key={`open-${i}`} className="lobby-seat open">
                <span className="lobby-avatar" aria-hidden="true">
                  +
                </span>
                <span className="lobby-seat-name">Open seat</span>
              </li>
            ),
          )}
        </ul>
        <p className="lobby-seat-count muted small">
          {n} of {MAX_PLAYERS} seats filled. 2 to {MAX_PLAYERS} players.
        </p>
      </section>

      <section className="lobby-mode panel" aria-label="Game mode">
        {isHost ? (
          <VariantPicker value={view.variant} onChange={(variant) => send({ type: "setVariant", variant })} disabled={busy} />
        ) : (
          <>
            <p className="lobby-mode-name">
              Mode: <strong>{variantOf(view).name}</strong>
            </p>
            <VariantRules variant={view.variant} className="lobby-mode-rules" />
          </>
        )}
      </section>

      {isRivalCourt(view) && <CourtPicker court={courtRoles(view)} isHost={isHost} send={send} busy={busy} />}

      <div className="lobby-actions">
        {isHost ? (
          <>
            <button className="btn primary big" disabled={busy || n < 2} onClick={() => send({ type: "start" })}>
              Start game
            </button>
            {n < 2 && (
              <p className="muted small">
                Need {need} more player{need === 1 ? "" : "s"} to start. Share the code, or add a bot.
              </p>
            )}
          </>
        ) : (
          <p className="lobby-waiting">
            Waiting for the host to start<span className="lobby-dots" aria-hidden="true" />
          </p>
        )}
        <div className="btn-row">
          {isHost && (
            <button className="btn" disabled={busy || n >= MAX_PLAYERS} onClick={() => send({ type: "addBot" })}>
              + Add bot
            </button>
          )}
          <button className="btn ghost" disabled={busy} onClick={leave}>
            Leave
          </button>
        </div>
      </div>
    </div>
  );
}

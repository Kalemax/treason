"use client";
import { useState } from "react";
import { joinGameReq, type Seat } from "@/lib/client";
import { MAX_PLAYERS } from "@/lib/roles";
import type { GameView } from "@/lib/view";
import type { Send } from "./shared";

/** Shown to someone who opened an invite link and has no seat yet. */
export function JoinHere({ code, onJoined }: { code: string; onJoined: (s: Seat) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const join = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await joinGameReq(code, name);
      onJoined({ token: r.token, playerId: r.playerId });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="panel narrow">
      <h2>Join game {code}</h2>
      <label>
        Your name
        <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && join()} />
      </label>
      <button className="btn primary" disabled={busy || !name.trim()} onClick={join}>
        Join
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export function Lobby({ view, send, leave, busy }: { view: GameView; send: Send; leave: () => void; busy: boolean }) {
  const isHost = view.youId === view.hostId;
  return (
    <div className="panel narrow">
      <h2>Lobby</h2>
      <p className="muted">
        Share the code <strong>{view.code}</strong> or the invite link. 2–6 players.
      </p>
      <ul className="lobby-list">
        {view.players.map((p) => (
          <li key={p.id}>
            <span>
              {p.name}
              {p.isBot && <span className="badge bot">bot</span>}
              {p.id === view.hostId && <span className="badge">host</span>}
              {p.id === view.youId && <span className="badge you">you</span>}
              {p.id === view.lastWinnerId && <span className="badge gold">last winner</span>}
            </span>
            {isHost && p.id !== view.youId && (
              <button className="btn tiny danger" disabled={busy} onClick={() => send({ type: "kick", playerId: p.id })}>
                Kick
              </button>
            )}
          </li>
        ))}
      </ul>
      {isHost && (
        <button className="btn" disabled={busy || view.players.length >= MAX_PLAYERS} onClick={() => send({ type: "addBot" })}>
          + Add bot
        </button>
      )}
      {isHost ? (
        <button className="btn primary" disabled={busy || view.players.length < 2} onClick={() => send({ type: "start" })}>
          {view.players.length < 2 ? "Waiting for players…" : "Start game"}
        </button>
      ) : (
        <p className="muted">Waiting for the host to start…</p>
      )}
      <button className="btn ghost" disabled={busy} onClick={leave}>
        Leave
      </button>
    </div>
  );
}

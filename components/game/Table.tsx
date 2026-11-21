"use client";
import { useEffect, useState } from "react";
import { PlayingCard } from "@/components/cards";
import { Coins } from "@/components/Coins";
import type { ActionType } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { PlayerSeat } from "./PlayerSeat";
import { Prompt } from "./Prompt";
import { ReferencePanel } from "./ReferenceChart";
import type { Send } from "./shared";

/** The game in progress: opponents, the centre of the table, your hand, and the reference chart. */
export function Table({ view, me, send, busy }: { view: GameView; me: PublicPlayer | null; send: Send; busy: boolean }) {
  const [targeting, setTargeting] = useState<ActionType | null>(null);
  const others = view.players.filter((p) => p.id !== view.youId);
  const phase = view.phase;
  const awaiting = "awaiting" in phase ? phase.awaiting : [];
  const pickingCard =
    (phase.type === "loseInfluence" && phase.playerId === view.youId) ||
    (phase.type === "challengeDefense" && phase.defenderId === view.youId);

  // Drop a half-chosen target if the game moves on.
  const myTurnToAct = phase.type === "action" && view.currentPlayerId === view.youId;
  useEffect(() => {
    if (!myTurnToAct) setTargeting(null);
  }, [myTurnToAct]);

  const chooseTarget = (id: string) => {
    if (!targeting) return;
    const action = targeting;
    setTargeting(null);
    send({ type: "action", action, targetId: id });
  };

  return (
    <div className="table-layout">
      <section className={`opponents${targeting ? " targeting" : ""}`}>
        {others.map((p) => (
          <PlayerSeat
            key={p.id}
            p={p}
            isTurn={p.id === view.currentPlayerId}
            waiting={awaiting.includes(p.id)}
            isHost={p.id === view.hostId}
            targetable={!!targeting && p.alive && !busy}
            onPick={() => chooseTarget(p.id)}
          />
        ))}
      </section>

      <section className="center">
        <div className="court">
          <div className="court-deck">
            <PlayingCard role={null} size="fluid" />
          </div>
          <div className="muted small">Court: {view.deckCount} cards</div>
        </div>
        <div className="center-stack">
          {/* GameEffects portals "what just happened" announcements into this slot. Keep the id. */}
          <div id="table-herald" className="table-herald" />
          <Prompt view={view} me={me} send={send} busy={busy} targeting={targeting} setTargeting={setTargeting} />
        </div>
      </section>

      {me && (
        <section className={`my-area${me.id === view.currentPlayerId ? " turn" : ""}`}>
          <div className="my-info">
            <h3>
              {me.name} {!me.alive && <span className="badge danger">exiled</span>}
            </h3>
            <Coins n={me.coins} size="lg" />
          </div>
          <div className="my-cards">
            {me.cards.map((c, i) => (
              <PlayingCard
                key={i}
                role={c.role}
                size="lg"
                lost={c.revealed}
                onPick={pickingCard && !c.revealed ? () => send({ type: "reveal", cardIndex: i }) : undefined}
                disabled={busy}
              />
            ))}
          </div>
        </section>
      )}

      <aside className="sidebar">
        <ReferencePanel />
      </aside>
    </div>
  );
}

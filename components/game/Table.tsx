"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { PlayingCard, RoleAvatar } from "@/components/cards";
import { Coins } from "@/components/Coins";
import { ROLES, type ActionType, type Role } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { PlayerSeat, PoisonBadge, SEAT_ROLE_LABEL, SeatAvatar, seatRoles } from "./PlayerSeat";
import { Prompt } from "./Prompt";
import { ReferencePanel } from "./ReferenceChart";
import { playerName, type Send } from "./shared";

/** The Court deck: a face-down stack whose visible thickness follows the number of cards. */
function CourtDeck({ count }: { count: number }) {
  const layers = Math.min(Math.max(count - 1, 0), 9);
  const edges: string[] = [];
  for (let i = 1; i <= layers; i++) {
    const o = i * 1.6;
    // Alternate paper edge and a hairline gap so the stack reads as separate cards.
    edges.push(`${o * 0.55}px ${o}px 0 ${i % 2 ? "var(--deck-edge)" : "var(--deck-gap)"}`);
  }
  edges.push(`${layers * 0.9 + 4}px ${layers * 1.6 + 8}px 14px rgba(0, 0, 0, 0.5)`);
  return (
    <div className="court" aria-label={`Court deck: ${count} card${count === 1 ? "" : "s"}`}>
      <div className="court-deck" style={{ "--deck-shadow": edges.join(", "), "--deck-lift": `${layers * 1.6}px` } as CSSProperties}>
        {count > 0 ? <PlayingCard role={null} size="fluid" /> : <div className="court-empty" />}
      </div>
      <div className="court-label">
        <span className="court-title">The Court</span>
        <span className="court-count">
          {count} card{count === 1 ? "" : "s"}
        </span>
      </div>
    </div>
  );
}

/** The game in progress: opponents, the centre of the table, your hand, and the reference chart. */
export function Table({ view, me, send, busy }: { view: GameView; me: PublicPlayer | null; send: Send; busy: boolean }) {
  const [targeting, setTargeting] = useState<ActionType | null>(null);
  const others = view.players.filter((p) => p.id !== view.youId);
  const phase = view.phase;
  const awaiting = "awaiting" in phase ? phase.awaiting : [];
  const giving = phase.type === "masquerade" && phase.act.actorId === view.youId;
  const pickingCard =
    (phase.type === "loseInfluence" && phase.playerId === view.youId) ||
    (phase.type === "challengeDefense" && phase.defenderId === view.youId) ||
    giving;
  // Cards you privately know, by player and card index.
  const known = new Map<string, Map<number, Role>>();
  for (const k of view.you?.known ?? []) {
    if (!known.has(k.playerId)) known.set(k.playerId, new Map());
    known.get(k.playerId)!.set(k.cardIndex, k.role);
  }
  // Your latest Masquerade, shown for a little while after it happens.
  const swap = view.you?.swap;
  const lastLog = view.log.at(-1)?.id ?? 0;
  const freshSwap = swap && lastLog - swap.id <= 6 && phase.type !== "ended" ? swap : null;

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

  /** Who the action being aimed may target: anyone still in, but nobody already poisoned. */
  const canTarget = (p: PublicPlayer) => p.alive && !(targeting === "poison" && p.poisoned);

  const ended = phase.type === "ended";
  const turnId = ended ? null : view.currentPlayerId;
  const roles = seatRoles(view);
  const myRole = me ? roles[me.id] : undefined;
  const myTurn = !!me && me.id === turnId;
  const myWaiting = !!me && awaiting.includes(me.id);

  const myCls = [
    "my-area",
    myTurn && "turn",
    pickingCard && "picking",
    me && !me.alive && "out",
    myWaiting && "waiting",
    myRole && `role-${myRole}`,
  ]
    .filter(Boolean)
    .join(" ");

  let myBanner: string | null = null;
  if (me) {
    if (!me.alive) myBanner = ended ? "Exiled" : "Exiled · you are watching";
    else if (pickingCard)
      myBanner = giving ? "Choose a card to give" : phase.type === "challengeDefense" ? "Reveal a card" : "Choose a card to lose";
    else if (myTurn) myBanner = targeting ? "Choose a target" : "Your turn";
    else if (myWaiting) myBanner = myRole === "targeted" ? "Targeted · your move" : "Your move";
    else if (myRole) myBanner = SEAT_ROLE_LABEL[myRole];
  }

  return (
    <div className={`table-layout${targeting ? " is-targeting" : ""}`}>
      <div className="table-rail">
        <div className="felt">
          <section
            className={`opponents${targeting ? " targeting" : ""}`}
            data-count={others.length}
            style={{ "--n": others.length } as CSSProperties}
          >
            {others.map((p, i) => (
              <PlayerSeat
                key={p.id}
                p={p}
                isTurn={p.id === turnId}
                waiting={awaiting.includes(p.id)}
                isHost={p.id === view.hostId}
                targetable={!!targeting && canTarget(p) && !busy}
                onPick={() => chooseTarget(p.id)}
                index={i}
                role={roles[p.id]}
                dimmed={!!targeting && !canTarget(p)}
                known={known.get(p.id)}
              />
            ))}
          </section>

          <section className="center">
            <CourtDeck count={view.deckCount} />
            <div className="center-stack">
              {/* GameEffects portals "what just happened" announcements into this slot. Keep the id. */}
              <div id="table-herald" className="table-herald" />
              <Prompt view={view} me={me} send={send} busy={busy} targeting={targeting} setTargeting={setTargeting} />
              {freshSwap && (
                <p className="swap-note" aria-live="polite">
                  <RoleAvatar role={freshSwap.gave} size={22} />
                  <span>
                    You gave {ROLES[freshSwap.gave].name} to{" "}
                    {playerName(view, freshSwap.withId)} and got {ROLES[freshSwap.got].name}
                  </span>
                  <RoleAvatar role={freshSwap.got} size={22} />
                </p>
              )}
            </div>
          </section>

          {me ? (
            <section className={myCls} aria-label="Your hand">
              {myBanner && <div className="my-banner">{myBanner}</div>}
              <div className="my-info">
                <SeatAvatar id={me.id} name={me.name} />
                <div className="my-id">
                  <h3 className="my-name" title={me.name}>
                    {me.name}
                  </h3>
                  <div className="my-sub">
                    <span className="my-you">You</span>
                    {me.id === view.hostId && <span className="badge">host</span>}
                    {me.poisoned && <PoisonBadge />}
                  </div>
                </div>
                <div className="my-purse">
                  <Coins n={me.coins} size="lg" />
                </div>
              </div>
              <div className="my-cards">
                {me.cards.map((c, i) => (
                  <div key={i} className={`hand-slot${c.revealed ? " is-lost" : ""}`} style={{ "--slot": i - (me.cards.length - 1) / 2 } as CSSProperties}>
                    <PlayingCard
                      role={c.role}
                      size="lg"
                      lost={c.revealed}
                      onPick={pickingCard && !c.revealed ? () => send(giving ? { type: "give", cardIndex: i } : { type: "reveal", cardIndex: i }) : undefined}
                      disabled={busy}
                    />
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <section className="my-area spectating" aria-label="Spectating">
              <div className="spectator-plate">
                <span className="spectator-eye" aria-hidden="true" />
                <div>
                  <strong>You are watching</strong>
                  <span className="muted small">You have no seat at this table.</span>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <aside className="sidebar">
        <ReferencePanel court={view.court} />
      </aside>
    </div>
  );
}

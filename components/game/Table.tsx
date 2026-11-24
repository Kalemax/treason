"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { PlayingCard } from "@/components/cards";
import { Coins } from "@/components/Coins";
import { ACTIONS, HOUSES, type ActionType, type Role } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { AlmsBox, HouseChip, HouseGlyph } from "./Houses";
import { PlayerSeat, SEAT_ROLE_LABEL, SeatAvatar, seatRoles } from "./PlayerSeat";
import { Prompt } from "./Prompt";
import { ReferencePanel } from "./ReferenceChart";
import type { Send } from "./shared";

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
export function Table({
  view,
  me,
  send,
  busy,
  initial,
}: {
  view: GameView;
  me: PublicPlayer | null;
  send: Send;
  busy: boolean;
  /** Start part-way through choosing a move (dev previews only). */
  initial?: { targeting?: ActionType; naming?: string };
}) {
  const [targeting, setTargeting] = useState<ActionType | null>(initial?.targeting ?? null);
  // Denounce: the chosen target, while the character to name is picked.
  const [naming, setNaming] = useState<string | null>(initial?.naming ?? null);
  const others = view.players.filter((p) => p.id !== view.youId);
  const phase = view.phase;
  const awaiting = "awaiting" in phase ? phase.awaiting : [];
  const pickingCard =
    (phase.type === "loseInfluence" && phase.playerId === view.youId) ||
    (phase.type === "challengeDefense" && phase.defenderId === view.youId);
  // The card of mine a Confessor is looking at right now, if any.
  const examinedIndex = phase.type === "examine" && phase.act.targetId === view.youId ? phase.cardIndex : -1;
  const legal = new Set(targeting && !naming ? (view.you?.targets?.[targeting] ?? []) : []);
  // What I have privately seen of each opponent's hand.
  const known: Record<string, Record<number, Role>> = {};
  for (const k of view.you?.known ?? []) (known[k.playerId] ??= {})[k.cardIndex] = k.role;

  // Drop a half-chosen target if the game moves on.
  const myTurnToAct = phase.type === "action" && view.currentPlayerId === view.youId;
  useEffect(() => {
    if (!myTurnToAct) {
      setTargeting(null);
      setNaming(null);
    }
  }, [myTurnToAct]);

  const chooseTarget = (id: string) => {
    if (!targeting) return;
    // A Denounce still needs a character named (see ActionPicker).
    if (targeting === "denounce") return setNaming(id);
    const action = targeting;
    setTargeting(null);
    send({ type: "action", action, targetId: id });
  };
  const retarget = (a: ActionType | null) => {
    setNaming(null);
    setTargeting(a);
  };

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
    else if (pickingCard) myBanner = phase.type === "challengeDefense" ? (phase.inverted ? "Choose a card to lose" : "Reveal a card") : "Choose a card to lose";
    else if (myTurn) myBanner = naming ? "Name a character" : targeting ? "Choose a target" : "Your turn";
    else if (myWaiting) myBanner = myRole === "targeted" ? "Targeted · your move" : "Your move";
    else if (myRole) myBanner = SEAT_ROLE_LABEL[myRole];
  }

  return (
    <div className={`table-layout${targeting && !naming ? " is-targeting" : ""}`}>
      <div className="table-rail">
        <div className={`felt${view.freeForAll && !ended ? " free-for-all" : ""}`}>
          {view.freeForAll && !ended && (
            <p className="ffa-note" title="Everyone left is in one house, so no one is protected by it">
              <HouseGlyph house={view.players.find((p) => p.alive && p.house)?.house ?? "rose"} size={13} />
              Free-for-all: one house, no protection
            </p>
          )}
          <section
            className={`opponents${targeting && !naming ? " targeting" : ""}`}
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
                targetable={!!targeting && legal.has(p.id) && !busy}
                onPick={() => chooseTarget(p.id)}
                index={i}
                role={roles[p.id] ?? (naming === p.id ? "targeted" : undefined)}
                dimmed={!!targeting && !naming && !p.alive}
                shielded={!!targeting && !naming && p.alive && !legal.has(p.id) && !!ACTIONS[targeting].hostile}
                known={known[p.id]}
                examined={phase.type === "examine" && phase.act.targetId === p.id ? phase.cardIndex : undefined}
              />
            ))}
          </section>

          <section className="center">
            <div className="center-piles">
              <CourtDeck count={view.deckCount} />
              <AlmsBox count={view.alms} />
            </div>
            <div className="center-stack">
              {/* GameEffects portals "what just happened" announcements into this slot. Keep the id. */}
              <div id="table-herald" className="table-herald" />
              <Prompt
                view={view}
                me={me}
                send={send}
                busy={busy}
                targeting={targeting}
                setTargeting={retarget}
                naming={naming}
                setNaming={setNaming}
              />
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
                    {me.house && (
                      <span className="my-house" style={{ color: HOUSES[me.house].color }}>
                        <HouseChip house={me.house} />
                      </span>
                    )}
                    {me.id === view.hostId && <span className="badge">host</span>}
                  </div>
                </div>
                <div className="my-purse">
                  <Coins n={me.coins} size="lg" />
                </div>
              </div>
              <div className="my-cards">
                {me.cards.map((c, i) => (
                  <div
                    key={i}
                    className={`hand-slot${c.revealed ? " is-lost" : ""}${i === examinedIndex ? " is-examined" : ""}`}
                    style={{ "--slot": i - (me.cards.length - 1) / 2 } as CSSProperties}
                  >
                    <PlayingCard
                      role={c.role}
                      size="lg"
                      lost={c.revealed}
                      onPick={pickingCard && !c.revealed ? () => send({ type: "reveal", cardIndex: i }) : undefined}
                      disabled={busy}
                    />
                    {i === examinedIndex && <span className="examined-tag">Being examined</span>}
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
        <ReferencePanel />
      </aside>
    </div>
  );
}

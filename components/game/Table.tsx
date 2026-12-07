"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { PlayingCard } from "@/components/cards";
import type { ActionType } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { HOUSES, isHostile, rosesAndThorns } from "@/lib/variants/roseThorn";
import { PlayerSeat, SEAT_ROLE_LABEL, SeatAvatar, seatRoles } from "./PlayerSeat";
import { Prompt } from "./Prompt";
import { ClaimedRow } from "./variants/Bounty";
import { ReferencePanel } from "./ReferenceChart";
import { SealedPurse } from "./variants/SealMark";
import type { Send } from "./shared";
import { knownCards, PoisonBadge, SwapNote } from "./variants/RivalCourt";
import { AlmsBox, HouseChip } from "./variants/Houses";
import { FreeForAllNote, knownByPlayer } from "./variants/RoseThorn";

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
  // Rose & Thorn's Denounce: the chosen target, while the character to name is picked.
  const [naming, setNaming] = useState<string | null>(initial?.naming ?? null);
  const others = view.players.filter((p) => p.id !== view.youId);
  const phase = view.phase;
  const awaiting = "awaiting" in phase ? phase.awaiting : [];
  // The Rival Court: choosing the card to give in your Masquerade.
  const giving = phase.type === "masquerade" && phase.act.actorId === view.youId;
  // Rose & Thorn: Questioned, I pick the card to show.
  const showing = phase.type === "showCard" && phase.act.targetId === view.youId;
  const pickingCard =
    (phase.type === "loseInfluence" && phase.playerId === view.youId) ||
    (phase.type === "challengeDefense" && phase.defenderId === view.youId) ||
    giving ||
    showing;
  // Rose & Thorn: the house rule (the server lists legal targets).
  const rt = rosesAndThorns(view);
  const picking = !!targeting && !naming;
  const legal = (p: PublicPlayer) => (rt && targeting ? (view.you?.targets?.[targeting] ?? []).includes(p.id) : canTarget(p));
  // What I privately know of others' hands (Masquerades, or Questions).
  const known = knownCards(view);
  // The card of mine a Confessor is looking at right now, if any.
  const examinedIndex = phase.type === "examine" && phase.act.targetId === view.youId ? phase.cardIndex : -1;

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
    else if (showing) myBanner = "Show a card";
    else if (pickingCard)
      myBanner = giving ? "Choose a card to give" : phase.type === "challengeDefense" && !phase.inverted ? "Reveal a card" : "Choose a card to lose";
    else if (myTurn) myBanner = naming ? "Name a character" : targeting ? "Choose a target" : "Your turn";
    else if (myWaiting) myBanner = myRole === "targeted" ? "Targeted · your move" : "Your move";
    else if (myRole) myBanner = SEAT_ROLE_LABEL[myRole];
  }

  return (
    <div className={`table-layout${picking ? " is-targeting" : ""}`}>
      <div className="table-rail">
        <div className={`felt${view.freeForAll && !ended ? " free-for-all" : ""}`}>
          {view.freeForAll && !ended && <FreeForAllNote view={view} />}
          <section
            className={`opponents${picking ? " targeting" : ""}`}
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
                targetable={picking && legal(p) && !busy}
                onPick={() => chooseTarget(p.id)}
                index={i}
                role={roles[p.id] ?? (naming === p.id ? "targeted" : undefined)}
                dimmed={picking && (rt ? !p.alive : !legal(p))}
                shielded={picking && rt && p.alive && !legal(p) && isHostile(targeting!)}
                variant={view.variant}
                known={known.get(p.id)}
                examined={phase.type === "examine" && phase.act.targetId === p.id ? phase.cardIndex : undefined}
              />
            ))}
          </section>

          <section className="center">
            {rt ? (
              <div className="center-piles">
                <CourtDeck count={view.deckCount} />
                <AlmsBox count={view.alms ?? 0} />
              </div>
            ) : (
              <CourtDeck count={view.deckCount} />
            )}
            <div className="center-stack">
              {/* GameEffects portals "what just happened" announcements into this slot. Keep the id. */}
              <div id="table-herald" className="table-herald" />
              <Prompt
                view={view}
                me={me}
                send={send}
                busy={busy}
                targeting={targeting}
                setTargeting={(a) => {
                  setNaming(null);
                  setTargeting(a);
                }}
                naming={naming}
                setNaming={setNaming}
              />
              <SwapNote view={view} />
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
                    {me.poisoned && me.alive && <PoisonBadge />}
                  </div>
                  <ClaimedRow p={me} />
                </div>
                <div className="my-purse">
                  <SealedPurse p={me} variant={view.variant} size="lg" mine />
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
                      onPick={
                        pickingCard && !c.revealed
                          ? () => send(giving ? { type: "give", cardIndex: i } : showing ? { type: "show", cardIndex: i } : { type: "reveal", cardIndex: i })
                          : undefined
                      }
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
        <ReferencePanel variant={view.variant} court={view.court} />
      </aside>
    </div>
  );
}

"use client";
import type { CSSProperties } from "react";
import { PlayingCard, RoleAvatar } from "@/components/cards";
import { Coins } from "@/components/Coins";
import { ANTIDOTE_PRICE, ROLES, type Role } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";

/** What a player is doing in the pending action, if anything. */
export type SeatRole = "acting" | "targeted" | "blocking" | "challenging" | "losing" | "winner";

/** Who is doing what right now, derived from the phase. Later entries win for the same player. */
export function seatRoles(view: GameView): Record<string, SeatRole> {
  const phase = view.phase;
  const out: Record<string, SeatRole> = {};
  if ("act" in phase) {
    out[phase.act.actorId] = "acting";
    if (phase.act.targetId) out[phase.act.targetId] = "targeted";
  }
  if (phase.type === "respondBlock") out[phase.block.blockerId] = "blocking";
  if (phase.type === "challengeDefense") {
    if (phase.block) out[phase.block.blockerId] = "blocking";
    out[phase.challengerId] = "challenging";
  }
  if (phase.type === "loseInfluence") out[phase.playerId] = "losing";
  if (phase.type === "ended") out[phase.winnerId] = "winner";
  return out;
}

/** A stable hue (0-359) for a player id, so their sigil is the same colour for everyone. */
function hueFor(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 360;
}

/** A round monogram sigil in the player's colour. */
export function SeatAvatar({ id, name }: { id: string; name: string }) {
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  return (
    <span className="seat-avatar" style={{ "--seat-hue": hueFor(id) } as CSSProperties} aria-hidden="true">
      {initial}
    </span>
  );
}

/** Short label for each SeatRole, shown as a marker on the seat (and on your hand). */
export const SEAT_ROLE_LABEL: Record<SeatRole, string> = {
  acting: "Acting",
  targeted: "Targeted",
  blocking: "Blocking",
  challenging: "Challenging",
  losing: "Losing a card",
  winner: "Victor",
};

/** Public marker for a poisoned player: they pay for the antidote or lose a card next turn. */
export function PoisonBadge() {
  return (
    <span className="badge poisoned" title={`Poisoned: pays ${ANTIDOTE_PRICE} or loses a card at the start of their turn`}>
      <svg viewBox="0 0 12 14" width="9" height="11" aria-hidden="true">
        <path d="M6 .5C8 3.4 10 5.6 10 8.4a4 4 0 0 1-8 0C2 5.6 4 3.4 6 .5Z" fill="currentColor" />
      </svg>
      <span className="poison-word">poisoned</span>
    </span>
  );
}

/** An opponent at the table: sigil, name, status, coins and their two cards. */
export function PlayerSeat({
  p,
  isTurn,
  waiting,
  isHost,
  targetable,
  onPick,
  index = 0,
  role,
  dimmed = false,
  known,
}: {
  p: PublicPlayer;
  isTurn: boolean;
  /** The game is waiting on this player to respond. */
  waiting: boolean;
  isHost: boolean;
  /** You are choosing a target and this player is a legal one. */
  targetable: boolean;
  onPick: () => void;
  /** Position around the table (0 = leftmost); used to curve the row of seats into an arc. */
  index?: number;
  /** What this player is doing in the pending action. */
  role?: SeatRole;
  /** Fade the seat back (e.g. not a legal target). */
  dimmed?: boolean;
  /** Cards of theirs you privately know (you handed them over), by card index. */
  known?: Map<number, Role>;
}) {
  const content = (
    <>
      {(isTurn || role) && (
        <div className="seat-markers">
          {isTurn && <span className="seat-marker turn-marker">Their turn</span>}
          {role && !(isTurn && role === "acting") && <span className={`seat-marker role-marker role-${role}`}>{SEAT_ROLE_LABEL[role]}</span>}
        </div>
      )}
      <div className="seat-plate">
        <SeatAvatar id={p.id} name={p.name} />
        <div className="seat-id">
          <strong className="seat-name" title={p.name}>
            {p.name}
          </strong>
          <div className="seat-badges">
            {p.isBot && <span className="badge bot">bot</span>}
            {isHost && <span className="badge">host</span>}
            {!p.alive && <span className="badge danger">exiled</span>}
            {p.poisoned && p.alive && <PoisonBadge />}
            {waiting && (
              <span className="seat-deciding" aria-label="deciding">
                <i />
                <i />
                <i />
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="seat-hand">
        <Coins n={p.coins} size="sm" />
        <div className="seat-cards">
          {p.cards.map((c, i) => {
            const k = !c.revealed && !c.role ? known?.get(i) : undefined;
            if (!k) return <PlayingCard key={i} role={c.role} size="sm" lost={c.revealed} />;
            return (
              <span key={i} className="known-card" title={`You know this card: ${ROLES[k].name}`}>
                <PlayingCard role={c.role} size="sm" />
                <span className="known-chip" aria-label={`You know this card: ${ROLES[k].name}`}>
                  <RoleAvatar role={k} size={22} />
                  <span className="known-text">you know</span>
                </span>
              </span>
            );
          })}
        </div>
      </div>
      {targetable && <span className="seat-target-cue">Choose</span>}
    </>
  );
  const cls = [
    "seat",
    isTurn && "turn",
    !p.alive && "out",
    targetable && "targetable",
    waiting && "waiting",
    role && `role-${role}`,
    dimmed && "dimmed",
    p.poisoned && p.alive && "is-poisoned",
  ]
    .filter(Boolean)
    .join(" ");
  const style = { "--i": index } as CSSProperties;
  if (targetable)
    return (
      <button type="button" className={cls} style={style} onClick={onPick} aria-label={`Target ${p.name}`}>
        {content}
      </button>
    );
  return (
    <div className={cls} style={style}>
      {content}
    </div>
  );
}

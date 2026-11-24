"use client";
import type { CSSProperties } from "react";
import { PlayingCard, RoleAvatar } from "@/components/cards";
import { Coins } from "@/components/Coins";
import { ALL_ROLES, ROLES } from "@/lib/roles";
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

/**
 * The characters a player has claimed, unchallenged, since their hand last changed: one small
 * medallion each, with a count when repeated. Claiming more characters than they hold face-down
 * cards means at least one of those claims was a lie, and the row says so.
 */
export function ClaimedRow({ p, size = 20 }: { p: PublicPlayer; size?: number }) {
  const roles = ALL_ROLES.filter((r) => (p.claimed?.[r] ?? 0) > 0);
  if (!roles.length || !p.alive) return null;
  const live = p.cards.filter((c) => !c.revealed).length;
  const over = roles.length > live;
  const list = roles.map((r) => `${ROLES[r].name}${p.claimed[r]! > 1 ? ` x${p.claimed[r]}` : ""}`).join(", ");
  const label = `Has claimed: ${list}${over ? `. That is more characters than ${live === 1 ? "the 1 card" : `the ${live} cards`} held` : ""}`;
  return (
    <span className={`claimed${over ? " is-over" : ""}`} role="img" aria-label={label} title={label}>
      {roles.map((r) => (
        <span key={r} className="claimed-one">
          <RoleAvatar role={r} size={size} />
          {p.claimed[r]! > 1 && <span className="claimed-count">x{p.claimed[r]}</span>}
        </span>
      ))}
      {over && (
        <span className="claimed-flag" aria-hidden="true">
          !
        </span>
      )}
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
      <ClaimedRow p={p} />
      <div className="seat-hand">
        <Coins n={p.coins} size="sm" />
        <div className="seat-cards">
          {p.cards.map((c, i) => (
            <PlayingCard key={i} role={c.role} size="sm" lost={c.revealed} />
          ))}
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

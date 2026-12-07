"use client";
import type { CSSProperties } from "react";
import { PlayingCard } from "@/components/cards";
import { Coins } from "@/components/Coins";
import type { Role } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { KnownCard, PoisonBadge } from "./variants/RivalCourt";
import { ClaimedRow } from "./variants/Bounty";
import { SealedPurse } from "./variants/SealMark";
import { HouseChip } from "./variants/Houses";
import { KnownMark } from "./variants/RoseThorn";
import { rosesAndThorns } from "@/lib/variants/roseThorn";

/** What a player is doing in the pending action, if anything. */
export type SeatRole = "acting" | "targeted" | "questioned" | "blocking" | "challenging" | "losing" | "winner";

/** Who is doing what right now, derived from the phase. Later entries win for the same player. */
export function seatRoles(view: GameView): Record<string, SeatRole> {
  const phase = view.phase;
  const out: Record<string, SeatRole> = {};
  if ("act" in phase) {
    out[phase.act.actorId] = "acting";
    if (phase.act.targetId) out[phase.act.targetId] = "targeted";
  }
  if ((phase.type === "showCard" || phase.type === "examine") && phase.act.targetId) out[phase.act.targetId] = "questioned";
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
  questioned: "Questioned",
  blocking: "Blocking",
  challenging: "Challenging",
  losing: "Losing a card",
  winner: "Victor",
};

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
  variant,
  shielded = false,
  known,
  examined,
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
  /** The game's variant (GameView.variant): Sealed / Costly Coups price the purse and show seals. */
  variant?: GameView["variant"];
  /** Rose & Thorn: you are choosing a target and this player is protected by sharing your house. */
  shielded?: boolean;
  /**
   * Face-down cards of theirs you privately know, by position. Yours alone. (The Rival Court: you
   * handed them over in a Masquerade; Rose & Thorn: you saw them by Questioning.)
   */
  known?: Map<number, Role>;
  /** Rose & Thorn: the position of the card a Confessor is looking at right now, if it is one of theirs. */
  examined?: number;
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
        {p.house ? (
          <span className="seat-avatar-wrap">
            <SeatAvatar id={p.id} name={p.name} />
            <HouseChip house={p.house} compact />
          </span>
        ) : (
          <SeatAvatar id={p.id} name={p.name} />
        )}
        <div className="seat-id">
          <strong className="seat-name" title={p.name}>
            {p.name}
          </strong>
          <div className="seat-badges">
            {p.isBot && <span className="badge bot">bot</span>}
            {isHost && <span className="badge">host</span>}
            {!p.alive && <span className="badge danger">{p.left ? "left" : "exiled"}</span>}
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
      <ClaimedRow p={p} />
      <div className="seat-hand">
        <SealedPurse p={p} variant={variant} size="sm" />
        <div className="seat-cards">
          {p.cards.map((c, i) => {
            const k = !c.revealed && !c.role ? known?.get(i) : undefined;
            const rt = rosesAndThorns({ variant });
            if (k && !rt) return <KnownCard key={i} role={k} />;
            if (!k && examined !== i) return <PlayingCard key={i} role={c.role} size="sm" lost={c.revealed} />;
            // Rose & Thorn: a card I have seen, or the one being looked at.
            return (
              <span key={i} className={`seat-card${k ? " is-known" : ""}${examined === i ? " is-examined" : ""}`}>
                <PlayingCard role={c.role} size="sm" lost={c.revealed} />
                {k && <KnownMark role={k} />}
              </span>
            );
          })}
        </div>
      </div>
      {targetable && <span className="seat-target-cue">Choose</span>}
      {shielded && <span className="seat-shield-cue">Same house</span>}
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
    shielded && "shielded",
    p.house && `house-${p.house}`,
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

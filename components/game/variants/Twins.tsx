"use client";
// Twins (lib/variants/twins.ts): the pieces of the game screens that only pair claims need. The
// shared screens (ActionPicker, Prompt, ReferenceChart, FlashReveal) show these only in games
// of that variant.
import type { CSSProperties } from "react";
import { RoleAvatar } from "@/components/cards";
import { Coin } from "@/components/Coins";
import { ACTIONS, ALL_ROLES, ROLES, type ActionType, type Role } from "@/lib/roles";
import { PAIR_ACTIONS, PAIR_POWERS, pairName } from "@/lib/variants/twins";
import type { PublicPlayer } from "@/lib/view";
import { roleStyle } from "../shared";

/** A character's avatar twice over, slightly fanned: the mark of a pair claim. */
export function PairMark({ role, size }: { role: Role; size: number }) {
  return (
    <span className="pair-mark" aria-hidden="true">
      <RoleAvatar role={role} size={size} />
      <RoleAvatar role={role} size={size} />
      <span className="pair-x2">x2</span>
    </span>
  );
}

/** One short line on what a pair action does, for its tile. */
export function pairEffect(a: ActionType): string {
  switch (a) {
    case "windfall":
      return "Take 5 coins";
    case "ambush":
      return "Kill · no block";
    case "plunder":
      return "Take up to 4";
    case "grandExchange":
      return "Draw 4 cards";
    default:
      return "";
  }
}

/**
 * The "claim a pair" row of the action picker: four compact tiles, offered only while the player
 * holds two face-down cards.
 */
export function PairActions({
  me,
  allowed,
  mustCoup,
  busy,
  choose,
}: {
  me: PublicPlayer;
  allowed: ActionType[];
  mustCoup: boolean;
  busy: boolean;
  choose: (a: ActionType) => void;
}) {
  const live = me.cards.filter((c) => !c.revealed);
  if (live.length < 2) return null;
  const heldTwice = (r: Role) => live.filter((c) => c.role === r).length >= 2;

  const tile = (a: ActionType) => {
    const info = ACTIONS[a];
    const role = info.claim!;
    const ok = allowed.includes(a);
    const reason = !ok ? (mustCoup ? "Must Coup" : `Need ${info.cost}`) : null;
    const holds = heldTwice(role);
    return (
      <button
        key={a}
        className={`btn action role pair${ok ? "" : " unavailable"}${holds ? " held" : ""}`}
        style={roleStyle(role)}
        disabled={busy || !ok}
        onClick={() => choose(a)}
        title={`${info.label}: claim ${pairName(role)}${holds ? " (you hold both)" : ""}`}
        aria-label={`${info.label} (claim ${pairName(role)}${holds ? ", in your hand" : ""})${reason ? `: ${reason}` : ""}`}
      >
        <span className="action-mark">
          <PairMark role={role} size={22} />
          {holds && <span className="held-pip" aria-hidden="true" />}
        </span>
        <span className="action-label">{info.label}</span>
        <span className={`action-sub${reason ? " reason" : ""}`}>{reason ?? pairEffect(a)}</span>
        {info.cost > 0 && (
          <span className="action-cost" title={`Costs ${info.cost} coins`}>
            <Coin size={11} />
            {info.cost}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      <div className="action-divider" aria-hidden="true">
        <span>claim a pair</span>
      </div>
      <div className="action-grid pair-grid">{PAIR_ACTIONS.map(tile)}</div>
    </>
  );
}

/** The reference chart's "Pairs" section: what two of each character allows. */
export function PairReference() {
  return (
    <>
      <h3 className="ref-group">Pairs</h3>
      <p className="ref-pairs-note">With two cards, claim two of one character. Show both to prove it.</p>
      <ul className="ref-pairs">
        {ALL_ROLES.map((role) => {
          const info = ROLES[role];
          const { name, text } = PAIR_POWERS[role]!;
          return (
            <li key={role} className="ref-pair" style={{ "--role": info.color, "--role-accent": info.accent } as CSSProperties}>
              <PairMark role={role} size={20} />
              <span className="ref-pair-text">
                <b>{name}</b> <span className="ref-pair-sub">{text}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

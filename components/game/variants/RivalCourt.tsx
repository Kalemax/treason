"use client";
// The Rival Court (variant "rival-court") on screen: card and action wording for the court in
// play, the poison badge, the cards you privately know, the swap note, and the two prompts of its
// own (the antidote at the start of a poisoned turn, and choosing the card to give in a Masquerade).
import type { ReactNode } from "react";
import { CardTextContext, PlayingCard, RoleAvatar, type CardRules } from "@/components/cards";
import type { Act } from "@/lib/engine";
import { ACTIONS, ROLES, type ActionType, type Role } from "@/lib/roles";
import { actionsInPlay, blockersOf, courtRoles, type RulesSubject } from "@/lib/rules";
import {
  ANTIDOTE_PRICE,
  COLLECT_BASE,
  COLLECT_MAX,
  collectAmount,
  isRivalCourt,
  RANSOM_PRICE,
  seatBlockers,
  WAYLAY_MAX,
  waylayAmount,
} from "@/lib/variants/rivalCourt";
import type { GameView, PublicPlayer } from "@/lib/view";
import { playerName, roleStyle, type Send } from "../shared";

// ---------------------------------------------------------------- wording

function lostOnTable(view: GameView): number {
  return view.players.reduce((n, p) => n + p.cards.filter((c) => c.revealed).length, 0);
}

/** The character actions on offer in this court, in seat order (both Masquerades for the Changeling). */
export function rivalCharacterActions(g: RulesSubject): ActionType[] {
  return actionsInPlay(g).filter((a) => ACTIONS[a].claim);
}

/** One short line on what an action does in this court, for the action picker. */
export function rivalActionShort(a: ActionType, view?: GameView): string {
  switch (a) {
    case "income":
      return "Take 1 coin";
    case "foreignAid":
      return "Take 2 · blockable";
    case "coup":
      return view && blockersOf(view, "coup").length ? "Target loses a card" : "Unstoppable kill";
    case "tax":
      return "Take 3 coins";
    case "assassinate":
      return "Target loses a card";
    case "steal":
      return "Take 2 from a player";
    case "exchange":
      return "Swap with the Court";
    case "collect":
      return view ? `Take ${collectAmount(lostOnTable(view))} coins` : `Take ${COLLECT_BASE}, +1 per lost card`;
    case "poison":
      return `Pay ${ANTIDOTE_PRICE} or lose a card`;
    case "waylay":
      return "Take half their coins";
    case "masquerade":
      return "Trade a card with a player";
    case "masqueradeCourt":
      return "Trade a card with the Court";
  }
  return "";
}

/** A fuller line for the reference chart. */
const ACTION_EFFECT: Partial<Record<ActionType, string>> = {
  income: "Take 1 coin",
  foreignAid: "Take 2 coins",
  coup: "Target loses an influence",
  tax: "Take 3 coins",
  assassinate: "Target loses an influence",
  steal: "Take 2 coins from a player",
  exchange: "Swap cards with the deck",
  collect: `Take ${COLLECT_BASE} coins, +1 per lost card on the table (max ${COLLECT_MAX})`,
  poison: `At their next turn the target pays ${ANTIDOTE_PRICE} or loses an influence`,
  waylay: `Take half a player's coins, rounded up (max ${WAYLAY_MAX})`,
  masquerade: "Give a player one of your cards, take one of theirs at random",
  masqueradeCourt: "Give the Court one of your cards, take one from it at random",
};

/** How a blocked action is named after "Blocks". */
const BLOCK_NOUN: Partial<Record<ActionType, string>> = {
  foreignAid: "Foreign Aid",
  assassinate: "assassination",
  poison: "poison",
  steal: "stealing",
  waylay: "waylaying",
};

const inPlay = (a: ActionType, court: Role[]) => !ACTIONS[a].claim || court.includes(ACTIONS[a].claim!);

/** What `role` blocks in this court, in words ("Foreign Aid", "assassination and poison", ...). */
function blocksText(role: Role, court: Role[]): string | undefined {
  const nouns = (Object.keys(BLOCK_NOUN) as ActionType[])
    .filter((a) => inPlay(a, court) && seatBlockers(a, court).includes(role))
    .map((a) => BLOCK_NOUN[a]!);
  return nouns.length ? nouns.join(" and ") : undefined;
}

/** Who can stop `action` in this court, by name ("Corsair, Changeling"). */
function blockedByText(action: ActionType, court: Role[]): string | undefined {
  const roles = seatBlockers(action, court);
  if (!roles.length) return undefined;
  if (action === "coup") return `${ROLES[roles[0]].name}'s Ransom (${RANSOM_PRICE} coins)`;
  return roles.map((r) => ROLES[r].name).join(", ");
}

/** A card's rules in this court: its blocks name only what is in play. */
function cardRules(role: Role, court: Role[]): CardRules {
  const blocks = blocksText(role, court);
  return { action: ROLES[role].action, block: blocks ? `Blocks ${blocks}.` : undefined };
}

/** Words the cards for the court in play. Does nothing outside The Rival Court. */
export function RivalCardText({ view, children }: { view: RulesSubject; children: ReactNode }) {
  if (!isRivalCourt(view)) return <>{children}</>;
  const court = courtRoles(view);
  return <CardTextContext.Provider value={(r) => cardRules(r, court)}>{children}</CardTextContext.Provider>;
}

// ---------------------------------------------------------------- the reference chart

/** One reference row (the shape ReferenceChart renders). */
export interface RivalEntry {
  role?: Role;
  badge?: string;
  action: string;
  cost?: string;
  effect?: string;
  blocks?: string;
  blockedBy?: string;
}

export function rivalGeneralEntries(court: Role[]): RivalEntry[] {
  return [
    { badge: "+1", action: "Income", effect: ACTION_EFFECT.income },
    { badge: "+2", action: "Foreign Aid", effect: ACTION_EFFECT.foreignAid, blockedBy: blockedByText("foreignAid", court) },
    { badge: "7", action: "Coup", cost: "Pay 7", effect: ACTION_EFFECT.coup, blockedBy: blockedByText("coup", court) },
  ];
}

/** One row per character in play, in seat order. */
export function rivalCharacterEntries(court: Role[]): RivalEntry[] {
  return court.map((role) => {
    const blocks = blocksText(role, court);
    const a = (Object.keys(ACTIONS) as ActionType[]).find((x) => ACTIONS[x].claim === role && !ACTIONS[x].pair);
    if (role === "changeling")
      return { role, action: "Masquerade", effect: "Give a player, or the Court, one of your cards; take one of theirs at random", blocks };
    if (a) {
      const cost = ACTIONS[a].cost;
      return { role, action: ACTIONS[a].label, cost: cost ? `Pay ${cost}` : undefined, effect: ACTION_EFFECT[a], blocks, blockedBy: blockedByText(a, court) };
    }
    if (role === "castellan") return { role, action: "Ransom", cost: `Pay ${RANSOM_PRICE}`, effect: "Turn away a Coup aimed at you", blocks };
    return { role, action: "No action", blocks };
  });
}

/** The seat rule, said once for the whole court. */
export function RivalSeatsNote() {
  return (
    <p className="ref-house ref-seats">
      Five characters in play, one per seat. Blocks go by seat: the <b>Coin</b> blocks Foreign Aid, the <b>Shield</b> blocks killing,
      the <b>Hand</b> and the <b>Whisper</b> block theft.
    </p>
  );
}

// ---------------------------------------------------------------- prompts

/** What a rival action would do, phrased to follow the claimed character's name. */
export function rivalActPhrase(act: Act, who: (id?: string | null) => ReactNode): ReactNode {
  switch (act.type) {
    case "collect":
      return <>to collect {COLLECT_BASE} coins, +1 per lost card on the table</>;
    case "poison":
      return <>to poison {who(act.targetId)}</>;
    case "waylay":
      return <>to waylay {who(act.targetId)} for half their coins</>;
    case "masquerade":
      return <>to trade a card with {who(act.targetId)}</>;
    case "masqueradeCourt":
      return <>to trade a card with the Court</>;
  }
  return null;
}

/** The stakes line when a rival action (or a ransomable Coup) is aimed at you. */
export function rivalStakes(act: Act, me: PublicPlayer | null): string | null {
  if (!me || act.targetId !== me.id) return null;
  const purse = me.coins;
  switch (act.type) {
    case "waylay": {
      const n = waylayAmount(purse);
      return `Let it through and you lose ${n} coin${n === 1 ? "" : "s"}.`;
    }
    case "poison":
      return `Let it through and at your next turn you pay ${ANTIDOTE_PRICE} or lose a card.`;
    case "masquerade":
      return "Let it through and one of your cards is swapped for one of theirs.";
    case "coup":
      return `Take the Coup and lose a card, or claim Castellan and pay ${RANSOM_PRICE} coins to turn it away.`;
  }
  return null;
}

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

/** A face-down card of someone else's that you privately know: a medallion of it pinned to the back. */
export function KnownCard({ role }: { role: Role }) {
  return (
    <span className="known-card" title={`You know this card: ${ROLES[role].name}`}>
      <PlayingCard role={null} size="sm" />
      <span className="known-chip" aria-label={`You know this card: ${ROLES[role].name}`}>
        <RoleAvatar role={role} size={22} />
        <span className="known-text">you know</span>
      </span>
    </span>
  );
}

/** Cards you privately know, by player and card index. */
export function knownCards(view: GameView): Map<string, Map<number, Role>> {
  const known = new Map<string, Map<number, Role>>();
  for (const k of view.you?.known ?? []) {
    if (!known.has(k.playerId)) known.set(k.playerId, new Map());
    known.get(k.playerId)!.set(k.cardIndex, k.role);
  }
  return known;
}

/** Your latest Masquerade, shown for a little while after it happens. */
export function SwapNote({ view }: { view: GameView }) {
  const swap = view.you?.swap;
  const lastLog = view.log.at(-1)?.id ?? 0;
  if (!swap || lastLog - swap.id > 6 || view.phase.type === "ended") return null;
  return (
    <p className="swap-note" aria-live="polite">
      <RoleAvatar role={swap.gave} size={22} />
      <span>
        You gave {ROLES[swap.gave].name} to {swap.withId ? playerName(view, swap.withId) : "the Court"} and got {ROLES[swap.got].name}
      </span>
      <RoleAvatar role={swap.got} size={22} />
    </p>
  );
}

function Dots() {
  return (
    <span className="dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

function PointDown() {
  return (
    <svg viewBox="0 0 16 16" className="nudge-down" aria-hidden="true">
      <path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The Rival Court's own phases: the antidote, and choosing the card to give in a Masquerade. */
export function RivalPhasePrompt({ view, me, send, busy }: { view: GameView; me: PublicPlayer | null; send: Send; busy: boolean }) {
  const phase = view.phase;
  const name = (id?: string | null) => playerName(view, id);
  const who = (id?: string | null, cap = false): ReactNode =>
    id && id === view.youId ? <span className="is-you">{cap ? "You" : "you"}</span> : <span className="pname">{name(id)}</span>;

  if (phase.type === "antidote") {
    const mine = me?.id === phase.playerId;
    return (
      <div key="antidote" className={`prompt prompt-antidote${mine ? " is-me" : ""}`} style={roleStyle("poisoner")}>
        <span className="antidote-mark" aria-hidden="true">
          <RoleAvatar role="poisoner" size={48} />
        </span>
        <p className="prompt-eyebrow">Poisoned</p>
        {mine ? (
          <>
            <h3 className="prompt-title">The poison takes hold</h3>
            <p className="claim-stakes">Before your turn: pay {ANTIDOTE_PRICE} coins for the antidote, or lose a card.</p>
            <div className="respond-row">
              <button className="btn primary respond-btn" disabled={busy} onClick={() => send({ type: "antidote", pay: true })}>
                Pay {ANTIDOTE_PRICE} for the antidote
              </button>
              <button className="btn danger respond-btn" disabled={busy} onClick={() => send({ type: "antidote", pay: false })}>
                Lose a card
              </button>
            </div>
          </>
        ) : (
          <>
            <h3 className="prompt-title">{name(phase.playerId)} is poisoned</h3>
            <p className="wait-line">
              Paying {ANTIDOTE_PRICE} for the antidote or losing a card <Dots />
            </p>
          </>
        )}
      </div>
    );
  }

  if (phase.type === "masquerade") {
    const mine = me?.id === phase.act.actorId;
    const withCourt = phase.act.type === "masqueradeCourt";
    return (
      <div key="masquerade" className={`prompt prompt-masquerade${mine ? " is-me" : ""}`} style={roleStyle("changeling")}>
        <p className="prompt-eyebrow">Masquerade</p>
        {mine ? (
          <>
            <h3 className="prompt-title">Give {withCourt ? "the Court" : name(phase.act.targetId)} one of your cards</h3>
            <p className="claim-stakes">
              {withCourt
                ? "It is shuffled into the Court, and you draw one from the Court at random."
                : "You take one of theirs at random, and you will know which card they now hold."}
            </p>
            <p className="pick-below">
              <PointDown />
              <span>Choose the card to give</span>
              <PointDown />
            </p>
          </>
        ) : (
          <>
            <div className="shuffle" aria-hidden="true">
              <PlayingCard role={null} size="sm" />
              <span className="shuffle-mid">
                <RoleAvatar role="changeling" size={44} />
              </span>
              <PlayingCard role={null} size="sm" />
            </div>
            <p className="wait-line">
              {who(phase.act.actorId, true)} {phase.act.actorId === view.youId ? "are" : "is"} choosing a card to trade with{" "}
              {withCourt ? "the Court" : who(phase.act.targetId)} <Dots />
            </p>
          </>
        )}
      </div>
    );
  }
  return null;
}

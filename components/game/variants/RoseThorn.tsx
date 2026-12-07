"use client";
// Rose & Thorn ("rose-thorn" and "rose-thorn-confessor"): the screens' pieces for the houses, the
// Alms box, the Pilfer's inverted claim, and the Confessor's Consult, Question and (reworked)
// Denounce. The shared screens (ActionPicker, Prompt, Table, PlayerSeat) call into this file only
// in games of these variants.
import type { ReactNode } from "react";
import { PlayingCard, RoleAvatar } from "@/components/cards";
import { Coin } from "@/components/Coins";
import type { Act } from "@/lib/engine";
import { ACTIONS, ROLES, type ActionType, type Role } from "@/lib/roles";
import { courtRoles } from "@/lib/rules";
import { HOUSES, confessorReworked, isHostile, otherHouse } from "@/lib/variants/roseThorn";
import type { GameView, PublicPhase, PublicPlayer } from "@/lib/view";
import { playerName, roleStyle, type Send } from "../shared";
import { HouseGlyph } from "./Houses";

type Who = (id?: string | null, cap?: boolean) => ReactNode;

/** Three gently pulsing dots (as in Prompt). */
function Dots() {
  return (
    <span className="dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/** A small arrow pointing down at your hand (as in Prompt). */
function PointDown() {
  return (
    <svg viewBox="0 0 16 16" className="nudge-down" aria-hidden="true">
      <path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ---------------------------------------------------------------- the action picker

/** One short line on what a Rose & Thorn action does (null for the base actions). */
export function roseActionEffect(a: ActionType, view: GameView, me: PublicPlayer): string | null {
  switch (a) {
    case "defect":
      return me.house ? `Join the ${HOUSES[otherHouse(me.house)].name}` : "Change house";
    case "sway":
      return "Turn a player";
    case "pilfer":
      return `Take ${view.alms ?? 0} coin${view.alms === 1 ? "" : "s"}`;
    case "consult":
      return "Draw 1, return 1";
    case "question":
      return confessorReworked(view) ? "See a card · +1" : "See a card";
    case "denounce":
      return "Name their card";
  }
  return null;
}

/** Icons for the house actions (which need no character). */
export function HouseActionIcon({ action }: { action: ActionType }) {
  switch (action) {
    case "defect":
      // Rose above, Thorn below, an arrow turning from one to the other.
      return (
        <svg viewBox="0 0 32 32" className="gen-icon" aria-hidden="true">
          <g transform="translate(1 1) scale(0.55)">
            <HouseGlyph house="rose" size={24} />
          </g>
          <g transform="translate(17.5 17.5) scale(0.55)">
            <HouseGlyph house="thorn" size={24} />
          </g>
          <path d="M18 6.5c4.5 0 7.5 2.6 7.5 7.5" fill="none" stroke="var(--gold-2)" strokeWidth="1.8" strokeLinecap="round" />
          <path d="m23 12 2.5 2.6L28 12" fill="none" stroke="var(--gold-2)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 25.5c-4.5 0-7.5-2.6-7.5-7.5" fill="none" stroke="var(--gold-2)" strokeWidth="1.8" strokeLinecap="round" />
          <path d="m9 20-2.5-2.6L4 20" fill="none" stroke="var(--gold-2)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "sway":
      // A coin laid down to turn someone over to the other house.
      return (
        <svg viewBox="0 0 32 32" className="gen-icon" aria-hidden="true">
          <circle cx="11" cy="20" r="7" fill="var(--gold)" stroke="var(--gold-3)" strokeWidth="1.4" />
          <circle cx="11" cy="20" r="4.4" fill="none" stroke="var(--gold-3)" strokeWidth="1" opacity="0.8" />
          <g transform="translate(15 2) scale(0.62)">
            <HouseGlyph house="thorn" size={24} />
          </g>
          <path d="M17 22.5c4 0 7.5-2 8.5-6" fill="none" stroke="var(--gold-2)" strokeWidth="1.8" strokeLinecap="round" />
          <path d="m22.8 17.6 2.8-1.4 1.2 2.9" fill="none" stroke="var(--gold-2)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "pilfer":
      // A hand-sized coffer, lid open, coins inside.
      return (
        <svg viewBox="0 0 32 32" className="gen-icon" aria-hidden="true">
          <path d="M4 14h24v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#6b3e1c" stroke="#2a1608" strokeWidth="1.3" />
          <path d="M4 14 8 6h16l4 8" fill="#8a5428" stroke="#2a1608" strokeWidth="1.3" strokeLinejoin="round" opacity="0.6" />
          <ellipse cx="12" cy="13.5" rx="4.2" ry="1.7" fill="var(--gold)" stroke="var(--gold-3)" strokeWidth="0.9" />
          <ellipse cx="19.5" cy="12.4" rx="4.2" ry="1.7" fill="var(--gold-2)" stroke="var(--gold-3)" strokeWidth="0.9" />
          <rect x="13.5" y="17" width="5" height="4.5" rx="1" fill="var(--gold)" stroke="var(--gold-3)" strokeWidth="0.8" />
        </svg>
      );
  }
  return null;
}

/** The divider and tiles of the house actions, between the general and the character actions. */
export function HouseActionTiles({ tiles }: { tiles: ReactNode }) {
  return (
    <>
      <div className="action-divider" aria-hidden="true">
        <span>the houses</span>
      </div>
      <div className="action-grid general-grid house-grid">{tiles}</div>
    </>
  );
}

/** Choosing a target: say that your own house is shielded (when it is). */
export function ProtectedHint({ view, me, targeting }: { view: GameView; me: PublicPlayer; targeting: ActionType }) {
  if (!me.house || !isHostile(targeting)) return null;
  const legal = view.you?.targets?.[targeting] ?? [];
  const shielded = view.players.filter((p) => p.alive && p.id !== me.id && !legal.includes(p.id)).length;
  if (!shielded) return null;
  return (
    <p className="target-protected">
      <HouseGlyph house={me.house} size={13} /> Your own house is protected
    </p>
  );
}

/** An open eye: a card you have seen. */
export function EyeGlyph({ className = "eye-glyph" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 14" className={className} aria-hidden="true">
      <path
        d="M1 7c2.4-3.8 5.4-5.6 9-5.6S16.6 3.2 19 7c-2.4 3.8-5.4 5.6-9 5.6S3.4 10.8 1 7z"
        fill="currentColor"
        fillOpacity=".25"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="7" r="2.6" fill="currentColor" />
    </svg>
  );
}

/**
 * Denounce, last step: the target is chosen, now name the character. If I have seen one of their
 * cards it is shown here, since that is the one name that cannot miss.
 */
export function NamePicker({
  view,
  targetId,
  send,
  busy,
  back,
  cancel,
}: {
  view: GameView;
  targetId: string;
  send: Send;
  busy: boolean;
  back: () => void;
  cancel: () => void;
}) {
  const name = playerName(view, targetId);
  const seen = (view.you?.known ?? []).filter((k) => k.playerId === targetId).map((k) => k.role);
  const cost = ACTIONS.denounce.cost;
  return (
    <div key="naming" className="prompt prompt-naming" style={roleStyle("confessor")}>
      <p className="prompt-eyebrow">Denounce · pay {cost}</p>
      <h3 className="prompt-title">
        Denounce <span className="pname">{name}</span> as a...
      </h3>
      {seen.length > 0 && (
        <p className="naming-known">
          <EyeGlyph />
          You saw:{" "}
          {seen.map((r, i) => (
            <strong key={i} style={roleStyle(r)}>
              {i > 0 ? " and " : ""}
              {ROLES[r].name}
            </strong>
          ))}
        </p>
      )}
      <div className="naming-grid">
        {courtRoles(view).map((r) => (
          <button
            key={r}
            className={`btn role naming-btn${seen.includes(r) ? " is-seen" : ""}`}
            style={roleStyle(r)}
            disabled={busy}
            onClick={() => send({ type: "action", action: "denounce", targetId, role: r })}
            aria-label={`Denounce ${name} as a ${ROLES[r].name}${seen.includes(r) ? " (you saw it)" : ""}`}
          >
            <RoleAvatar role={r} size={40} />
            <span className="naming-label">{ROLES[r].name}</span>
            {seen.includes(r) && (
              <span className="naming-seen" aria-hidden="true">
                <EyeGlyph />
              </span>
            )}
          </button>
        ))}
      </div>
      <p className="naming-rule">If they hold it, they lose it. If not, your {cost} coins are lost and everyone learns they hold none.</p>
      <div className="naming-actions">
        <button className="btn ghost" onClick={back}>
          Other target
        </button>
        <button className="btn ghost" onClick={cancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- claims

/** What a Rose & Thorn action would do, phrased to follow the claim (null for the base actions). */
export function roseActPhrase(act: Act, view: GameView, who: Who): ReactNode | null {
  switch (act.type) {
    case "consult":
      return <>to consult the Court: draw 1, return 1</>;
    case "question":
      return confessorReworked(view) ? (
        <>to look at a random card of {who(act.targetId)}&apos;s and take 1 coin</>
      ) : (
        <>to question {who(act.targetId)}: one card must be shown</>
      );
    case "denounce":
      return (
        <>
          to denounce {who(act.targetId)} as a{" "}
          {act.role && (
            <strong className="named-role" style={roleStyle(act.role)}>
              {ROLES[act.role].name}
            </strong>
          )}
        </>
      );
    case "pilfer":
      return (
        <>
          to take the {view.alms ?? 0} coin{view.alms === 1 ? "" : "s"} in the Alms box
        </>
      );
    case "defect":
      return <>to change house</>;
    case "sway":
      return <>to turn {who(act.targetId)}</>;
  }
  return null;
}

/** What letting a Rose & Thorn action through costs you, when you are its target. */
export function roseStakes(view: GameView, me: PublicPlayer | null, act: Act): string | null {
  if (!act.targetId || act.targetId !== view.youId) return null;
  const actor = playerName(view, act.actorId);
  if (act.type === "question")
    return confessorReworked(view)
      ? `Let it through and ${actor} sees one of your cards, drawn at random, and takes 1 coin.`
      : `Let it through and you show ${actor} one of your cards.`;
  if (act.type === "denounce" && act.role) {
    const named = ROLES[act.role].name;
    const held = me?.cards.filter((c) => !c.revealed && c.role === act.role).length ?? 0;
    return held
      ? `Let it through and you lose your ${named}. Lose a challenge of it and you lose a card as well.`
      : `You hold no ${named}: let it through and their ${ACTIONS.denounce.cost} coins are lost, and the table learns it.`;
  }
  return null;
}

/** "I hold no Magnate": the character, struck through (the Pilfer's claim). */
export function DeniedMedal({ role }: { role: Role }) {
  return (
    <span className="claim-medal denied" title={`Claims no ${ROLES[role].name}`}>
      <RoleAvatar role={role} size={62} />
      <svg viewBox="0 0 40 40" className="denied-slash" aria-hidden="true">
        <circle cx="20" cy="20" r="17" fill="none" stroke="var(--danger)" strokeWidth="3.4" />
        <path d="M8 32 32 8" stroke="var(--danger)" strokeWidth="3.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/**
 * A Pilfer was called and the actor does hold the Magnate they denied (an honest one is settled at
 * once, so this screen only ever shows a liar choosing which card to give up).
 */
export function DenialChallenge({ view, me, phase, who }: { view: GameView; me: PublicPlayer | null; phase: Extract<PublicPhase, { type: "challengeDefense" }>; who: Who }) {
  const meDefending = me?.id === phase.defenderId;
  const role = ROLES[phase.claimedRole];
  return (
    <div key="challenge-denial" className={`prompt prompt-challenge${meDefending ? " is-me" : ""}`} style={roleStyle(phase.claimedRole)}>
      <p className="challenge-banner">Challenge!</p>
      <p className="challenge-line">
        {who(phase.challengerId, true)} {phase.challengerId === view.youId ? "doubt" : "doubts"}{" "}
        {meDefending ? <span className="is-you">your</span> : <>{who(phase.defenderId)}&apos;s</>} claim of no
      </p>
      <p className="challenge-role">
        <RoleAvatar role={phase.claimedRole} size={40} />
        {role.name}
      </p>
      {meDefending ? (
        <p className="pick-below">
          <PointDown />
          <span>
            You hold a <strong>{role.name}</strong>. Choose a card to lose.
          </span>
          <PointDown />
        </p>
      ) : (
        <p className="wait-line">
          {who(phase.defenderId, true)} held a {role.name} and is choosing a card to lose <Dots />
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- the Confessor

/** Someone else is consulting the Court. */
export function ConsultWait({ view, actorId }: { view: GameView; actorId: string }) {
  return (
    <div key="exchange-other" className="prompt prompt-wait prompt-exchange-other" style={roleStyle("confessor")}>
      <p className="prompt-eyebrow">Consult</p>
      <div className="shuffle" aria-hidden="true">
        <PlayingCard role={null} size="sm" />
        <span className="shuffle-mid">
          <RoleAvatar role="confessor" size={44} />
        </span>
        <PlayingCard role={null} size="sm" />
      </div>
      <p className="wait-line">
        {playerName(view, actorId)} is consulting the Court <Dots />
      </p>
    </div>
  );
}

/** Questioned (rose-thorn): the target chooses which card to show. */
export function ShowCardPrompt({ view, me, phase, who }: { view: GameView; me: PublicPlayer | null; phase: Extract<PublicPhase, { type: "showCard" }>; who: Who }) {
  const asker = phase.act.actorId;
  const mineToShow = me?.id === phase.act.targetId;
  return (
    <div key="show" className={`prompt prompt-question${mineToShow ? " is-me" : ""}`} style={roleStyle("confessor")}>
      <p className="prompt-eyebrow">Questioned</p>
      <div className="question-head">
        <RoleAvatar role="confessor" size={44} />
        <h3 className="prompt-title">
          {mineToShow ? (
            <>Show {who(asker)} one card</>
          ) : (
            <>
              {who(phase.act.targetId, true)} must show {who(asker)} a card
            </>
          )}
        </h3>
      </div>
      {mineToShow ? (
        <p className="pick-below">
          <PointDown />
          <span>Only {playerName(view, asker)} will see it. They may make you swap it.</span>
          <PointDown />
        </p>
      ) : (
        <p className="wait-line">
          Choosing which card to show <Dots />
        </p>
      )}
    </div>
  );
}

/** The questioning player sees the card and decides; everyone else waits. */
export function ExaminePrompt({
  view,
  me,
  phase,
  send,
  busy,
}: {
  view: GameView;
  me: PublicPlayer | null;
  phase: Extract<PublicPhase, { type: "examine" }>;
  send: Send;
  busy: boolean;
}) {
  const name = (id?: string | null) => playerName(view, id);
  const reworked = confessorReworked(view);
  const asker = phase.act.actorId;
  const target = phase.act.targetId;
  const iAsk = me?.id === asker;
  const mineSeen = me?.id === target;
  const myCard = mineSeen && me ? me.cards[phase.cardIndex]?.role : null;
  const subject = view.players.find((p) => p.id === target);
  const live = subject ? subject.cards.filter((c) => !c.revealed).length : 2;
  const place = live <= 1 ? "last card" : phase.cardIndex === 0 ? "left card" : "right card";
  if (iAsk && phase.role)
    return (
      <div key="examine-me" className="prompt prompt-examine" style={roleStyle("confessor")}>
        <p className="prompt-eyebrow">Your eyes only</p>
        <div className="examine-body">
          <div className="examine-card">
            <PlayingCard role={phase.role} size="md" />
          </div>
          <div className="examine-text">
            <p className="claim-who">
              <strong className="pname">{name(target)}</strong>
              {reworked ? <>&apos;s {place} is</> : " shows you"}
            </p>
            <p className="claim-role">{ROLES[phase.role].name}</p>
            <p className="claim-rest">
              {reworked
                ? "Only you see it. Leave it and remember it, or send it back to the Court and have them draw blind."
                : "No one else sees it. Leave it with them, or send it back to the Court and have them draw blind."}
            </p>
            {reworked && (
              <p className="examine-pay">
                <Coin size={13} /> +1 coin either way
              </p>
            )}
          </div>
        </div>
        <div className="respond-row">
          <button className="btn respond-btn allow" disabled={busy} onClick={() => send({ type: "examine", swap: false })}>
            Leave it
          </button>
          <button className="btn danger respond-btn swap" disabled={busy} onClick={() => send({ type: "examine", swap: true })}>
            <svg viewBox="0 0 20 20" className="btn-glyph" aria-hidden="true">
              <path d="M4 7h10l-3-3M16 13H6l3 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Make them swap
          </button>
        </div>
      </div>
    );
  return (
    <div key="examine-other" className="prompt prompt-wait prompt-examine-other" style={roleStyle("confessor")}>
      <p className="prompt-eyebrow">{mineSeen ? "Questioned" : "Question"}</p>
      <div className="shuffle" aria-hidden="true">
        <span className="shuffle-mid">
          <RoleAvatar role="confessor" size={44} />
        </span>
        <PlayingCard role={myCard ?? null} size="sm" />
      </div>
      <p className="wait-line">
        {mineSeen ? (
          <>
            {name(asker)} is looking at your {myCard ? ROLES[myCard].name : "card"}
          </>
        ) : reworked ? (
          <>
            {name(asker)} is looking at {name(target)}&apos;s {place}
          </>
        ) : (
          <>
            {name(asker)} is examining {name(target)}&apos;s card
          </>
        )}{" "}
        <Dots />
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- the table

/** The felt's note when everyone left is in one house. */
export function FreeForAllNote({ view }: { view: GameView }) {
  return (
    <p className="ffa-note" title="Everyone left is in one house, so no one is protected by it">
      <HouseGlyph house={view.players.find((p) => p.alive && p.house)?.house ?? "rose"} size={13} />
      Free-for-all: one house, no protection
    </p>
  );
}

/** What I have privately seen of each opponent's hand (reworked Confessor). */
export function knownByPlayer(view: GameView): Record<string, Record<number, Role>> {
  const known: Record<string, Record<number, Role>> = {};
  for (const k of view.you?.known ?? []) (known[k.playerId] ??= {})[k.cardIndex] = k.role;
  return known;
}

/** A face-down card of a rival's that I have seen: its character, and an eye. */
export function KnownMark({ role }: { role: Role }) {
  return (
    <span className="known-mark" title={`You know this card: ${ROLES[role].name}`} aria-label={`You know this card: ${ROLES[role].name}`}>
      <RoleAvatar role={role} size={22} />
      <EyeGlyph className="known-eye" />
    </span>
  );
}

// ---------------------------------------------------------------- the reference chart

/** A row of the reference chart (the shape ReferenceChart's rows take). */
interface RefEntry {
  role?: Role;
  badge?: string;
  icon?: ReactNode;
  action: string;
  cost?: string;
  effect?: string;
  blocks?: string;
  blockedBy?: string;
}

export const ROSE_HOUSE_ENTRIES: RefEntry[] = [
  { icon: <HouseGlyph house="rose" size={22} />, action: "Defect", cost: "Pay 1 to Alms", effect: "Change your own house" },
  { icon: <HouseGlyph house="thorn" size={22} />, action: "Sway", cost: "Pay 2 to Alms", effect: "Change any other player's house" },
  { badge: "Alms", action: "Pilfer", effect: "Take the Alms box. Claims you hold no Magnate: can be challenged" },
];

/** The characters as Rose & Thorn plays them: the Confessor in the Envoy's place. */
export function roseCharacterEntries(view: { variant?: string }): RefEntry[] {
  const confessor: RefEntry[] = confessorReworked(view)
    ? [
        {
          role: "confessor",
          action: "Question",
          effect: "See one of a player's cards, drawn at random; leave it, or make them swap it. Then take 1 coin",
          blocks: "stealing",
        },
        {
          role: "confessor",
          action: "Denounce",
          cost: `Pay ${ACTIONS.denounce.cost}`,
          effect: "Name a character. If the target holds it, they lose it. If not, the coins are lost and everyone learns they hold none",
        },
        { role: "confessor", action: "Consult", effect: "Draw 1 from the Court, return 1" },
      ]
    : [
        { role: "confessor", action: "Consult", effect: "Draw 1 from the Court, return 1", blocks: "stealing" },
        { role: "confessor", action: "Question", effect: "See one card of a player; leave it, or make them swap it" },
      ];
  return [
    { role: "magnate", action: "Tax", effect: "Take 3 coins", blocks: "Foreign Aid" },
    { role: "shade", action: "Assassinate", cost: "Pay 3", effect: "Target loses an influence", blockedBy: "Warden" },
    { role: "corsair", action: "Steal", effect: "Take 2 coins from a player", blocks: "stealing", blockedBy: "Corsair, Confessor" },
    ...confessor,
    { role: "warden", action: "No action", blocks: "assassination" },
  ];
}

/** The house rule in one line, above the house actions. */
export function HousesRule({ view }: { view: { variant?: string } }) {
  return (
    <p className="ref-houses-rule">
      <HouseGlyph house="rose" size={14} /> <HouseGlyph house="thorn" size={14} /> Coup, Assassinate, Steal, Question
      {confessorReworked(view) ? ", Denounce" : ""} and blocking Foreign Aid may only be aimed at the other house, unless everyone
      left is in one house.
    </p>
  );
}

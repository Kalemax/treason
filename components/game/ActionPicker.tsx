"use client";
import { RoleAvatar } from "@/components/cards";
import { Coin } from "@/components/Coins";
import { ACTIONS, ALL_ROLES, HOUSES, MUST_COUP_AT, ROLES, otherHouse, type ActionType } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { HouseGlyph } from "./Houses";
import { playerName, roleStyle, type Send } from "./shared";

const GENERAL_ACTIONS: ActionType[] = ["income", "foreignAid", "coup"];
const HOUSE_ACTIONS: ActionType[] = ["defect", "sway", "pilfer"];
const CHARACTER_ACTIONS: ActionType[] = ["tax", "assassinate", "steal", "question", "denounce", "consult"];

/** One short line on what the action does. The cost, if any, is shown separately. */
function actionEffect(a: ActionType, view: GameView, me: PublicPlayer): string {
  switch (a) {
    case "income":
      return "Take 1 coin";
    case "foreignAid":
      return "Take 2 · blockable";
    case "coup":
      return "Unstoppable kill";
    case "defect":
      return me.house ? `Join the ${HOUSES[otherHouse(me.house)].name}` : "Change house";
    case "sway":
      return "Turn a player";
    case "pilfer":
      return `Take ${view.alms} coin${view.alms === 1 ? "" : "s"}`;
    case "tax":
      return "Take 3 coins";
    case "assassinate":
      return "Target loses a card";
    case "steal":
      return "Take 2 from a player";
    case "consult":
      return "Draw 1, return 1";
    case "question":
      return "See a card · +1";
    case "denounce":
      return "Name their card";
  }
}

/**
 * Denounce, last step: the target is chosen, now name the character. If I have seen one of their
 * cards it is shown here, since that is the one name that cannot miss.
 */
function NamePicker({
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
          You saw: {seen.map((r, i) => (
            <strong key={i} style={roleStyle(r)}>
              {i > 0 ? " and " : ""}
              {ROLES[r].name}
            </strong>
          ))}
        </p>
      )}
      <div className="naming-grid">
        {ALL_ROLES.map((r) => (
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
      <p className="naming-rule">
        If they hold it, they lose it. If not, your {cost} coins are lost and everyone learns they hold none.
      </p>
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

/** An open eye: a card you have seen. */
export function EyeGlyph({ className = "eye-glyph" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 14" className={className} aria-hidden="true">
      <path d="M1 7c2.4-3.8 5.4-5.6 9-5.6S16.6 3.2 19 7c-2.4 3.8-5.4 5.6-9 5.6S3.4 10.8 1 7z" fill="currentColor" fillOpacity=".25" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="10" cy="7" r="2.6" fill="currentColor" />
    </svg>
  );
}

/** Simple inline icons for the actions that need no character. */
export function GeneralIcon({ action }: { action: ActionType }) {
  switch (action) {
    case "income":
      return (
        <svg viewBox="0 0 32 32" className="gen-icon" aria-hidden="true">
          <circle cx="16" cy="16" r="11" fill="var(--gold)" stroke="var(--gold-3)" strokeWidth="1.6" />
          <circle cx="16" cy="16" r="7.5" fill="none" stroke="var(--gold-3)" strokeWidth="1.2" opacity="0.8" />
          <path d="M16 11.5v9M13.6 13.4 16 11.5" stroke="var(--gold-3)" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "foreignAid":
      return (
        <svg viewBox="0 0 32 32" className="gen-icon" aria-hidden="true">
          <circle cx="12" cy="13" r="8" fill="var(--gold)" stroke="var(--gold-3)" strokeWidth="1.5" />
          <circle cx="20" cy="19" r="8" fill="var(--gold-2)" stroke="var(--gold-3)" strokeWidth="1.5" />
          <circle cx="20" cy="19" r="5" fill="none" stroke="var(--gold-3)" strokeWidth="1.1" opacity="0.8" />
          <path d="M27 5v4M25 7h4" stroke="var(--gold-2)" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "coup":
      return (
        <svg viewBox="0 0 32 32" className="gen-icon" aria-hidden="true">
          <path d="M4 24 5.5 12.5l5 5L15 9.5l4.5 8 5-5L26 24z" fill="var(--gold)" stroke="var(--gold-3)" strokeWidth="1.3" strokeLinejoin="round" />
          <rect x="4" y="23" width="22" height="4" rx="1" fill="var(--gold-2)" stroke="var(--gold-3)" strokeWidth="1.1" />
          <path d="M29 3 14.5 17.5" stroke="#eeeae2" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M11.5 14.5l6 6" stroke="var(--gold-3)" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M14.5 17.5 10 22" stroke="#5a3a1c" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="9.3" cy="22.7" r="1.9" fill="var(--gold)" stroke="var(--gold-3)" strokeWidth="0.8" />
        </svg>
      );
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
    default:
      return null;
  }
}

/** Your turn: pick one of the actions (then, for targeted ones, a player at the table). */
export function ActionPicker({
  view,
  me,
  send,
  busy,
  targeting,
  setTargeting,
  naming,
  setNaming,
}: {
  view: GameView;
  me: PublicPlayer;
  send: Send;
  busy: boolean;
  /** The targeted action awaiting a target click on a seat, if any. Owned by Table. */
  targeting: ActionType | null;
  setTargeting: (a: ActionType | null) => void;
  /** Denounce: the target chosen, waiting for a character to be named. Owned by Table. */
  naming: string | null;
  setNaming: (id: string | null) => void;
}) {
  const allowed = view.you?.actions ?? [];
  const mustCoup = me.coins >= MUST_COUP_AT;
  const held = new Set(me.cards.filter((c) => !c.revealed && c.role).map((c) => c.role));

  const choose = (a: ActionType) => {
    if (ACTIONS[a].needsTarget) setTargeting(a);
    else send({ type: "action", action: a });
  };

  if (targeting === "denounce" && naming)
    return (
      <NamePicker
        view={view}
        targetId={naming}
        send={send}
        busy={busy}
        back={() => setNaming(null)}
        cancel={() => {
          setNaming(null);
          setTargeting(null);
        }}
      />
    );

  if (targeting) {
    const info = ACTIONS[targeting];
    const protectedCount = view.players.filter(
      (p) => p.alive && p.id !== me.id && !(view.you?.targets?.[targeting] ?? []).includes(p.id),
    ).length;
    return (
      <div key="targeting" className="prompt prompt-targeting" style={info.claim ? roleStyle(info.claim) : undefined}>
        <p className="prompt-eyebrow">Your turn</p>
        <div className="target-head">
          <span className="target-mark">{info.claim ? <RoleAvatar role={info.claim} size={52} /> : <GeneralIcon action={targeting} />}</span>
          <div className="target-text">
            <h3 className="prompt-title">
              {info.label}: choose a target
            </h3>
            {targeting === "denounce" && <p className="target-next">Then name the character they hold.</p>}
            <p className="target-hint">
              <svg viewBox="0 0 16 16" className="nudge-up" aria-hidden="true">
                <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Tap a highlighted player above
            </p>
            {protectedCount > 0 && me.house && (
              <p className="target-protected">
                <HouseGlyph house={me.house} size={13} /> Your own house is protected
              </p>
            )}
          </div>
        </div>
        <button className="btn ghost prompt-cancel" onClick={() => setTargeting(null)}>
          Cancel
        </button>
      </div>
    );
  }

  const tile = (a: ActionType) => {
    const info = ACTIONS[a];
    const ok = allowed.includes(a);
    const reason = !ok
      ? mustCoup
        ? `You must Coup`
        : a === "pilfer" && !view.alms
          ? "Box is empty"
          : `Need ${info.cost} coins`
      : null;
    const holds = info.claim ? held.has(info.claim) : false;
    const denies = info.denies;
    const house = HOUSE_ACTIONS.includes(a);
    return (
      <button
        key={a}
        className={`btn action${info.claim ? " role" : " general"}${house ? " house" : ""}${a === "coup" ? " coup" : ""}${ok ? "" : " unavailable"}${holds ? " held" : ""}`}
        style={info.claim ? roleStyle(info.claim) : undefined}
        disabled={busy || !ok}
        onClick={() => choose(a)}
        title={holds ? `You hold ${ROLES[info.claim!].name}` : denies ? `Claims you hold no ${ROLES[denies].name}` : undefined}
        aria-label={`${info.label}${info.claim ? ` (claim ${ROLES[info.claim].name}${holds ? ", in your hand" : ""})` : ""}${denies ? ` (claim no ${ROLES[denies].name})` : ""}${reason ? `: ${reason}` : ""}`}
      >
        <span className="action-mark">
          {info.claim ? <RoleAvatar role={info.claim} size={32} /> : <GeneralIcon action={a} />}
          {holds && <span className="held-pip" aria-hidden="true" />}
        </span>
        <span className="action-text">
          <span className="action-label">{info.label}</span>
          {info.claim && <span className="action-claim">{ROLES[info.claim].name}</span>}
          {denies && <span className="action-claim denies">No {ROLES[denies].name}</span>}
          <span className={`action-sub${reason ? " reason" : ""}`}>{reason ?? actionEffect(a, view, me)}</span>
        </span>
        {info.cost > 0 && (
          <span className="action-cost" title={`Costs ${info.cost} coin${info.cost === 1 ? "" : "s"}${info.toAlms ? ", paid into the Alms box" : ""}`}>
            <Coin size={11} />
            {info.cost}
          </span>
        )}
      </button>
    );
  };

  return (
    <div key="pick" className="prompt prompt-turn">
      <p className="prompt-eyebrow">Your turn</p>
      {mustCoup ? (
        <p className="prompt-alert">
          {MUST_COUP_AT}+ coins: you must launch a Coup
        </p>
      ) : (
        <h3 className="prompt-title">Choose your move</h3>
      )}
      <div className="action-section">
        <div className="action-grid general-grid">{GENERAL_ACTIONS.map(tile)}</div>
        <div className="action-divider" aria-hidden="true">
          <span>the houses</span>
        </div>
        <div className="action-grid general-grid house-grid">{HOUSE_ACTIONS.map(tile)}</div>
        <div className="action-divider" aria-hidden="true">
          <span>claim a character</span>
        </div>
        <div className="action-grid character-grid">{CHARACTER_ACTIONS.map(tile)}</div>
      </div>
    </div>
  );
}

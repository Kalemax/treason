"use client";
import { RoleAvatar } from "@/components/cards";
import { Coin } from "@/components/Coins";
import { ACTIONS, MUST_COUP_AT, ROLES, type ActionType } from "@/lib/roles";
import { costOf } from "@/lib/rules";
import { coupEffect } from "@/lib/variants/coups";
import type { GameView, PublicPlayer } from "@/lib/view";
import { shadePickerEffect } from "@/lib/variants/shade";
import { pairName, playsTwins } from "@/lib/variants/twins";
import { roleStyle, type Send } from "./shared";
import { PairActions, PairMark, pairEffect } from "./variants/Twins";
import { isRivalCourt } from "@/lib/variants/rivalCourt";
import { rivalActionShort, rivalCharacterActions } from "./variants/RivalCourt";
import { HOUSE_ACTIONS, characterActionsOf, rosesAndThorns } from "@/lib/variants/roseThorn";
import { HouseActionIcon, HouseActionTiles, NamePicker, ProtectedHint, roseActionEffect } from "./variants/RoseThorn";

const GENERAL_ACTIONS: ActionType[] = ["income", "foreignAid", "coup"];
const CHARACTER_ACTIONS: ActionType[] = ["tax", "assassinate", "steal", "exchange"];

/** One short line on what the action does. The cost, if any, is shown separately. */
function actionEffect(a: ActionType, view: GameView, me: PublicPlayer): string {
  switch (a) {
    case "income":
      return "Take 1 coin";
    case "foreignAid":
      return "Take 2 · blockable";
    case "coup":
      return coupEffect(view, me) ?? "Unstoppable kill";
    case "tax":
      return "Take 3 coins";
    case "assassinate":
      return shadePickerEffect(view) ?? "Target loses a card";
    case "steal":
      return "Take 2 from a player";
    case "exchange":
      return "Swap with the Court";
    default:
      // Rose & Thorn's actions: see roseActionEffect().
      return pairEffect(a) || rivalActionShort(a);
  }
}

/** Simple inline icons for the three actions that need no character. */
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
    default:
      return <HouseActionIcon action={action} />;
  }
}

/** Your turn: pick one of the seven actions (then, for targeted ones, a player at the table). */
export function ActionPicker({
  view,
  me,
  send,
  busy,
  targeting,
  setTargeting,
  naming = null,
  setNaming = () => {},
}: {
  view: GameView;
  me: PublicPlayer;
  send: Send;
  busy: boolean;
  /** The targeted action awaiting a target click on a seat, if any. Owned by Table. */
  targeting: ActionType | null;
  setTargeting: (a: ActionType | null) => void;
  /** Rose & Thorn's Denounce: the target chosen, waiting for a character to be named. Owned by Table. */
  naming?: string | null;
  setNaming?: (id: string | null) => void;
}) {
  const allowed = view.you?.actions ?? [];
  const mustCoup = me.coins >= MUST_COUP_AT;
  const rivals = isRivalCourt(view);
  const rt = rosesAndThorns(view);
  const characterActions = rivals ? rivalCharacterActions(view) : rt ? characterActionsOf(view) : CHARACTER_ACTIONS;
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
    return (
      <div key="targeting" className="prompt prompt-targeting" style={info.claim ? roleStyle(info.claim) : undefined}>
        <p className="prompt-eyebrow">Your turn</p>
        <div className="target-head">
          <span className="target-mark">
            {info.claim && info.pair ? <PairMark role={info.claim} size={40} /> : info.claim ? <RoleAvatar role={info.claim} size={52} /> : <GeneralIcon action={targeting} />}
          </span>
          <div className="target-text">
            <h3 className="prompt-title">
              {info.label}: choose a target
            </h3>
            {info.pair && info.claim && <p className="target-claim">Claiming {pairName(info.claim)}</p>}
            {targeting === "denounce" && <p className="target-next">Then name the character they hold.</p>}
            <p className="target-hint">
              <svg viewBox="0 0 16 16" className="nudge-up" aria-hidden="true">
                <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Tap a highlighted player above
            </p>
            <ProtectedHint view={view} me={me} targeting={targeting} />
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
    const cost = costOf(view, a, me);
    const ok = allowed.includes(a);
    const reason = !ok
      ? mustCoup
        ? `You must Coup`
        : a === "pilfer" && !view.alms
          ? "Box is empty"
          : me.coins < cost
            ? `Need ${cost} coins`
            : "Everyone is poisoned"
      : null;
    const holds = info.claim ? held.has(info.claim) : false;
    // Rose & Thorn: the Pilfer claims you hold no Magnate.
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
          <span className={`action-sub${reason ? " reason" : ""}`}>{reason ?? (rivals ? rivalActionShort(a, view) : (roseActionEffect(a, view, me) ?? actionEffect(a, view, me)))}</span>
        </span>
        {cost > 0 && (
          <span className="action-cost" title={info.toAlms ? `Costs ${cost} coin${cost === 1 ? "" : "s"}, paid into the Alms box` : `Costs ${cost} coins`}>
            <Coin size={11} />
            {cost}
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
        {rt && <HouseActionTiles tiles={HOUSE_ACTIONS.map(tile)} />}
        <div className="action-divider" aria-hidden="true">
          <span>claim a character</span>
        </div>
        <div
          className={`action-grid character-grid${rt ? ` rt-grid rt-grid-${characterActions.length}` : ""}`}
          data-count={rivals ? characterActions.length : undefined}
        >
          {characterActions.map(tile)}
        </div>
        {playsTwins(view) && <PairActions me={me} allowed={allowed} mustCoup={mustCoup} busy={busy} choose={choose} />}
      </div>
    </div>
  );
}

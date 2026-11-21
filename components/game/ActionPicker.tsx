"use client";
import { RoleIcon } from "@/components/cards";
import { ACTIONS, MUST_COUP_AT, type ActionType } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { roleStyle, type Send } from "./shared";

const GENERAL_ACTIONS: ActionType[] = ["income", "foreignAid", "coup"];
const CHARACTER_ACTIONS: ActionType[] = ["tax", "assassinate", "steal", "exchange"];

function actionSub(a: ActionType): string {
  switch (a) {
    case "income":
      return "+1 coin";
    case "foreignAid":
      return "+2 coins · blockable";
    case "coup":
      return "pay 7 · unstoppable";
    case "tax":
      return "Magnate · +3 coins";
    case "assassinate":
      return "Shade · pay 3";
    case "steal":
      return "Corsair · take 2";
    case "exchange":
      return "Envoy · swap cards";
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
}: {
  view: GameView;
  me: PublicPlayer;
  send: Send;
  busy: boolean;
  /** The targeted action awaiting a target click on a seat, if any. Owned by Table. */
  targeting: ActionType | null;
  setTargeting: (a: ActionType | null) => void;
}) {
  const allowed = view.you?.actions ?? [];
  const mustCoup = me.coins >= MUST_COUP_AT;

  const choose = (a: ActionType) => {
    if (ACTIONS[a].needsTarget) setTargeting(a);
    else send({ type: "action", action: a });
  };

  if (targeting) {
    return (
      <div className="prompt">
        <h3>{ACTIONS[targeting].label}: choose a target</h3>
        <p className="hint">Click a highlighted player.</p>
        <button className="btn ghost" onClick={() => setTargeting(null)}>
          Cancel
        </button>
      </div>
    );
  }

  const button = (a: ActionType) => {
    const info = ACTIONS[a];
    const ok = allowed.includes(a);
    let sub = actionSub(a);
    if (!ok) sub = mustCoup ? `You must Coup` : `Need ${info.cost} coins`;
    return (
      <button
        key={a}
        className={`btn action${info.claim ? " role" : " general"}${ok ? "" : " unavailable"}`}
        style={info.claim ? roleStyle(info.claim) : undefined}
        disabled={busy || !ok}
        onClick={() => choose(a)}
      >
        <span className="action-label">
          {info.claim && <RoleIcon role={info.claim} />}
          {info.label}
        </span>
        <span className="action-sub">{sub}</span>
      </button>
    );
  };

  return (
    <div className="prompt">
      <h3>Your turn: choose an action</h3>
      {mustCoup && <p className="hint">You have {MUST_COUP_AT}+ coins and must launch a Coup.</p>}
      <div className="action-section">
        <h4>General actions</h4>
        <div className="action-grid">{GENERAL_ACTIONS.map(button)}</div>
      </div>
      <div className="action-section">
        <h4>Character actions</h4>
        <div className="action-grid">{CHARACTER_ACTIONS.map(button)}</div>
      </div>
    </div>
  );
}

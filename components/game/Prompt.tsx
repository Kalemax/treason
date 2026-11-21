"use client";
import { ACTIONS, ROLES, type ActionType } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { ActionPicker } from "./ActionPicker";
import { ExchangePicker } from "./ExchangePicker";
import { describeAct, playerName, roleStyle, type Send } from "./shared";

/** The centre panel: what is happening right now and what you can do about it. */
export function Prompt({
  view,
  me,
  send,
  busy,
  targeting,
  setTargeting,
}: {
  view: GameView;
  me: PublicPlayer | null;
  send: Send;
  busy: boolean;
  targeting: ActionType | null;
  setTargeting: (a: ActionType | null) => void;
}) {
  const phase = view.phase;
  const name = (id?: string | null) => playerName(view, id);
  const waitingOn = (ids: string[]) => <p className="muted small">Waiting on: {ids.map((id) => name(id)).join(", ")}</p>;
  const you = view.you;

  switch (phase.type) {
    case "action":
      if (me && view.currentPlayerId === me.id)
        return <ActionPicker view={view} me={me} send={send} busy={busy} targeting={targeting} setTargeting={setTargeting} />;
      return (
        <div className="prompt">
          <h3>{name(view.currentPlayerId)}&apos;s turn</h3>
          <p className="muted">Waiting for them to choose an action…</p>
        </div>
      );

    case "respondAction": {
      const mine = me && phase.awaiting.includes(me.id);
      const blockStage = !phase.challengeAllowed;
      return (
        <div className="prompt">
          <h3>{describeAct(view, phase.act)}</h3>
          {blockStage && phase.act.targetId && <p className="muted">The claim stands. {name(phase.act.targetId)} may still block.</p>}
          {mine && you ? (
            <div className="btn-row">
              {you.canChallenge && (
                <button className="btn danger" disabled={busy} onClick={() => send({ type: "challenge" })}>
                  Challenge
                </button>
              )}
              {you.blockOptions.map((r) => (
                <button key={r} className="btn role" style={roleStyle(r)} disabled={busy} onClick={() => send({ type: "block", role: r })}>
                  Block with {ROLES[r].name}
                </button>
              ))}
              <button className="btn" disabled={busy} onClick={() => send({ type: "pass" })}>
                Allow
              </button>
            </div>
          ) : (
            waitingOn(phase.awaiting)
          )}
        </div>
      );
    }

    case "respondBlock": {
      const mine = me && phase.awaiting.includes(me.id);
      return (
        <div className="prompt">
          <h3>
            {name(phase.block.blockerId)} claims {ROLES[phase.block.role].name} to block {name(phase.act.actorId)}&apos;s{" "}
            {ACTIONS[phase.act.type].label}.
          </h3>
          {mine ? (
            <div className="btn-row">
              <button className="btn danger" disabled={busy} onClick={() => send({ type: "challenge" })}>
                Challenge
              </button>
              <button className="btn" disabled={busy} onClick={() => send({ type: "pass" })}>
                Allow block
              </button>
            </div>
          ) : (
            waitingOn(phase.awaiting)
          )}
        </div>
      );
    }

    case "challengeDefense":
      return (
        <div className="prompt">
          <h3>
            {name(phase.challengerId)} challenges {name(phase.defenderId)}&apos;s {ROLES[phase.claimedRole].name}!
          </h3>
          {me?.id === phase.defenderId ? (
            <p className="hint">
              Click a card to reveal. Revealing <strong>{ROLES[phase.claimedRole].name}</strong> wins the challenge; revealing any other
              card loses it (and that influence).
            </p>
          ) : (
            <p className="muted">Waiting for {name(phase.defenderId)} to reveal a card…</p>
          )}
        </div>
      );

    case "loseInfluence":
      return (
        <div className="prompt">
          {me?.id === phase.playerId ? (
            <>
              <h3>{phase.reason}</h3>
              <p className="hint">Click one of your cards to lose that influence.</p>
            </>
          ) : (
            <>
              <h3>{name(phase.playerId)} must lose an influence.</h3>
              <p className="muted">Waiting for them to choose a card…</p>
            </>
          )}
        </div>
      );

    case "exchange":
      if (me?.id === phase.act.actorId && phase.options)
        return <ExchangePicker options={phase.options} keepCount={phase.keepCount} send={send} busy={busy} />;
      return (
        <div className="prompt">
          <h3>{name(phase.act.actorId)} is exchanging cards with the Court…</h3>
        </div>
      );

    case "ended": {
      const isHost = view.youId === view.hostId;
      return (
        <div className="prompt winner">
          <h3>{phase.winnerId === view.youId ? "You win!" : `${name(phase.winnerId)} wins!`}</h3>
          <p className="muted">There is no second place.</p>
          {isHost ? (
            <button className="btn primary" disabled={busy} onClick={() => send({ type: "rematch" })}>
              Play again
            </button>
          ) : (
            <p className="muted small">The host can start a rematch.</p>
          )}
        </div>
      );
    }
  }
  return null;
}

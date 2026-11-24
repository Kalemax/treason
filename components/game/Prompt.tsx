"use client";
import type { ReactNode } from "react";
import { PlayingCard, RoleAvatar } from "@/components/cards";
import type { Act } from "@/lib/engine";
import { ACTIONS, ANTIDOTE_PRICE, COLLECT_BASE, RANSOM_PRICE, ROLES, waylayAmount, type ActionType, type Role } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { ActionPicker, GeneralIcon } from "./ActionPicker";
import { ExchangePicker } from "./ExchangePicker";
import { playerName, roleStyle, type Send } from "./shared";

/** Three gently pulsing dots: someone is thinking. */
function Dots() {
  return (
    <span className="dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/** A small arrow pointing down at your hand. */
function PointDown() {
  return (
    <svg viewBox="0 0 16 16" className="nudge-down" aria-hidden="true">
      <path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** "Waiting on" chips: who the table still needs to hear from. */
function WaitingOn({ names, label = "Waiting on" }: { names: string[]; label?: string }) {
  if (!names.length) return null;
  return (
    <div className="waiting-on">
      <span className="waiting-label">{label}</span>
      {names.map((n, i) => (
        <span key={i} className="waiting-chip">
          <span className="waiting-pip" aria-hidden="true" />
          {n}
        </span>
      ))}
    </div>
  );
}

/** The claimed character, staged: a face-up card for a claim, an icon for a plain action. */
function ClaimArt({ role, action }: { role?: Role; action: ActionType }) {
  return (
    <div className="claim-art">
      {role ? (
        <PlayingCard role={role} size="md" />
      ) : (
        <span className="claim-medal">
          <GeneralIcon action={action} />
        </span>
      )}
    </div>
  );
}

/** Shared layout for "someone claims X": art on the left, the claim on the right, choices below. */
function ClaimStage({
  role,
  action,
  eyebrow,
  actor,
  verb,
  rest,
  modifier,
  children,
}: {
  role?: Role;
  action: ActionType;
  eyebrow: string;
  actor: ReactNode;
  verb: string;
  rest: ReactNode;
  modifier?: string;
  children?: ReactNode;
}) {
  return (
    <div key={`claim-${eyebrow}`} className={`prompt prompt-claim${modifier ? ` ${modifier}` : ""}`} style={role ? roleStyle(role) : undefined}>
      <div className="claim-body">
        <ClaimArt role={role} action={action} />
        <div className="claim-text">
          <p className="prompt-eyebrow left">{eyebrow}</p>
          <p className="claim-who">
            <strong>{actor}</strong> {verb}
          </p>
          <p className="claim-role">{role ? ROLES[role].name : ACTIONS[action].label}</p>
          <p className="claim-rest">{rest}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

/** What an action would do, phrased to follow the claimed character's name. */
function actPhrase(act: Act, who: (id?: string | null) => ReactNode): ReactNode {
  switch (act.type) {
    case "tax":
      return <>to take 3 coins from the Treasury</>;
    case "assassinate":
      return <>to assassinate {who(act.targetId)}</>;
    case "steal":
      return <>to steal 2 coins from {who(act.targetId)}</>;
    case "exchange":
      return <>to exchange cards with the Court</>;
    case "collect":
      return <>to collect {COLLECT_BASE} coins, +1 per lost card on the table</>;
    case "poison":
      return <>to poison {who(act.targetId)}</>;
    case "waylay":
      return <>to waylay {who(act.targetId)} for half their coins</>;
    case "masquerade":
      return <>to trade a card with {who(act.targetId)}</>;
    case "foreignAid":
      return <>2 coins from the Treasury</>;
    case "coup":
      return <>against {who(act.targetId)}</>;
    case "income":
      return <>1 coin</>;
  }
}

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
  /** A player's name, or "you" in a highlighted span when it is you. */
  const who = (id?: string | null, cap = false): ReactNode =>
    id && id === view.youId ? <span className="is-you">{cap ? "You" : "you"}</span> : <span className="pname">{name(id)}</span>;
  const others = (ids: string[]) => ids.filter((id) => id !== view.youId).map((id) => name(id));
  const you = view.you;

  switch (phase.type) {
    case "action": {
      if (me && view.currentPlayerId === me.id)
        return <ActionPicker view={view} me={me} send={send} busy={busy} targeting={targeting} setTargeting={setTargeting} />;
      return (
        <div key="their-turn" className="prompt prompt-wait">
          <svg viewBox="0 0 24 32" className="hourglass" aria-hidden="true">
            <path d="M4 3h16M4 29h16" stroke="var(--gold)" strokeWidth="2.4" strokeLinecap="round" />
            <path
              d="M6 4c0 7 5 9 6 12-1 3-6 5-6 12h12c0-7-5-9-6-12 1-3 6-5 6-12z"
              fill="rgba(243,213,132,0.12)"
              stroke="var(--gold-2)"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path className="sand-top" d="M8.5 8h7c-.6 2.6-2.4 4-3.5 6-1.1-2-2.9-3.4-3.5-6z" fill="var(--gold)" />
            <path className="sand-bot" d="M7.5 27c.4-3 2.4-4.6 4.5-5.6 2.1 1 4.1 2.6 4.5 5.6z" fill="var(--gold)" />
          </svg>
          <p className="prompt-eyebrow">{!me ? "Watching" : me.alive ? "Their turn" : "You are exiled"}</p>
          <h3 className="prompt-title wait-title">
            {name(view.currentPlayerId)}&apos;s turn
          </h3>
          <p className="wait-line">
            Choosing an action <Dots />
          </p>
        </div>
      );
    }

    case "respondAction": {
      const act = phase.act;
      const claim = ACTIONS[act.type].claim;
      const mine = me && phase.awaiting.includes(me.id);
      const blockStage = !phase.challengeAllowed;
      const iAmActor = act.actorId === view.youId;
      const targetIsMe = !!act.targetId && act.targetId === view.youId;
      const ransom = act.type === "coup";

      let stakes: string | null = null;
      if (mine && you) {
        const purse = me?.coins ?? 0;
        if (targetIsMe && act.type === "assassinate") stakes = "Let it through and you lose a card.";
        else if (targetIsMe && act.type === "steal") stakes = `Let it through and you lose ${Math.min(2, purse)} coin${Math.min(2, purse) === 1 ? "" : "s"}.`;
        else if (targetIsMe && act.type === "waylay")
          stakes = `Let it through and you lose ${waylayAmount(purse)} coin${waylayAmount(purse) === 1 ? "" : "s"}.`;
        else if (targetIsMe && act.type === "poison")
          stakes = `Let it through and at your next turn you pay ${ANTIDOTE_PRICE} or lose a card.`;
        else if (targetIsMe && act.type === "masquerade") stakes = "Let it through and one of your cards is swapped for one of theirs.";
        else if (targetIsMe && act.type === "coup")
          stakes = `Take the Coup and lose a card, or claim Castellan and pay ${RANSOM_PRICE} coins to turn it away.`;
        else if (you.canChallenge) stakes = "Call the bluff: whoever is wrong loses a card.";
        else if (you.blockOptions.length) stakes = `Only a ${you.blockOptions.map((r) => ROLES[r].name).join(" or ")} can stop it.`;
      }

      return (
        <ClaimStage
          role={claim}
          action={act.type}
          eyebrow={iAmActor ? "Your claim" : targetIsMe ? "Against you" : claim ? "A claim" : "An action"}
          modifier={targetIsMe ? "is-target" : undefined}
          actor={who(act.actorId, true)}
          verb={claim ? (iAmActor ? "claim" : "claims") : act.type === "coup" ? (iAmActor ? "launch" : "launches") : iAmActor ? "take" : act.type === "foreignAid" ? "asks for" : "plays"}
          rest={actPhrase(act, (id) => who(id))}
        >
          {blockStage && act.targetId && (
            <p className="claim-note">
              {ransom ? (
                <>
                  {who(act.targetId, true)} {targetIsMe ? "have" : "has"} the coins to pay a ransom.
                </>
              ) : (
                <>
                  The claim stands. {who(act.targetId, true)} may still block.
                </>
              )}
            </p>
          )}
          {mine && you ? (
            <>
              {stakes && <p className="claim-stakes">{stakes}</p>}
              <div className="respond-row">
                {you.canChallenge && (
                  <button className="btn danger respond-btn challenge" disabled={busy} onClick={() => send({ type: "challenge" })}>
                    <svg viewBox="0 0 20 20" className="btn-glyph" aria-hidden="true">
                      <path d="M4 4l12 12M16 4 4 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                    </svg>
                    Challenge
                  </button>
                )}
                {you.blockOptions.map((r) => (
                  <button key={r} className="btn role respond-btn block" style={roleStyle(r)} disabled={busy} onClick={() => send({ type: "block", role: r })}>
                    <RoleAvatar role={r} size={28} />
                    <span className="block-text">
                      {ransom ? `Pay ${RANSOM_PRICE} ransom` : "Block"} <small>{ransom ? "claim" : "with"} {ROLES[r].name}</small>
                    </span>
                  </button>
                ))}
                <button className="btn respond-btn allow" disabled={busy} onClick={() => send({ type: "pass" })}>
                  {ransom ? "Take the Coup" : "Allow"}
                </button>
              </div>
              <WaitingOn names={others(phase.awaiting)} label="Also waiting on" />
            </>
          ) : (
            <WaitingOn names={others(phase.awaiting)} />
          )}
        </ClaimStage>
      );
    }

    case "respondBlock": {
      const mine = me && phase.awaiting.includes(me.id);
      const blockerIsMe = phase.block.blockerId === view.youId;
      const actorIsMe = phase.act.actorId === view.youId;
      return (
        <ClaimStage
          role={phase.block.role}
          action={phase.act.type}
          eyebrow={actorIsMe ? "You are blocked" : blockerIsMe ? "Your block" : "Block"}
          modifier="is-block"
          actor={who(phase.block.blockerId, true)}
          verb={blockerIsMe ? "claim" : "claims"}
          rest={
            <>
              {phase.act.type === "coup" ? <>to ransom {RANSOM_PRICE} coins against </> : <>to block </>}
              {actorIsMe ? <span className="is-you">your</span> : <>{who(phase.act.actorId)}&apos;s</>} {ACTIONS[phase.act.type].label}
            </>
          }
        >
          {mine ? (
            <>
              <p className="claim-stakes">
                {phase.act.type === "coup"
                  ? "Call the bluff: if it is a lie they lose a card, pay nothing, and the Coup lands too."
                  : "Call the bluff: whoever is wrong loses a card."}
              </p>
              <div className="respond-row">
                <button className="btn danger respond-btn challenge" disabled={busy} onClick={() => send({ type: "challenge" })}>
                  <svg viewBox="0 0 20 20" className="btn-glyph" aria-hidden="true">
                    <path d="M4 4l12 12M16 4 4 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                  Challenge
                </button>
                <button className="btn respond-btn allow" disabled={busy} onClick={() => send({ type: "pass" })}>
                  {phase.act.type === "coup" ? "Allow ransom" : "Allow block"}
                </button>
              </div>
              <WaitingOn names={others(phase.awaiting)} label="Also waiting on" />
            </>
          ) : (
            <WaitingOn names={others(phase.awaiting)} />
          )}
        </ClaimStage>
      );
    }

    case "challengeDefense": {
      const meDefending = me?.id === phase.defenderId;
      const role = ROLES[phase.claimedRole];
      return (
        <div key="challenge" className={`prompt prompt-challenge${meDefending ? " is-me" : ""}`} style={roleStyle(phase.claimedRole)}>
          <p className="challenge-banner">Challenge!</p>
          <p className="challenge-line">
            {who(phase.challengerId, true)} {phase.challengerId === view.youId ? "doubt" : "doubts"}{" "}
            {meDefending ? <span className="is-you">your</span> : <>{who(phase.defenderId)}&apos;s</>}
          </p>
          <p className="challenge-role">
            <RoleAvatar role={phase.claimedRole} size={40} />
            {role.name}
          </p>
          {meDefending ? (
            <p className="pick-below">
              <PointDown />
              <span>
                Reveal a card. Show <strong>{role.name}</strong> to win.
              </span>
              <PointDown />
            </p>
          ) : (
            <p className="wait-line">
              {who(phase.defenderId, true)} {phase.defenderId === view.youId ? "reveal" : "is revealing"} a card <Dots />
            </p>
          )}
        </div>
      );
    }

    case "loseInfluence":
      return (
        <div key="lose" className={`prompt prompt-lose${me?.id === phase.playerId ? " is-me" : ""}`}>
          <p className="prompt-eyebrow">Lose an influence</p>
          {me?.id === phase.playerId ? (
            <>
              <h3 className="prompt-title">{phase.reason}</h3>
              <p className="pick-below">
                <PointDown />
                <span>Choose a card to give up</span>
                <PointDown />
              </p>
            </>
          ) : (
            <>
              <h3 className="prompt-title">{name(phase.playerId)} must lose an influence</h3>
              <p className="wait-line">
                Choosing a card <Dots />
              </p>
            </>
          )}
        </div>
      );

    case "antidote": {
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

    case "masquerade": {
      const mine = me?.id === phase.act.actorId;
      return (
        <div key="masquerade" className={`prompt prompt-masquerade${mine ? " is-me" : ""}`} style={roleStyle("changeling")}>
          <p className="prompt-eyebrow">Masquerade</p>
          {mine ? (
            <>
              <h3 className="prompt-title">Give {name(phase.act.targetId)} one of your cards</h3>
              <p className="claim-stakes">You take one of theirs at random, and you will know which card they now hold.</p>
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
                {who(phase.act.targetId)} <Dots />
              </p>
            </>
          )}
        </div>
      );
    }

    case "exchange":
      if (me?.id === phase.act.actorId && phase.options)
        return <ExchangePicker options={phase.options} keepCount={phase.keepCount} send={send} busy={busy} />;
      return (
        <div key="exchange-other" className="prompt prompt-wait prompt-exchange-other" style={roleStyle("envoy")}>
          <p className="prompt-eyebrow">Exchange</p>
          <div className="shuffle" aria-hidden="true">
            <PlayingCard role={null} size="sm" />
            <span className="shuffle-mid">
              <RoleAvatar role="envoy" size={44} />
            </span>
            <PlayingCard role={null} size="sm" />
          </div>
          <p className="wait-line">
            {name(phase.act.actorId)} is trading cards with the Court <Dots />
          </p>
        </div>
      );

    case "ended": {
      const isHost = view.youId === view.hostId;
      const iWon = phase.winnerId === view.youId;
      const winner = view.players.find((p) => p.id === phase.winnerId);
      return (
        <div key="ended" className={`prompt winner${iWon ? " is-me" : ""}`}>
          <svg viewBox="0 0 64 40" className="winner-crown" aria-hidden="true">
            <path d="M6 34 10 10l12 12 10-18 10 18 12-12 4 24z" fill="var(--gold)" stroke="var(--gold-3)" strokeWidth="2" strokeLinejoin="round" />
            <rect x="6" y="32" width="52" height="6" rx="1.5" fill="var(--gold-2)" stroke="var(--gold-3)" strokeWidth="1.5" />
            <circle cx="10" cy="9" r="3" fill="var(--gold-2)" />
            <circle cx="32" cy="4" r="3.4" fill="var(--gold-2)" />
            <circle cx="54" cy="9" r="3" fill="var(--gold-2)" />
            <circle cx="32" cy="35" r="2" fill="var(--danger)" />
          </svg>
          <p className="prompt-eyebrow">{iWon ? "Victory" : "Game over"}</p>
          <h3 className="winner-title">{iWon ? "You win!" : `${name(phase.winnerId)} wins!`}</h3>
          {winner && winner.cards.some((c) => !c.revealed && c.role) && (
            <div className="winner-cards">
              {winner.cards
                .filter((c) => !c.revealed && c.role)
                .map((c, i) => (
                  <PlayingCard key={i} role={c.role} size="sm" />
                ))}
            </div>
          )}
          <p className="muted">There is no second place.</p>
          {isHost ? (
            <button className="btn primary winner-again" disabled={busy} onClick={() => send({ type: "rematch" })}>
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

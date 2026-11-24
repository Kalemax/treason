"use client";
import type { ReactNode } from "react";
import { PlayingCard, RoleAvatar } from "@/components/cards";
import type { Act } from "@/lib/engine";
import { ACTIONS, ROLES, type ActionType, type Role } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { Coin } from "@/components/Coins";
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
  const denied = ACTIONS[action].denies;
  return (
    <div className="claim-art">
      {role ? (
        <PlayingCard role={role} size="md" />
      ) : denied ? (
        // "I hold no Magnate": the character, struck through.
        <span className="claim-medal denied" title={`Claims no ${ROLES[denied].name}`}>
          <RoleAvatar role={denied} size={62} />
          <svg viewBox="0 0 40 40" className="denied-slash" aria-hidden="true">
            <circle cx="20" cy="20" r="17" fill="none" stroke="var(--danger)" strokeWidth="3.4" />
            <path d="M8 32 32 8" stroke="var(--danger)" strokeWidth="3.4" strokeLinecap="round" />
          </svg>
        </span>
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
  title,
  children,
}: {
  role?: Role;
  /** Overrides the big line under the claimant (the character's name, or the action's). */
  title?: string;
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
          <p className="claim-role">{title ?? (role ? ROLES[role].name : ACTIONS[action].label)}</p>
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
    case "consult":
      return <>to consult the Court: draw 1, return 1</>;
    case "question":
      return <>to look at a random card of {who(act.targetId)}&apos;s and take 1 coin</>;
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
      return <>to take every coin in the Alms box</>;
    case "defect":
      return <>to change house</>;
    case "sway":
      return <>to turn {who(act.targetId)}</>;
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
  naming,
  setNaming,
}: {
  view: GameView;
  me: PublicPlayer | null;
  send: Send;
  busy: boolean;
  targeting: ActionType | null;
  setTargeting: (a: ActionType | null) => void;
  naming: string | null;
  setNaming: (id: string | null) => void;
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
        return (
          <ActionPicker
            view={view}
            me={me}
            send={send}
            busy={busy}
            targeting={targeting}
            setTargeting={setTargeting}
            naming={naming}
            setNaming={setNaming}
          />
        );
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

      const denied = ACTIONS[act.type].denies;
      let stakes: string | null = null;
      if (mine && you) {
        if (targetIsMe && act.type === "assassinate") stakes = "Let it through and you lose a card.";
        else if (targetIsMe && act.type === "steal") stakes = "Let it through and you lose 2 coins.";
        else if (targetIsMe && act.type === "question")
          stakes = `Let it through and ${name(act.actorId)} sees one of your cards, drawn at random, and takes 1 coin.`;
        else if (targetIsMe && act.type === "denounce" && act.role) {
          const named = ROLES[act.role].name;
          const held = me?.cards.filter((c) => !c.revealed && c.role === act.role).length ?? 0;
          stakes = held
            ? `Let it through and you lose your ${named}. Call it: if they hold no Confessor, they lose a card. If they do, you lose a card for calling, and your ${named} as well.`
            : `You hold no ${named}: let it through and their ${ACTIONS.denounce.cost} coins are lost, and the table learns it. Call it and lose, and you lose a card.`;
        }
        else if (denied && you.canChallenge)
          stakes = `Call it: if they hold a ${ROLES[denied].name} they lose a card. If not, you do.`;
        else if (you.canChallenge) stakes = "Call the bluff: whoever is wrong loses a card.";
        else if (you.blockOptions.length) stakes = `Only a ${you.blockOptions.map((r) => ROLES[r].name).join(" or ")} can stop it.`;
      }

      return (
        <ClaimStage
          role={claim}
          action={act.type}
          eyebrow={iAmActor ? "Your claim" : targetIsMe ? "Against you" : claim || denied ? "A claim" : "An action"}
          modifier={targetIsMe ? "is-target" : denied ? "is-denial" : undefined}
          actor={who(act.actorId, true)}
          verb={
            denied
              ? iAmActor
                ? "claim to hold"
                : "claims to hold"
              : claim
                ? iAmActor
                  ? "claim"
                  : "claims"
                : iAmActor
                  ? "take"
                  : act.type === "foreignAid"
                    ? "asks for"
                    : "plays"
          }
          title={denied ? `No ${ROLES[denied].name}` : undefined}
          rest={denied ? <>to take the {view.alms} coin{view.alms === 1 ? "" : "s"} in the Alms box</> : actPhrase(act, (id) => who(id))}
        >
          {blockStage && act.targetId && (
            <p className="claim-note">
              The claim stands. {who(act.targetId, true)} may still block.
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
                      Block <small>with {ROLES[r].name}</small>
                    </span>
                  </button>
                ))}
                <button className="btn respond-btn allow" disabled={busy} onClick={() => send({ type: "pass" })}>
                  Allow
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
              to block {actorIsMe ? <span className="is-you">your</span> : <>{who(phase.act.actorId)}&apos;s</>} {ACTIONS[phase.act.type].label}
            </>
          }
        >
          {mine ? (
            <>
              <p className="claim-stakes">Call the bluff: whoever is wrong loses a card.</p>
              <div className="respond-row">
                <button className="btn danger respond-btn challenge" disabled={busy} onClick={() => send({ type: "challenge" })}>
                  <svg viewBox="0 0 20 20" className="btn-glyph" aria-hidden="true">
                    <path d="M4 4l12 12M16 4 4 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                  Challenge
                </button>
                <button className="btn respond-btn allow" disabled={busy} onClick={() => send({ type: "pass" })}>
                  Allow block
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
      if (phase.inverted)
        // A Pilfer was called and the actor does hold the Magnate they denied (an honest one is
        // settled at once, so this screen only ever shows a liar choosing what to give up).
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

    case "exchange":
      if (me?.id === phase.act.actorId && phase.options)
        return <ExchangePicker options={phase.options} keepCount={phase.keepCount} send={send} busy={busy} />;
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
            {name(phase.act.actorId)} is consulting the Court <Dots />
          </p>
        </div>
      );

    case "examine": {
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
                  <strong className="pname">{name(target)}</strong>&apos;s {place} is
                </p>
                <p className="claim-role">{ROLES[phase.role].name}</p>
                <p className="claim-rest">
                  Only you see it. Leave it and remember it, or send it back to the Court and have them draw blind.
                </p>
                <p className="examine-pay">
                  <Coin size={13} /> +1 coin either way
                </p>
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
            ) : (
              <>
                {name(asker)} is looking at {name(target)}&apos;s {place}
              </>
            )}{" "}
            <Dots />
          </p>
        </div>
      );
    }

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

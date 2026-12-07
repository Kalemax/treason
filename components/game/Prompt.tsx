"use client";
import type { ReactNode } from "react";
import { PlayingCard, RoleAvatar } from "@/components/cards";
import type { Act } from "@/lib/engine";
import { ACTIONS, ROLES, type ActionType, type Role } from "@/lib/roles";
import type { GameView, PublicPlayer } from "@/lib/view";
import { costOf } from "@/lib/rules";
import { refundIfBlocked, takesSpoils } from "@/lib/variants/shade";
import { ActionPicker, GeneralIcon } from "./ActionPicker";
import { ExchangePicker } from "./ExchangePicker";
import { playerName, roleStyle, type Send } from "./shared";
import { ChallengeBounty } from "./variants/Bounty";
import { pairBlockOf, pairName, pairTitle } from "@/lib/variants/twins";
import { PairMark } from "./variants/Twins";
import { RivalPhasePrompt, rivalActPhrase, rivalStakes } from "./variants/RivalCourt";
import { isRivalCourt, RANSOM_PRICE } from "@/lib/variants/rivalCourt";
import { ConsultWait, DenialChallenge, DeniedMedal, ExaminePrompt, ShowCardPrompt, roseActPhrase, roseStakes } from "./variants/RoseThorn";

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

/** The claimed character, staged: a face-up card for a claim (two for a pair), an icon for a plain action. */
function ClaimArt({ role, action, pair }: { role?: Role; action: ActionType; pair?: boolean }) {
  const denied = ACTIONS[action].denies;
  return (
    <div className={`claim-art${pair ? " is-pair" : ""}`}>
      {role && pair && (
        <span className="claim-twin" aria-hidden="true">
          <PlayingCard role={role} size="md" />
        </span>
      )}
      {role ? (
        <PlayingCard role={role} size="md" />
      ) : denied ? (
        <DeniedMedal role={denied} />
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
  pair,
  action,
  eyebrow,
  actor,
  verb,
  rest,
  modifier,
  roleLabel,
  children,
}: {
  role?: Role;
  /** Twins: two of `role` are claimed. */
  pair?: boolean;
  /** Overrides the claimed character's name (a block names every character it claims). */
  roleLabel?: string;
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
        <ClaimArt role={role} action={action} pair={pair} />
        <div className="claim-text">
          <p className="prompt-eyebrow left">{eyebrow}</p>
          <p className="claim-who">
            <strong>{actor}</strong> {verb}
          </p>
          <p className="claim-role">{roleLabel ?? (role ? (pair ? pairTitle(role) : ROLES[role].name) : ACTIONS[action].label)}</p>
          <p className="claim-rest">{rest}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

/** "Corsair or Envoy". */
function claimNames(roles: Role[]): string {
  const names = roles.map((r) => ROLES[r].name);
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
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
    case "foreignAid":
      return <>2 coins from the Treasury</>;
    case "coup":
      return <>against {who(act.targetId)}</>;
    case "income":
      return <>1 coin</>;
    case "windfall":
      return <>for a Windfall: 5 coins from the Treasury</>;
    case "ambush":
      return <>to ambush {who(act.targetId)}, which cannot be blocked</>;
    case "plunder":
      return <>to plunder up to 4 coins from {who(act.targetId)}</>;
    case "grandExchange":
      return <>for a Grand Exchange: draw 4 from the Court</>;
    default:
      return rivalActPhrase(act, who);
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
  /** Rose & Thorn's Denounce: see ActionPicker. */
  naming?: string | null;
  setNaming?: (id: string | null) => void;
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
          <ActionPicker view={view} me={me} send={send} busy={busy} targeting={targeting} setTargeting={setTargeting} naming={naming} setNaming={setNaming} />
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
      // Twins: a Coup aimed at a player with two cards waits on them alone, to claim Bulwark or not.
      const bulwark = pairBlockOf(view, act.type);
      // The Rival Court: a Coup waiting on its target is a chance to pay a Castellan's Ransom.
      const ransom = act.type === "coup" && isRivalCourt(view);

      let stakes: string | null = null;
      if (mine && you) {
        if (targetIsMe && takesSpoils(view, act.type) && me.cards.filter((c) => !c.revealed).length === 1)
          stakes = "Let it through and you are exiled. The Shade takes your coins.";
        else if (targetIsMe && bulwark) stakes = "Allow it and you lose a card. Claim two Wardens to stop it, but if you are called without them you lose both.";
        else if (targetIsMe && act.type === "ambush") stakes = "Let it through and you lose a card. It cannot be blocked.";
        else if (targetIsMe && act.type === "plunder") stakes = "Let it through and you lose up to 4 coins.";
        else if (targetIsMe && act.type === "assassinate") stakes = "Let it through and you lose a card.";
        else if (targetIsMe && act.type === "steal") stakes = "Let it through and you lose 2 coins.";
        else if (rivalStakes(act, me)) stakes = rivalStakes(act, me);
        else if (!you.canChallenge && you.blockOptions.length) stakes = `Only a ${claimNames(you.blockOptions)} can stop it.`;
        stakes = roseStakes(view, me, act) ?? stakes;
      }
      // Rose & Thorn's Pilfer claims a character is NOT held.
      const denied = ACTIONS[act.type].denies;

      return (
        <ClaimStage
          role={claim}
          pair={ACTIONS[act.type].pair}
          roleLabel={denied ? `No ${ROLES[denied].name}` : undefined}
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
                : act.type === "coup"
                  ? iAmActor
                    ? "launch"
                    : "launches"
                  : iAmActor
                    ? "take"
                    : act.type === "foreignAid"
                      ? "asks for"
                      : "plays"
          }
          rest={roseActPhrase(act, view, who) ?? actPhrase(act, (id) => who(id))}
        >
          {blockStage && act.targetId && !(bulwark && targetIsMe && mine) && (
            <p className="claim-note">
              {bulwark ? (
                <>Nobody can challenge a Coup. {who(act.targetId, true)} may block it by claiming two Wardens.</>
              ) : ransom ? (
                <>
                  {who(act.targetId, true)} {targetIsMe ? "have" : "has"} the coins to pay a ransom.
                </>
              ) : (
                <>The claim stands. {who(act.targetId, true)} may still block.</>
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
                    <ChallengeBounty view={view} />
                  </button>
                )}
                {you.blockOptions.length > 0 && (
                  // One block claims every character that can make it: you never say which you hold.
                  <button
                    className="btn role respond-btn block"
                    style={roleStyle(you.blockOptions[0])}
                    disabled={busy}
                    onClick={() => send({ type: "block" })}
                  >
                    <span className="block-avatars">
                      {you.blockOptions.map((r) => (bulwark ? <PairMark key={r} role={r} size={24} /> : <RoleAvatar key={r} role={r} size={28} />))}
                    </span>
                    <span className="block-text">
                      {ransom ? `Pay ${RANSOM_PRICE} ransom` : "Block"}{" "}
                      <small>
                        {ransom ? "claim" : "as"} {bulwark ? `${pairName(you.blockOptions)} (${bulwark})` : claimNames(you.blockOptions)}
                      </small>
                    </span>
                  </button>
                )}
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
      // Twins: Bulwark claims two Wardens.
      const pairBlock = phase.block.pair ? pairBlockOf(view, phase.act.type) : undefined;
      return (
        <ClaimStage
          role={phase.block.role}
          pair={phase.block.pair}
          roleLabel={phase.block.pair ? undefined : claimNames(phase.block.anyOf ?? [phase.block.role])}
          action={phase.act.type}
          eyebrow={actorIsMe ? "You are blocked" : blockerIsMe ? "Your block" : "Block"}
          modifier="is-block"
          actor={who(phase.block.blockerId, true)}
          verb={blockerIsMe ? "claim" : "claims"}
          rest={
            <>
              {phase.act.type === "coup" && !pairBlock ? <>to ransom {RANSOM_PRICE} coins against </> : <>to block </>}
              {actorIsMe ? <span className="is-you">your</span> : <>{who(phase.act.actorId)}&apos;s</>} {ACTIONS[phase.act.type].label}
              {pairBlock && <span className="claim-tag">{pairBlock}</span>}
            </>
          }
        >
          {mine ? (
            <>
              {actorIsMe && refundIfBlocked(view, phase.act.type) && (
                <p className="claim-stakes">Allow it and your {costOf(view, phase.act.type)} coins come back.</p>
              )}
              <div className="respond-row">
                <button className="btn danger respond-btn challenge" disabled={busy} onClick={() => send({ type: "challenge" })}>
                  <svg viewBox="0 0 20 20" className="btn-glyph" aria-hidden="true">
                    <path d="M4 4l12 12M16 4 4 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                  Challenge
                  <ChallengeBounty view={view} />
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
      if (phase.inverted) return <DenialChallenge view={view} me={me} phase={phase} who={who} />;
      const meDefending = me?.id === phase.defenderId;
      const pair = !!phase.pair;
      const claimed = pair ? pairName(phase.anyOf ?? [phase.claimedRole]) : claimNames(phase.anyOf ?? [phase.claimedRole]);
      // Twins: a pair is proven only by showing both copies.
      const copies = me ? me.cards.map((c, i) => ({ c, i })).filter((x) => !x.c.revealed && x.c.role && (phase.anyOf ?? [phase.claimedRole]).includes(x.c.role)) : [];
      const canProvePair = pair && copies.length >= 2 && copies.every((x) => x.c.role === copies[0].c.role);
      return (
        <div key="challenge" className={`prompt prompt-challenge${meDefending ? " is-me" : ""}`} style={roleStyle(phase.claimedRole)}>
          <p className="challenge-banner">Challenge!</p>
          <p className="challenge-line">
            {who(phase.challengerId, true)} {phase.challengerId === view.youId ? "doubt" : "doubts"}{" "}
            {meDefending ? <span className="is-you">your</span> : <>{who(phase.defenderId)}&apos;s</>}
          </p>
          <p className="challenge-role">
            {(phase.anyOf ?? [phase.claimedRole]).map((r) => (pair ? <PairMark key={r} role={r} size={34} /> : <RoleAvatar key={r} role={r} size={40} />))}
            {pair ? pairTitle(phase.claimedRole) : claimed}
          </p>
          {meDefending && pair ? (
            canProvePair ? (
              <button className="btn primary prove-pair" disabled={busy} onClick={() => send({ type: "reveal", cardIndex: copies[0].i })}>
                Show both {ROLES[copies[0].c.role!].name}s
              </button>
            ) : (
              <p className="pick-below">
                <PointDown />
                <span>
                  No pair to show. <strong>Pick a card to lose.</strong>
                </span>
                <PointDown />
              </p>
            )
          ) : meDefending ? (
            <p className="pick-below">
              <PointDown />
              <span>
                Reveal a card. Show <strong>{claimed}</strong> to win.
              </span>
              <PointDown />
            </p>
          ) : (
            <p className="wait-line">
              {who(phase.defenderId, true)} {phase.defenderId === view.youId ? "reveal" : "is revealing"} {pair ? "both cards, or one to lose" : "a card"} <Dots />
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

    case "antidote":
    case "masquerade":
      return <RivalPhasePrompt view={view} me={me} send={send} busy={busy} />;

    case "exchange":
      if (me?.id === phase.act.actorId && phase.options)
        return <ExchangePicker title={ACTIONS[phase.act.type].label} options={phase.options} keepCount={phase.keepCount} send={send} busy={busy} consult={phase.act.type === "consult"} />;
      if (phase.act.type === "consult") return <ConsultWait view={view} actorId={phase.act.actorId} />;
      return (
        <div key="exchange-other" className="prompt prompt-wait prompt-exchange-other" style={roleStyle("envoy")}>
          <p className="prompt-eyebrow">{ACTIONS[phase.act.type].label}</p>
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

    // Rose & Thorn: the Confessor's Question.
    case "showCard":
      return <ShowCardPrompt view={view} me={me} phase={phase} who={who} />;
    case "examine":
      return <ExaminePrompt view={view} me={me} phase={phase} send={send} busy={busy} />;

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

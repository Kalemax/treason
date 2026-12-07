"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { CardBack, CardFace } from "@/components/cards";
import type { Flash } from "@/lib/engine";
import { ROLES } from "@/lib/roles";
import { play } from "@/lib/sfx";
import type { GameView } from "@/lib/view";
import { pairName } from "@/lib/variants/twins";

/** Who challenged the claim, read from the latest "X challenges Y's Role." log line. */
function challengerOf(view: GameView, defender: string, role: string): string | null {
  if (view.phase.type === "loseInfluence") {
    const id = view.phase.playerId;
    const p = view.players.find((x) => x.id === id);
    if (p) return p.id === view.youId ? "You" : p.name;
  }
  const suffix = ` challenges ${defender}'s ${role}.`;
  for (let i = view.log.length - 1; i >= 0; i--) {
    const t = view.log[i].text;
    if (t.endsWith(suffix)) {
      const name = t.slice(0, -suffix.length);
      const me = view.players.find((p) => p.id === view.youId);
      return me && me.name === name ? "You" : name;
    }
  }
  return null;
}

/**
 * Full-screen moment when a player flips a card to prove a challenged claim, or (Rose & Thorn: a
 * challenged Pilfer that was honest) shows their whole hand to prove there is no Magnate in it.
 */
export function FlashReveal({ flash, view, onClose }: { flash: Flash; view: GameView; onClose: () => void }) {
  const name = view.players.find((p) => p.id === flash.playerId)?.name ?? "?";
  const mine = flash.playerId === view.youId;
  const clean = flash.kind === "clean";
  const roles = clean && flash.roles?.length ? flash.roles : [flash.role];
  const role = ROLES[flash.role];
  // Twins: a proven pair shows both cards.
  const pair = (flash.count ?? 1) > 1;
  const claimed = pair ? pairName(flash.role) : role.name;
  const challenger = challengerOf(view, name, claimed);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    play("reveal");
    btnRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // Play once per reveal; onClose identity may change between renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash.id]);

  const consequence = challenger
    ? `${challenger} ${challenger === "You" ? "lose" : "loses"} the challenge and an influence.`
    : "The challenger loses an influence.";

  return (
    <div
      className="modal-backdrop flash"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${mine ? "You reveal" : `${name} reveals`} ${clean ? roles.map((r) => ROLES[r].name).join(" and ") : claimed}`}
      style={
        (clean
          ? { ["--role"]: ROLES.magnate.color, ["--role-accent"]: ROLES.magnate.accent }
          : { ["--role"]: role.color, ["--role-accent"]: role.accent }) as CSSProperties
      }
    >
      <div className="flash-rays" aria-hidden="true" />
      <div className="flash-burst" aria-hidden="true" />
      <div className="flash-body">
        <p className="flash-eyebrow">{clean ? "No Magnate here" : "The claim holds"}</p>
        {clean ? (
          <div className={`flip-row${roles.length > 1 ? " is-pair" : ""}`}>
            {roles.map((r, i) => (
              <div key={i} className="flip-card" style={{ "--flip-delay": `${i * 0.18}s` } as CSSProperties}>
                <div className="flip-glow" aria-hidden="true" />
                <div className="flip-inner">
                  <div className="flip-face flip-back">
                    <CardBack />
                  </div>
                  <div className="flip-face flip-front">
                    <CardFace role={r} variant={view.variant} />
                  </div>
                </div>
                <div className="flip-sheen" aria-hidden="true" />
              </div>
            ))}
          </div>
        ) : (
          <div className={pair ? "flip-pair" : undefined}>
            {Array.from({ length: pair ? 2 : 1 }, (_, i) => (
              <div key={i} className="flip-card">
                <div className="flip-glow" aria-hidden="true" />
                <div className="flip-inner">
                  <div className="flip-face flip-back">
                    <CardBack />
                  </div>
                  <div className="flip-face flip-front">
                    <CardFace role={flash.role} variant={view.variant} />
                  </div>
                </div>
                <div className="flip-sheen" aria-hidden="true" />
              </div>
            ))}
          </div>
        )}
        {clean ? (
          <h3>
            {mine ? "You show" : `${name} shows`}{" "}
            {roles.map((r, i) => (
              <span key={i}>
                {i > 0 && " and "}
                <span className="flash-role" style={{ color: ROLES[r].accent }}>
                  {ROLES[r].name}
                </span>
              </span>
            ))}
          </h3>
        ) : (
          <h3>
            {mine ? "You reveal" : `${name} reveals`} <span className="flash-role">{claimed}</span>!
          </h3>
        )}
        <p className="flash-consequence">{consequence}</p>
        <p className="flash-aside">
          {clean
            ? `The cards go back to the Court, ${mine ? "you draw" : `${name} draws`} fresh ones, and the Alms box is ${mine ? "yours" : "theirs"}.`
            : pair
            ? `Both ${role.name}s return to the Court and ${mine ? "you draw" : `${name} draws`} two new cards.`
            : `The ${role.name} returns to the Court and ${mine ? "you draw" : `${name} draws`} a new card.`}
        </p>
        <button ref={btnRef} type="button" className="btn ghost tiny flash-continue" onClick={onClose}>
          Continue
        </button>
      </div>
    </div>
  );
}

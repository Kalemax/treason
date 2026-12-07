"use client";
// Screens for the Bounty variant (lib/variants/bounty.ts): the claimed row on each seat and the
// bounty a Challenge can win. Both render nothing outside Bounty games.
import { RoleAvatar } from "@/components/cards";
import { ROLES } from "@/lib/roles";
import { bountyFor, charactersNeeded, type ShownClaim } from "@/lib/variants/bounty";
import type { GameView, PublicPlayer } from "@/lib/view";

const claimLabel = (c: ShownClaim) => `${c.roles.map((r) => ROLES[r].name).join("/")}${c.times > 1 ? ` x${c.times}` : ""}`;

/**
 * The claims a player has made, unchallenged, since their hand last changed: one small medallion
 * per character claimed, with a count when repeated. A block that claimed "Corsair or Envoy" is
 * one claim, shown as the two medallions joined. When no hand of their size could back every
 * claim at once (more characters than face-down cards), at least one was a lie: the row says so.
 */
export function ClaimedRow({ p, size = 20 }: { p: PublicPlayer; size?: number }) {
  const claims = p.claimed ?? [];
  if (!claims.length || !p.alive) return null;
  const live = p.cards.filter((c) => !c.revealed).length;
  const over = charactersNeeded(claims) > live;
  const label = `Has claimed: ${claims.map(claimLabel).join(", ")}${over ? `. That is more characters than ${live === 1 ? "the 1 card" : `the ${live} cards`} held` : ""}`;
  return (
    <span className={`claimed${over ? " is-over" : ""}`} role="img" aria-label={label} title={label}>
      {claims.map((c) => (
        <span key={c.roles.join("/")} className={`claimed-one${c.roles.length > 1 ? " is-any" : ""}`}>
          {c.roles.map((r) => (
            <RoleAvatar key={r} role={r} size={c.roles.length > 1 ? Math.round(size * 0.85) : size} />
          ))}
          {c.times > 1 && <span className="claimed-count">x{c.times}</span>}
        </span>
      ))}
      {over && (
        <span className="claimed-flag" aria-hidden="true">
          !
        </span>
      )}
    </span>
  );
}

/** The bounty a right call wins, on the Challenge button. */
export function ChallengeBounty({ view }: { view: Pick<GameView, "variant"> }) {
  const bounty = bountyFor(view);
  if (!bounty) return null;
  return (
    <span className="challenge-bounty" title={`Win ${bounty} coins if right, lose a card if wrong`}>
      <span aria-hidden="true">+{bounty}</span>
      <span className="challenge-bounty-sr">: win {bounty} coins if right, lose a card if wrong</span>
    </span>
  );
}

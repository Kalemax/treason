import type { CSSProperties } from "react";
import type { Act, Move } from "@/lib/engine";
import { ROLES, type Role } from "@/lib/roles";
import type { GameView } from "@/lib/view";

export type Send = (move: Move) => void;

/** Inline style exposing a character's colours as --role / --role-accent. */
export function roleStyle(r: Role): CSSProperties {
  return { ["--role" as string]: ROLES[r].color, ["--role-accent" as string]: ROLES[r].accent };
}

export function playerName(view: GameView, id?: string | null): string {
  return view.players.find((p) => p.id === id)?.name ?? "?";
}

/** One sentence describing a declared action, e.g. "Ada claims Magnate to take Tax (3 coins)." */
export function describeAct(view: GameView, act: Act): string {
  const actor = playerName(view, act.actorId);
  const t = playerName(view, act.targetId);
  switch (act.type) {
    case "foreignAid":
      return `${actor} is taking Foreign Aid.`;
    case "tax":
      return `${actor} claims Magnate to take Tax (3 coins).`;
    case "assassinate":
      return `${actor} claims Shade to assassinate ${t}.`;
    case "steal":
      return `${actor} claims Corsair to steal from ${t}.`;
    case "exchange":
      return `${actor} claims Envoy to exchange with the Court.`;
    case "coup":
      return `${actor} launches a Coup against ${t}.`;
    case "income":
      return `${actor} takes Income.`;
  }
}

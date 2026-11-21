import type { CSSProperties } from "react";
import type { Move } from "@/lib/engine";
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

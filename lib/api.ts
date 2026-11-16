import { NextResponse } from "next/server";
import { GameError, type Game } from "./engine";
import { NotFoundError } from "./store";

export function playerIdForToken(g: Game, req: Request): string | null {
  const token = req.headers.get("x-player-token");
  if (!token) return null;
  return g.players.find((p) => p.token === token)?.id ?? null;
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

export function errorResponse(e: unknown) {
  if (e instanceof NotFoundError) return NextResponse.json({ error: e.message }, { status: 404 });
  if (e instanceof GameError) return NextResponse.json({ error: e.message }, { status: 400 });
  console.error(e);
  return NextResponse.json({ error: e instanceof Error ? e.message : "Server error" }, { status: 500 });
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O

export function randomCode(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

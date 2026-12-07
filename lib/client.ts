"use client";
import type { Move } from "./engine";
import type { VariantId } from "./variant";
import type { GameView } from "./view";

export interface Seat {
  token: string;
  playerId: string;
}

const key = (code: string) => `treason:${code.toUpperCase()}`;

export function loadSeat(code: string): Seat | null {
  try {
    const raw = localStorage.getItem(key(code));
    return raw ? (JSON.parse(raw) as Seat) : null;
  } catch {
    return null;
  }
}

export function saveSeat(code: string, seat: Seat) {
  try {
    localStorage.setItem(key(code), JSON.stringify(seat));
  } catch {
    /* private mode: the seat only lasts for this tab */
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? `Request failed (${res.status})`), { status: res.status });
  return data as T;
}

export function createGameReq(name: string, variant: VariantId = "base") {
  return call<{ code: string; token: string; playerId: string }>("/api/games", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, variant }),
  });
}

export function joinGameReq(code: string, name: string) {
  return call<{ code: string; token: string; playerId: string }>(`/api/games/${encodeURIComponent(code)}/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

export function clearSeat(code: string) {
  try {
    localStorage.removeItem(key(code));
  } catch {
    /* ignore */
  }
}

export function fetchView(code: string, token: string | undefined, version?: number, inLobby = false) {
  const params = new URLSearchParams();
  if (version) params.set("v", String(version));
  if (inLobby) params.set("lobby", "1");
  const q = params.size ? `?${params}` : "";
  return call<GameView | { unchanged: true }>(`/api/games/${encodeURIComponent(code)}${q}`, {
    headers: token ? { "x-player-token": token } : {},
  });
}

export function sendMove(code: string, token: string, move: Move) {
  return call<GameView>(`/api/games/${encodeURIComponent(code)}/act`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-player-token": token },
    body: JSON.stringify(move),
  });
}

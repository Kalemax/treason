// Plays one whole game over HTTP against a running server, as a person would: one human seat
// making random legal moves, the rest bots. Catches anything the engine tests can't, such as a
// route, the saved-game round trip, or the bot scheduler breaking.
//
//   npm run build && npx next start -p 3111 &
//   npm run smoke -- http://localhost:3111 3      (3 bots; default 2)
//   npm run smoke -- http://localhost:3111 3 twins   (and play that variant)
import type { Move } from "../lib/engine";
import { ACTIONS } from "../lib/roles";
import { pairProof } from "../lib/variants/twins";
import type { GameView } from "../lib/view";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const bots = Number(process.argv[3] ?? 2);
const variant = process.argv[4];

async function call<T>(path: string, token?: string, body?: unknown): Promise<T> {
  const res = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: { ...(body ? { "content-type": "application/json" } : {}), ...(token ? { "x-player-token": token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(`${path}: ${res.status} ${data.error ?? ""}`);
  return data;
}

const any = <T>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

/** A random legal move for the human seat, or null if it isn't theirs to make. */
function myMove(v: GameView): Move | null {
  const me = v.players.find((p) => p.id === v.youId)!;
  const ph = v.phase;
  const firstLive = me.cards.findIndex((c) => !c.revealed);
  switch (ph.type) {
    case "action": {
      if (v.currentPlayerId !== me.id || !v.you?.actions.length) return null;
      // Lean on the pair powers (Twins) so a short game exercises them.
      const pairs = v.you.actions.filter((a) => ACTIONS[a].pair);
      const action = pairs.length && Math.random() < 0.4 ? any(pairs) : any(v.you.actions);
      const foes = v.players.filter((p) => p.alive && p.id !== me.id);
      return { type: "action", action, targetId: any(foes).id };
    }
    case "respondAction":
    case "respondBlock": {
      if (!ph.awaiting.includes(me.id)) return null;
      const options: Move[] = [{ type: "pass" }, { type: "pass" }, { type: "pass" }];
      if (v.you?.canChallenge) options.push({ type: "challenge" });
      if (v.you?.blockOptions.length) options.push({ type: "block" });
      return any(options);
    }
    case "challengeDefense": {
      if (ph.defenderId !== me.id) return null;
      const roles = ph.anyOf ?? [ph.claimedRole];
      // A pair is proven only by holding both copies; then either one may be picked.
      const proof = ph.pair && !pairProof(me.cards, roles).length ? -1 : me.cards.findIndex((c) => !c.revealed && c.role && roles.includes(c.role));
      return { type: "reveal", cardIndex: proof >= 0 ? proof : firstLive };
    }
    case "loseInfluence":
      return ph.playerId === me.id ? { type: "reveal", cardIndex: firstLive } : null;
    case "exchange":
      return ph.act.actorId === me.id ? { type: "exchange", keep: Array.from({ length: ph.keepCount }, (_, i) => i) } : null;
    default:
      return null;
  }
}

async function main() {
  const seat = await call<{ code: string; token: string }>("/api/games", undefined, { name: "Smoke", ...(variant ? { variant } : {}) });
  const act = (move: Move) => call<GameView>(`/api/games/${seat.code}/act`, seat.token, move);
  for (let i = 0; i < bots; i++) await act({ type: "addBot" });
  let v = await act({ type: "start" });
  console.log(`game ${seat.code}: ${v.players.map((p) => p.name).join(", ")}`);

  const deadline = Date.now() + 15 * 60_000;
  let moves = 0;
  let lastLog = 0;
  while (v.phase.type !== "ended") {
    if (Date.now() > deadline) throw new Error(`timed out in phase ${v.phase.type}`);
    for (const e of v.log) if (e.id > lastLog) (console.log(`  ${e.text}`), (lastLog = e.id));
    const move = myMove(v);
    if (move) {
      v = await act(move);
      moves++;
      continue;
    }
    await new Promise((r) => setTimeout(r, 400));
    const next = await call<GameView | { unchanged: true }>(`/api/games/${seat.code}?v=${v.version}`, seat.token);
    if (!("unchanged" in next)) v = next;
  }
  for (const e of v.log) if (e.id > lastLog) console.log(`  ${e.text}`);
  const winner = v.players.find((p) => p.id === (v.phase as { winnerId: string }).winnerId)!;
  const pairLines = v.log.filter((e) => /claims two |claiming two |reveals two |Bulwark/.test(e.text)).length;
  console.log(`finished: ${winner.name} won after ${moves} moves from the human seat (${v.variant}; ${pairLines} pair log lines in the last ${v.log.length})`);
}

main().catch((e) => {
  console.error("SMOKE FAILED:", e.message);
  process.exit(1);
});

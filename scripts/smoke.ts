// Plays one whole game over HTTP against a running server, as a person would: one human seat
// making random legal moves, the rest bots. Catches anything the engine tests can't, such as a
// route, the saved-game round trip, or the bot scheduler breaking.
//
//   npm run build && npx next start -p 3111 &
//   npm run smoke -- http://localhost:3111 3      (3 bots; default 2)
//   npm run smoke -- http://localhost:3111 3 rose-thorn-confessor      (a variant; default base)
import type { Move } from "../lib/engine";
import { courtRoles } from "../lib/rules";
import type { GameView } from "../lib/view";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const bots = Number(process.argv[3] ?? 2);
const variant = process.argv[4];
const phasesSeen = new Set<string>();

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
      const action = any(v.you.actions);
      const foes = v.players.filter((p) => p.alive && p.id !== me.id);
      // Rose & Thorn: only the players outside my house (the server lists them).
      const targets = v.you.targets?.[action] ?? foes.map((p) => p.id);
      const targetId = targets.length ? any(targets) : any(foes).id;
      if (action !== "denounce") return { type: "action", action, targetId };
      const seen = v.you.known?.filter((k) => k.playerId === targetId) ?? [];
      return { type: "action", action, targetId, role: seen.length ? any(seen).role : any(courtRoles(v)) };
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
      const proof = me.cards.findIndex((c) => !c.revealed && c.role && (ph.anyOf ?? [ph.claimedRole]).includes(c.role));
      return { type: "reveal", cardIndex: proof >= 0 ? proof : firstLive };
    }
    case "loseInfluence": {
      if (ph.playerId !== me.id) return null;
      // Denounced and lost the challenge: give up a card other than the named one, if there is one.
      const named = ph.next.kind === "continueAction" && ph.next.act.type === "denounce" && ph.next.act.targetId === me.id ? ph.next.act.role : null;
      const other = me.cards.findIndex((c) => !c.revealed && c.role !== named);
      return { type: "reveal", cardIndex: other >= 0 ? other : firstLive };
    }
    case "exchange":
      return ph.act.actorId === me.id ? { type: "exchange", keep: Array.from({ length: ph.keepCount }, (_, i) => i) } : null;
    case "showCard":
      return ph.act.targetId === me.id ? { type: "show", cardIndex: firstLive } : null;
    case "examine": {
      if (ph.act.actorId !== me.id) return null;
      // Only the Confessor is told what the card is.
      if (!ph.role) throw new Error("the Confessor was not shown the card");
      return { type: "examine", swap: Math.random() < 0.5 };
    }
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
    phasesSeen.add(v.phase.type);
    if (v.phase.type === "examine" && v.phase.act.actorId !== v.youId && v.phase.role) throw new Error("a card the Confessor looked at leaked");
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
  console.log(`finished: ${winner.name} won after ${moves} moves from the human seat`);
  if (variant) console.log(`variant ${v.variant}; phases seen: ${[...phasesSeen].join(", ")}`);
}

main().catch((e) => {
  console.error("SMOKE FAILED:", e.message);
  process.exit(1);
});

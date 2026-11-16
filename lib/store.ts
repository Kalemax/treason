// Game persistence. Uses Upstash Redis when its env vars are present (Vercel), and an
// in-memory map otherwise (local dev). Writes use a compare-and-set on a version key so
// two players acting at the same moment can't overwrite each other.
import { Redis } from "@upstash/redis";
import type { Game } from "./engine";

const TTL_SECONDS = 60 * 60 * 24; // games expire a day after their last move

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

if (!redis && process.env.VERCEL) {
  console.warn("No Redis configured: games will not persist between serverless invocations.");
}

const gameKey = (code: string) => `treason:game:${code}`;
const verKey = (code: string) => `treason:ver:${code}`;

// Local fallback
const mem: Map<string, string> = ((globalThis as { __treasonMem?: Map<string, string> }).__treasonMem ??= new Map());

const CAS_SCRIPT = `
local cur = redis.call('GET', KEYS[2])
if (cur or '0') ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[4])
redis.call('SET', KEYS[2], ARGV[3], 'EX', ARGV[4])
return 1
`;

export async function getVersion(code: string): Promise<number | null> {
  if (!redis) {
    const v = mem.get(verKey(code));
    return v == null ? null : Number(v);
  }
  const v = await redis.get<string | number>(verKey(code));
  return v == null ? null : Number(v);
}

export async function loadGame(code: string): Promise<Game | null> {
  if (!redis) {
    const raw = mem.get(gameKey(code));
    return raw ? (JSON.parse(raw) as Game) : null;
  }
  const raw = await redis.get<Game | string>(gameKey(code));
  if (!raw) return null;
  return typeof raw === "string" ? (JSON.parse(raw) as Game) : raw;
}

/** Saves only if nobody else has written since `expectedVersion`. */
async function casSave(g: Game, expectedVersion: number): Promise<boolean> {
  const json = JSON.stringify(g);
  if (!redis) {
    const cur = mem.get(verKey(g.code)) ?? "0";
    if (cur !== String(expectedVersion)) return false;
    mem.set(gameKey(g.code), json);
    mem.set(verKey(g.code), String(g.version));
    return true;
  }
  const res = await redis.eval(
    CAS_SCRIPT,
    [gameKey(g.code), verKey(g.code)],
    [String(expectedVersion), json, String(g.version), String(TTL_SECONDS)],
  );
  return Number(res) === 1;
}

/** Creates a brand-new game; returns false if the code is already in use. */
export async function createGameRecord(g: Game): Promise<boolean> {
  if ((await getVersion(g.code)) != null) return false;
  g.version = 1;
  return casSave(g, 0);
}

/** Load → mutate → save, retrying if another request wrote in between. */
export async function mutateGame<T>(code: string, fn: (g: Game) => T): Promise<{ game: Game; result: T }> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const g = await loadGame(code);
    if (!g) throw new NotFoundError();
    const expected = g.version;
    const result = fn(g);
    g.version = expected + 1;
    if (await casSave(g, expected)) return { game: g, result };
    await new Promise((r) => setTimeout(r, 30 + Math.random() * 70));
  }
  throw new Error("The game is busy, try again");
}

// Lobby presence: last poll time per player token, kept apart from the game record so
// polling never contends with real moves.
const seenKey = (code: string) => `treason:seen:${code}`;

export async function touchPresence(code: string, token: string): Promise<Record<string, number>> {
  const now = Date.now();
  if (!redis) {
    const all = JSON.parse(mem.get(seenKey(code)) ?? "{}") as Record<string, number>;
    all[token] = now;
    mem.set(seenKey(code), JSON.stringify(all));
    return all;
  }
  const p = redis.pipeline();
  p.hset(seenKey(code), { [token]: now });
  p.expire(seenKey(code), TTL_SECONDS);
  p.hgetall<Record<string, number>>(seenKey(code));
  const [, , all] = (await p.exec()) as [unknown, unknown, Record<string, number | string> | null];
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(all ?? {})) out[k] = Number(v);
  return out;
}

export class NotFoundError extends Error {
  constructor() {
    super("Game not found");
  }
}

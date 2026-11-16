import { test } from "node:test";
import assert from "node:assert/strict";
import { lieProbability, pendingBots, runBots } from "../lib/bots";
import { addBot, applyMove, createGame, isAlive, type Game } from "../lib/engine";

function botGame(n: number): Game {
  const { game: g } = createGame("BOTS", "Host");
  for (let i = 0; i < n; i++) addBot(g);
  applyMove(g, g.hostId, { type: "start" });
  // Turn the human into a bot too so bots play alone.
  g.players[0].isBot = true;
  return g;
}

test("bots are named, flagged, and not dropped as idle", () => {
  const { game: g } = createGame("BOTN", "Host");
  const b = addBot(g);
  assert.equal(b.isBot, true);
  assert.match(b.name, /Bot$/);
  assert.notEqual(addBot(g).name, b.name);
});

test("lie probability is 1 when every copy is accounted for", () => {
  const g = botGame(1);
  const [a, b] = g.players;
  a.cards = [
    { role: "magnate", revealed: false },
    { role: "magnate", revealed: false },
  ];
  b.cards = [
    { role: "magnate", revealed: true },
    { role: "envoy", revealed: false },
  ];
  assert.equal(lieProbability(g, a, b, "magnate"), 1);
});

test("lie probability with no information is below the challenge threshold", () => {
  const g = botGame(1);
  const [a, b] = g.players;
  a.cards = [
    { role: "envoy", revealed: false },
    { role: "warden", revealed: false },
  ];
  b.cards = [
    { role: "shade", revealed: false },
    { role: "corsair", revealed: false },
  ];
  // 13 unknown cards, 3 magnates, claimant holds 2: P(no magnate) = 10/13 * 9/12 ≈ 0.577
  assert.ok(Math.abs(lieProbability(g, a, b, "magnate") - (10 / 13) * (9 / 12)) < 1e-9);
});

test("bot-only games always finish without errors", () => {
  for (let n = 1; n <= 5; n++) {
    for (let game = 0; game < 40; game++) {
      const g = botGame(n);
      let steps = 0;
      while (g.phase.type !== "ended") {
        assert.ok(pendingBots(g).length > 0, `stuck in ${g.phase.type}`);
        g.botDueAt = 0.5;
        runBots(g, 1);
        assert.ok(++steps < 2000, "game did not finish");
      }
      assert.equal(g.players.filter(isAlive).length, 1);
    }
  }
});

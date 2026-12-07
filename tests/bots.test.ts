import { test } from "node:test";
import assert from "node:assert/strict";
import { challengeRisk, chooseMove, holdChance, lieProbability, pendingBots, runBots, suspicion } from "../lib/bots";
import { dossierOf } from "../lib/dossier";
import { addBot, applyMove, createGame, isAlive, type Game, type Player } from "../lib/engine";
import { ACTIONS, type Role } from "../lib/roles";
import { viewFor } from "../lib/view";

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

test("lie probability with no information is plain card counting", () => {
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

// ---------------------------------------------------------------- judgement

function give(p: Player, a: Role, b: Role) {
  p.cards = [
    { role: a, revealed: false },
    { role: b, revealed: false },
  ];
}

const has = (p: Player, r: Role) => p.cards.some((c) => !c.revealed && c.role === r);

/** A 3-player game where P0 (to move) and the others are all bots with a neutral temperament. */
function table(): { g: Game; ps: Player[] } {
  const { game: g } = createGame("READ", "P0");
  addBot(g);
  addBot(g);
  g.lastWinnerId = g.players[0].id;
  applyMove(g, g.hostId, { type: "start" });
  for (const p of g.players) (p.isBot = true), (p.persona = { nerve: 0, doubt: 0 });
  return { g, ps: g.players };
}

test("a bot that can see every copy always calls the bluff", () => {
  for (let i = 0; i < 50; i++) {
    const { g, ps } = table();
    give(ps[0], "warden", "envoy");
    give(ps[1], "magnate", "magnate");
    give(ps[2], "magnate", "shade");
    ps[2].cards[0].revealed = true;
    applyMove(g, ps[0].id, { type: "action", action: "tax" });
    assert.deepEqual(chooseMove(g, ps[1]), { type: "challenge" });
  }
});

test("a bot never claims a character whose copies are all face up", () => {
  for (let i = 0; i < 200; i++) {
    const { g, ps } = table();
    give(ps[0], "warden", "envoy");
    give(ps[1], "magnate", "magnate");
    give(ps[2], "magnate", "shade");
    for (const c of [...ps[1].cards, ps[2].cards[0]]) c.revealed = true;
    const move = chooseMove(g, ps[0]);
    assert.ok(!(move.type === "action" && move.action === "tax"));
  }
});

test("unchallenged claims build a story; being caught destroys it", () => {
  const { g, ps } = table();
  give(ps[0], "warden", "envoy");
  give(ps[1], "shade", "corsair");
  give(ps[2], "corsair", "envoy");
  const fresh = suspicion(g, ps[1], ps[0], "magnate", 1.6);
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "pass" });
  applyMove(g, ps[2].id, { type: "pass" });
  assert.equal(dossierOf(g, ps[0].id).stood.magnate, 1);
  assert.ok(suspicion(g, ps[1], ps[0], "magnate", 1.6) < fresh, "a repeated claim is more believable");
  assert.ok(holdChance(g, ps[1], ps[0], "magnate") > 1 - lieProbability(g, ps[1], ps[0], "magnate"));

  // Round the table and back to P0, who is now called on it.
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  const d = dossierOf(g, ps[0].id);
  assert.equal(d.caught, 1);
  assert.equal(dossierOf(g, ps[1].id).challenged, 1);
  assert.ok(suspicion(g, ps[2], ps[0], "magnate", 1.6) > 0.9, "a caught liar isn't believed again");
  assert.ok(challengeRisk(g, ps[0], "magnate") > challengeRisk(g, ps[0], "corsair"));
});

test("taking an assassination without blocking tells the table there is no Warden", () => {
  const { g, ps } = table();
  give(ps[0], "shade", "envoy");
  give(ps[1], "magnate", "corsair");
  ps[0].coins = 3;
  const before = holdChance(g, ps[2], ps[1], "warden");
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "pass" });
  applyMove(g, ps[1].id, { type: "pass" });
  assert.ok(holdChance(g, ps[2], ps[1], "warden") < before / 2);
});

test("nothing the bots track reaches a client", () => {
  const { g, ps } = table();
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "pass" });
  applyMove(g, ps[2].id, { type: "pass" });
  const sent = JSON.stringify(viewFor(g, ps[1].id));
  assert.ok(!sent.includes("dossier") && !sent.includes("persona") && !sent.includes("lean"));
});

test("bots bluff, and they call bluffs more than they call the truth", () => {
  let claims = 0;
  let bluffs = 0;
  const called = { bluff: [0, 0], truth: [0, 0] }; // [times called, claims]
  for (let i = 0; i < 300; i++) {
    const g = botGame(3);
    let open: "bluff" | "truth" | null = null;
    let steps = 0;
    while (g.phase.type !== "ended" && ++steps < 2000) {
      const bot = pendingBots(g)[0];
      const move = chooseMove(g, bot);
      if (move.type === "action") {
        const claim = ACTIONS[move.action].claim;
        open = claim ? (has(bot, claim) ? "truth" : "bluff") : null;
        if (open) (claims++, called[open][1]++);
        if (open === "bluff") bluffs++;
      } else if (move.type === "block") {
        open = null;
      } else if (move.type === "challenge" && open) {
        called[open][0]++;
        open = null;
      }
      applyMove(g, bot.id, move);
    }
  }
  const share = bluffs / claims;
  assert.ok(share > 0.12 && share < 0.55, `bluff share ${share.toFixed(2)}`);
  const onBluff = called.bluff[0] / called.bluff[1];
  const onTruth = called.truth[0] / called.truth[1];
  assert.ok(onBluff > onTruth, `called ${onBluff.toFixed(2)} of bluffs, ${onTruth.toFixed(2)} of honest claims`);
  assert.ok(onBluff < 0.7, "a bluff has a real chance of working");
  assert.ok(onTruth > 0.01 && onTruth < 0.3, "the truth gets called now and then, not often");
});

// ---------------------------------------------------------------- pace and multi-character blocks

test("bots pause long enough for people to follow, longest on a claim", async () => {
  const { scheduleBots, BOT_DELAY_MS } = await import("../lib/bots");
  const g = botGame(2);
  scheduleBots(g, 0);
  assert.ok((g.botDueAt ?? 0) >= 2000, "a bot's turn waits at least 2s");
  assert.ok((BOT_DELAY_MS.respondAction ?? 0) >= (BOT_DELAY_MS.action ?? 0));
});

test("a 'Corsair or Envoy' block is a lie only if the blocker holds neither", () => {
  const g = botGame(1);
  const [a, b] = g.players;
  give(a, "magnate", "magnate");
  give(b, "shade", "warden");
  const either = lieProbability(g, a, b, ["corsair", "envoy"]);
  const one = lieProbability(g, a, b, "corsair");
  assert.ok(either < one, "two characters are harder to lack than one");
  // 13 unknown, 6 corsairs/envoys, 2 cards: P(neither) = 7/13 * 6/12.
  assert.ok(Math.abs(either - (7 / 13) * (6 / 12)) < 1e-9);
});

test("a bot proves a block with whichever of its characters it holds", () => {
  const g = botGame(2);
  const [a, b] = g.players;
  g.currentPlayerId = a.id;
  give(b, "envoy", "magnate");
  applyMove(g, a.id, { type: "action", action: "steal", targetId: b.id });
  applyMove(g, g.players[2].id, { type: "pass" });
  applyMove(g, b.id, { type: "block" });
  applyMove(g, a.id, { type: "challenge" });
  assert.deepEqual(chooseMove(g, b), { type: "reveal", cardIndex: 0 });
});

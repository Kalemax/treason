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

// ---------------------------------------------------------------- Sealed Coups

/**
 * The gridlock the seal rule must never cause: no Shade anywhere, so nobody can truly
 * Assassinate, and Coups mostly cost 10. Games must still end, because whoever reaches 10 coins
 * has to Coup. Run with no seals and with one each.
 */
test("bot-only games with every Shade removed from the deck still end", () => {
  const others: Role[] = ["magnate", "corsair", "envoy", "warden"];
  let games = 0;
  for (const seals of [0, 1]) {
    for (let n = 1; n <= 5; n++) {
      for (let i = 0; i < 30; i++) {
        const g = botGame(n);
        // Replace each Shade, in hands and in the Court, with another character.
        let k = 0;
        for (const p of g.players) {
          p.seals = seals;
          for (const c of p.cards) if (c.role === "shade") c.role = others[k++ % others.length];
        }
        g.deck = g.deck.map((r) => (r === "shade" ? others[k++ % others.length] : r));
        assert.ok(![...g.deck, ...g.players.flatMap((p) => p.cards.map((c) => c.role))].includes("shade"));
        let steps = 0;
        while (g.phase.type !== "ended") {
          assert.ok(pendingBots(g).length > 0, `stuck in ${g.phase.type}`);
          g.botDueAt = 0.5;
          runBots(g, 1);
          assert.ok(++steps < 3000, `game did not finish (${n + 1} players, ${seals} seals)`);
        }
        assert.equal(g.players.filter(isAlive).length, 1);
        games++;
      }
    }
  }
  assert.equal(games, 300);
});

test("a bot with 7-9 coins and no seal never tries to Coup, and still moves", () => {
  for (let i = 0; i < 200; i++) {
    const { g, ps } = table();
    ps[0].coins = 7 + (i % 3);
    ps[0].seals = 0;
    const move = chooseMove(g, ps[0]);
    assert.ok(move.type === "action" && move.action !== "coup", JSON.stringify(move));
    applyMove(g, ps[0].id, move); // and it is legal
  }
});

test("a bot spends its seal on the dangerous rival rather than the weak one", () => {
  const at = { rich: 0, poor: 0 };
  for (let i = 0; i < 400; i++) {
    const { g, ps } = table();
    give(ps[0], "envoy", "warden");
    ps[0].coins = 7;
    ps[0].seals = 1;
    ps[1].coins = 9; // can Coup next turn
    ps[2].coins = 0;
    ps[1].seals = ps[2].seals = 1;
    const move = chooseMove(g, ps[0]);
    if (move.type === "action" && move.action === "coup") at[move.targetId === ps[1].id ? "rich" : "poor"]++;
  }
  assert.ok(at.rich > 2 * at.poor, `coups at the rich rival ${at.rich}, at the poor one ${at.poor}`);
});

test("once its seal is gone a bot with a Shade turns to Assassination", () => {
  const assassinations = { sealed: 0, unsealed: 0 };
  for (const which of ["sealed", "unsealed"] as const) {
    for (let i = 0; i < 300; i++) {
      const { g, ps } = table();
      give(ps[0], "shade", "envoy");
      ps[0].coins = 8;
      ps[0].seals = which === "sealed" ? 1 : 0;
      const move = chooseMove(g, ps[0]);
      if (move.type === "action" && move.action === "assassinate") assassinations[which]++;
    }
  }
  assert.ok(
    assassinations.unsealed > assassinations.sealed,
    `assassinations with a seal ${assassinations.sealed}, without ${assassinations.unsealed}`,
  );
});

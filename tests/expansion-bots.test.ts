// Bots in Rose & Thorn: private memory, the house rule, Pilfer and the Confessor.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseMove, denialSuspicion, knownCards, lieProbability, pendingBots, suspicion } from "../lib/bots";
import { dossierOf } from "../lib/dossier";
import { addBot, applyMove, canTarget, createGame, getPlayer, type Game, type Player } from "../lib/engine";
import { ACTIONS, type Role } from "../lib/roles";
import { viewFor } from "../lib/view";

function give(p: Player, a: Role, b: Role) {
  p.cards = [
    { role: a, revealed: false },
    { role: b, revealed: false },
  ];
}

/** P0 to move; everyone a bot with a neutral temperament. Houses: rose, thorn, rose, ... */
function table(n = 3): { g: Game; ps: Player[] } {
  const { game: g } = createGame("READ", "P0");
  for (let i = 1; i < n; i++) addBot(g);
  g.lastWinnerId = g.players[0].id;
  applyMove(g, g.hostId, { type: "start" });
  for (const p of g.players) (p.isBot = true), (p.persona = { nerve: 0, doubt: 0 });
  return { g, ps: g.players };
}

function botGame(n: number): Game {
  const { game: g } = createGame("BOTS", "Host");
  for (let i = 1; i < n; i++) addBot(g);
  applyMove(g, g.hostId, { type: "start" });
  g.players[0].isBot = true;
  return g;
}

test("a bot that has seen your Shade believes your Shade and doubts your Magnate more", () => {
  const { g, ps } = table();
  give(ps[0], "warden", "corsair");
  give(ps[1], "shade", "confessor");
  give(ps[2], "warden", "corsair");
  const shadeBefore = suspicion(g, ps[0], ps[1], "shade", 2);
  const magnateBefore = suspicion(g, ps[0], ps[1], "magnate", 1.6);
  g.botNotes = { [ps[0].id]: { [ps[1].id]: { cardIndex: 0, role: "shade" } } };
  assert.deepEqual(knownCards(g, ps[0], ps[1]), ["shade"]);
  assert.equal(lieProbability(g, ps[0], ps[1], "shade"), 0);
  assert.ok(suspicion(g, ps[0], ps[1], "shade", 2) < 0.01 && suspicion(g, ps[0], ps[1], "shade", 2) < shadeBefore);
  assert.ok(suspicion(g, ps[0], ps[1], "magnate", 1.6) > magnateBefore);
  // Only the bot that looked knows: P2's read is unchanged.
  assert.deepEqual(knownCards(g, ps[2], ps[1]), []);
  assert.equal(suspicion(g, ps[2], ps[1], "shade", 2), suspicion(g, ps[2], ps[1], "shade", 2));
});

test("a bot that has seen your Magnate always calls your Pilfer", () => {
  for (let i = 0; i < 30; i++) {
    const { g, ps } = table();
    give(ps[0], "magnate", "corsair");
    g.alms = 3;
    g.botNotes = { [ps[1].id]: { [ps[0].id]: { cardIndex: 0, role: "magnate" } } };
    applyMove(g, ps[0].id, { type: "action", action: "pilfer" });
    assert.deepEqual(chooseMove(g, ps[1]), { type: "challenge" });
  }
});

test("a Pilfer by someone who has been collecting Tax is doubted", () => {
  const { g, ps } = table();
  give(ps[0], "warden", "corsair");
  const fresh = denialSuspicion(g, ps[0], ps[1], "magnate", 1.2);
  dossierOf(g, ps[1].id).lean.magnate = 1.1;
  dossierOf(g, ps[1].id).stood.magnate = 2;
  assert.ok(denialSuspicion(g, ps[0], ps[1], "magnate", 1.2) > fresh * 1.8);
  // Every Magnate face up: the denial is certainly true.
  ps[2].cards = [
    { role: "magnate", revealed: true },
    { role: "magnate", revealed: true },
  ];
  give(ps[0], "magnate", "corsair");
  ps[0].cards[0].revealed = true;
  assert.ok(denialSuspicion(g, ps[0], ps[1], "magnate", 1.2) < 0.01);
});

test("Questioned, a bot shows the weaker card or the one it has already claimed", () => {
  for (let i = 0; i < 40; i++) {
    const { g, ps } = table();
    give(ps[1], "magnate", "confessor");
    g.currentPlayerId = ps[0].id;
    g.phase = { type: "showCard", act: { type: "question", actorId: ps[0].id, targetId: ps[1].id } };
    assert.deepEqual(chooseMove(g, ps[1]), { type: "show", cardIndex: 1 });
    // The Magnate is the story already told: showing it gives nothing new away.
    dossierOf(g, ps[1].id).stood.magnate = 2;
    give(ps[1], "magnate", "shade");
    assert.deepEqual(chooseMove(g, ps[1]), { type: "show", cardIndex: 0 });
  }
});

test("examining, a bot mostly swaps away a Magnate and leaves a Confessor", () => {
  let swapStrong = 0;
  let swapWeak = 0;
  for (let i = 0; i < 200; i++) {
    const { g, ps } = table();
    // (Holding no Corsair, so a Confessor blocks nothing of mine.)
    give(ps[0], "shade", "magnate");
    const act = { type: "question" as const, actorId: ps[0].id, targetId: ps[1].id };
    g.phase = { type: "examine", act, cardIndex: 0, role: "magnate" };
    if ((chooseMove(g, ps[0]) as { swap: boolean }).swap) swapStrong++;
    g.phase = { type: "examine", act, cardIndex: 0, role: "confessor" };
    if ((chooseMove(g, ps[0]) as { swap: boolean }).swap) swapWeak++;
  }
  assert.ok(swapStrong > 150, `swapped a Magnate ${swapStrong}/200`);
  assert.ok(swapWeak < 60, `swapped a Confessor ${swapWeak}/200`);
});

test("bots only ever aim at legal targets, and bot games finish", () => {
  for (const n of [2, 3, 4, 5, 6]) {
    for (let i = 0; i < 40; i++) {
      const g = botGame(n);
      let steps = 0;
      while (g.phase.type !== "ended") {
        const bot = pendingBots(g)[0];
        assert.ok(bot, `stuck in ${g.phase.type}`);
        const move = chooseMove(g, bot);
        if (move.type === "action" && ACTIONS[move.action].hostile) {
          assert.ok(canTarget(g, bot, getPlayer(g, move.targetId)), `${move.action} at own house`);
        }
        applyMove(g, bot.id, move); // throws on anything illegal
        assert.ok(++steps < 3000, "game did not finish");
      }
    }
  }
});

test("conversions stay rare: no bot pays to change houses more than three times a game", () => {
  let conversions = 0;
  let games = 0;
  for (let i = 0; i < 120; i++) {
    const g = botGame(4 + (i % 3));
    while (g.phase.type !== "ended") {
      const bot = pendingBots(g)[0];
      const move = chooseMove(g, bot);
      if (move.type === "action" && (move.action === "defect" || move.action === "sway")) conversions++;
      applyMove(g, bot.id, move);
    }
    for (const p of g.players) assert.ok((dossierOf(g, p.id).conversions ?? 0) <= 3);
    games++;
  }
  assert.ok(conversions / games < 2.5, `${(conversions / games).toFixed(2)} conversions per game`);
});

test("nothing a bot privately saw reaches any client", () => {
  for (let i = 0; i < 60; i++) {
    const g = botGame(4);
    while (g.phase.type !== "ended") {
      const bot = pendingBots(g)[0];
      applyMove(g, bot.id, chooseMove(g, bot));
      for (const p of g.players) {
        const v = viewFor(g, p.id);
        const sent = JSON.stringify(v);
        assert.ok(!sent.includes("botNotes") && !sent.includes("dossier") && !sent.includes("persona"));
        if (g.phase.type === "examine" && g.phase.act.actorId !== p.id) assert.ok(v.phase.type === "examine" && !("role" in v.phase));
      }
    }
  }
});

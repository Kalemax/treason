// Bots in Rose & Thorn: private memory, the house rule, Pilfer, and the Confessor's Question and Denounce.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseMove, denialSuspicion, knownCards, lieProbability, pendingBots, suspicion } from "../lib/bots";
import { dossierOf } from "../lib/dossier";
import { addBot, applyMove, canTarget, createGame, getPlayer, notesOn, type Game, type Player } from "../lib/engine";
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
  g.notes = { [ps[0].id]: { [ps[1].id]: [{ cardIndex: 0, role: "shade" }] } };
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
    g.notes = { [ps[1].id]: { [ps[0].id]: [{ cardIndex: 0, role: "magnate" }] } };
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

test("with a card seen and the coins to pay, a bot Denounces that very card", () => {
  let denounced = 0;
  for (let i = 0; i < 100; i++) {
    const { g, ps } = table();
    give(ps[0], "confessor", "warden");
    give(ps[1], "shade", "corsair");
    ps[0].coins = 6;
    g.notes = { [ps[0].id]: { [ps[1].id]: [{ cardIndex: 0, role: "shade" }] } };
    const m = chooseMove(g, ps[0]);
    if (m.type === "action" && m.action === "denounce") {
      denounced++;
      assert.equal(m.targetId, ps[1].id);
      assert.equal(m.role, "shade");
    }
  }
  assert.ok(denounced > 50, `denounced the seen Shade ${denounced}/100`);
});

test("a bot on a read names the character the table thinks the target holds", () => {
  const named: Record<string, number> = {};
  for (let i = 0; i < 100; i++) {
    const { g, ps } = table();
    give(ps[0], "confessor", "warden");
    ps[0].coins = 6;
    dossierOf(g, ps[1].id).lean.magnate = 1.8;
    dossierOf(g, ps[1].id).stood.magnate = 3;
    const m = chooseMove(g, ps[0]);
    if (m.type === "action" && m.action === "denounce") named[m.role!] = (named[m.role!] ?? 0) + 1;
  }
  const total = Object.values(named).reduce((a, b) => a + b, 0);
  assert.ok(total > 0, "it Denounces a player who keeps collecting Tax");
  assert.equal(Object.keys(named).join(), "magnate");
});

test("Denounced on its last card and it would hit, a bot calls the Confessor more often than when it would miss", () => {
  let callHit = 0;
  let callMiss = 0;
  for (let i = 0; i < 200; i++) {
    const { g, ps } = table();
    ps[1].cards = [
      { role: "warden", revealed: true },
      { role: "magnate", revealed: false },
    ];
    give(ps[0], "confessor", "warden");
    ps[0].coins = 5;
    applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "magnate" });
    if (chooseMove(g, ps[1]).type === "challenge") callHit++;
    g.phase = { type: "respondAction", act: { type: "denounce", actorId: ps[0].id, targetId: ps[1].id, role: "shade" }, awaiting: [ps[1].id, ps[2].id], challengeAllowed: true };
    if (chooseMove(g, ps[1]).type === "challenge") callMiss++;
  }
  assert.ok(callHit > callMiss * 2 && callHit > 60, `called a hit ${callHit}/200, a miss ${callMiss}/200`);
});

test("a bot whose card was seen by a rival with coins Consults more", () => {
  let plain = 0;
  let read = 0;
  for (let i = 0; i < 300; i++) {
    const { g, ps } = table();
    give(ps[0], "confessor", "magnate");
    ps[1].coins = 6;
    let m = chooseMove(g, ps[0]);
    if (m.type === "action" && m.action === "consult") plain++;
    g.notes = { [ps[1].id]: { [ps[0].id]: [{ cardIndex: 1, role: "magnate" }] } };
    m = chooseMove(g, ps[0]);
    if (m.type === "action" && m.action === "consult") read++;
  }
  assert.ok(read > plain * 2, `consulted ${read}/300 when read, ${plain}/300 when not`);
});

test("examining without the coins to Denounce, a bot mostly swaps away a Magnate and leaves a Confessor", () => {
  let swapStrong = 0;
  let swapWeak = 0;
  for (let i = 0; i < 200; i++) {
    const { g, ps } = table();
    // (Holding no Corsair, so a Confessor blocks nothing of mine.)
    give(ps[0], "shade", "magnate");
    ps[0].coins = 0;
    const act = { type: "question" as const, actorId: ps[0].id, targetId: ps[1].id };
    g.phase = { type: "examine", act, cardIndex: 0, role: "magnate" };
    if ((chooseMove(g, ps[0]) as { swap: boolean }).swap) swapStrong++;
    g.phase = { type: "examine", act, cardIndex: 0, role: "confessor" };
    if ((chooseMove(g, ps[0]) as { swap: boolean }).swap) swapWeak++;
  }
  assert.ok(swapStrong > 150, `swapped a Magnate ${swapStrong}/200`);
  assert.ok(swapWeak < 60, `swapped a Confessor ${swapWeak}/200`);
});

test("examining with a Denounce in reach, a bot leaves the Magnate it means to Denounce", () => {
  let leave = 0;
  for (let i = 0; i < 200; i++) {
    const { g, ps } = table();
    give(ps[0], "shade", "confessor");
    ps[0].coins = 5;
    g.phase = { type: "examine", act: { type: "question", actorId: ps[0].id, targetId: ps[1].id }, cardIndex: 0, role: "magnate" };
    if (!(chooseMove(g, ps[0]) as { swap: boolean }).swap) leave++;
  }
  assert.ok(leave > 140, `left the Magnate ${leave}/200`);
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
        assert.ok(!sent.includes("notes") && !sent.includes("dossier") && !sent.includes("persona"));
        // Each player's view carries exactly their own unchanged notes, and nobody else's.
        // (At the end every hand is face up anyway, so the list is dropped.)
        const own: { playerId: string; cardIndex: number; role: string }[] = (g.phase.type as string) === "ended" ? [] : g.players.filter((q) => q.id !== p.id).flatMap((q) => notesOn(g, p.id, q.id).map((n) => ({ playerId: q.id, ...n })));
        assert.deepEqual(v.you?.known ?? [], own);
        for (const k of v.you?.known ?? []) assert.equal(getPlayer(g, k.playerId).cards[k.cardIndex].role, k.role);
        if (g.phase.type === "examine" && g.phase.act.actorId !== p.id) assert.ok(v.phase.type === "examine" && !("role" in v.phase));
      }
    }
  }
});

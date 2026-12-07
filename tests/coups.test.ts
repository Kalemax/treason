// Sealed Coups and Costly Coups (lib/variants/coups.ts): Coup seals, the 7/10 Coup price, and
// how the bots play it. The base game must be untouched.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseMove, pendingBots, runBots } from "../lib/bots";
import { addBot, applyMove, availableActions, createGame, isAlive, joinGame, type Game, type Player } from "../lib/engine";
import type { Role } from "../lib/roles";
import { costOf } from "../lib/rules";
import type { VariantId } from "../lib/variant";
import { coupEffect, coupEntry, sealsDealt } from "../lib/variants/coups";
import { viewFor } from "../lib/view";

function setup(n: number, variant: VariantId = "sealed-coups"): { g: Game; ps: Player[] } {
  const { game: g } = createGame("TEST", "P0", variant);
  for (let i = 1; i < n; i++) joinGame(g, `P${i}`);
  g.lastWinnerId = g.players[0].id; // P0 starts
  applyMove(g, g.players[0].id, { type: "start" });
  return { g, ps: g.players };
}

function give(p: Player, a: Role, b: Role) {
  p.cards = [
    { role: a, revealed: false },
    { role: b, revealed: false },
  ];
}

function botGame(n: number, variant: VariantId): Game {
  const { game: g } = createGame("BOTS", "Host", variant);
  for (let i = 0; i < n; i++) addBot(g);
  applyMove(g, g.hostId, { type: "start" });
  g.players[0].isBot = true;
  return g;
}

/** Three bots of even temper, P0 to move. */
function table(variant: VariantId = "sealed-coups"): { g: Game; ps: Player[] } {
  const { game: g } = createGame("READ", "P0", variant);
  addBot(g);
  addBot(g);
  g.lastWinnerId = g.players[0].id;
  applyMove(g, g.hostId, { type: "start" });
  for (const p of g.players) (p.isBot = true), (p.persona = { nerve: 0, doubt: 0 });
  return { g, ps: g.players };
}

/** Plays a bot-only game to the end; fails if it stalls. */
function finish(g: Game, what: string) {
  let steps = 0;
  while (g.phase.type !== "ended") {
    assert.ok(pendingBots(g).length > 0, `stuck in ${g.phase.type} (${what})`);
    g.botDueAt = 0.5;
    runBots(g, 1);
    assert.ok(++steps < 3000, `game did not finish (${what})`);
  }
  assert.equal(g.players.filter(isAlive).length, 1);
}

// ---------------------------------------------------------------- engine

test("Sealed Coups: 10 coins forces a coup; it costs 7 with a seal, 10 without", () => {
  // With a seal: pays 7, the seal breaks.
  const sealed = setup(3);
  sealed.ps[0].coins = 10;
  sealed.ps[0].seals = 1;
  assert.throws(() => applyMove(sealed.g, sealed.ps[0].id, { type: "action", action: "income" }));
  applyMove(sealed.g, sealed.ps[0].id, { type: "action", action: "coup", targetId: sealed.ps[1].id });
  assert.equal(sealed.ps[0].coins, 3);
  assert.equal(sealed.ps[0].seals, 0);
  assert.equal(sealed.g.phase.type, "loseInfluence");
  assert.match(sealed.g.log.at(-1)!.text, /^P0 breaks their seal, pays 7 and launches a Coup against P1\.$/);

  // Without a seal: the forced Coup costs all 10.
  const open = setup(3);
  open.ps[0].coins = 10;
  open.ps[0].seals = 0;
  assert.deepEqual(availableActions(open.g, open.ps[0]), ["coup"]);
  applyMove(open.g, open.ps[0].id, { type: "action", action: "coup", targetId: open.ps[1].id });
  assert.equal(open.ps[0].coins, 0);
  assert.equal(open.ps[0].seals, 0);
  assert.equal(open.g.phase.type, "loseInfluence");
  assert.match(open.g.log.at(-1)!.text, /^P0 pays 10 and launches a Coup against P1\.$/);
});

test("Sealed Coups: with 7-9 coins and no seal there is no Coup yet; with a seal there is", () => {
  for (const coins of [7, 8, 9]) {
    const { g, ps } = setup(3);
    ps[0].coins = coins;
    ps[0].seals = 0;
    assert.ok(!availableActions(g, ps[0]).includes("coup"));
    assert.ok(availableActions(g, ps[0]).includes("income"));
    assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id }), /costs you 10/);
    assert.equal(ps[0].coins, coins, "nothing is paid for a refused Coup");
    ps[0].seals = 1;
    assert.ok(availableActions(g, ps[0]).includes("coup"));
  }
});

test("Sealed Coups: seals are dealt at the start, spent one at a time, and dealt again on rematch", () => {
  const { g, ps } = setup(2);
  for (const p of ps) assert.equal(p.seals, 1);
  // Two seals: two Coups at 7, then the price goes up to 10. P1 gets four cards to absorb them.
  ps[0].seals = 2;
  give(ps[1], "magnate", "envoy");
  ps[1].cards.push({ role: "warden", revealed: false }, { role: "corsair", revealed: false });
  const coupP1 = (coins: number) => {
    ps[0].coins = coins;
    applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  };
  coupP1(7);
  assert.deepEqual([ps[0].seals, ps[0].coins], [1, 0]);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  coupP1(7);
  assert.deepEqual([ps[0].seals, ps[0].coins], [0, 0]);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  ps[0].coins = 9;
  assert.equal(costOf(g, "coup", ps[0]), 10);
  assert.ok(!availableActions(g, ps[0]).includes("coup"));
  coupP1(10);
  assert.deepEqual([ps[0].seals, ps[0].coins], [0, 0]);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 2 });
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  // P1's last card goes to the next Coup and the game ends.
  coupP1(10);
  assert.equal(g.phase.type, "ended");
  applyMove(g, ps[0].id, { type: "rematch" });
  applyMove(g, ps[0].id, { type: "start" });
  for (const p of ps) assert.equal(p.seals, 1);
});

test("Sealed Coups: a Coup at an exiled player is refused and spends neither coins nor the seal", () => {
  const { g, ps } = setup(3);
  ps[2].cards.forEach((c) => (c.revealed = true));
  ps[0].coins = 8;
  ps[0].seals = 1;
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[2].id }), /valid target/);
  assert.equal(ps[0].coins, 8);
  assert.equal(ps[0].seals, 1);
});

test("Sealed Coups: a sealed Coup on the last card in a 2-player game wins it", () => {
  const { g, ps } = setup(2);
  ps[1].cards[0].revealed = true;
  ps[0].coins = 7;
  ps[0].seals = 1;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(g.phase.type, "ended");
  assert.equal(g.lastWinnerId, ps[0].id);
  assert.equal(ps[0].seals, 0);
});

test("Sealed Coups: seals are public; an old save without them reads as no seal", () => {
  const { g, ps } = setup(3);
  ps[0].seals = 1;
  delete ps[1].seals;
  const v = viewFor(g, ps[2].id);
  assert.equal(v.players[0].seals, 1);
  assert.equal(v.players[1].seals, 0);
  assert.equal(costOf(g, "coup", ps[1]), 10);
  assert.equal(costOf(v, "coup", v.players[0]), 7);
  assert.equal(costOf(v, "coup", v.players[1]), 10);
  // An old save round-trips through JSON without the field and still plays.
  const old = JSON.parse(JSON.stringify(g)) as Game;
  const p0 = old.players[0];
  delete p0.seals;
  p0.coins = 10;
  applyMove(old, p0.id, { type: "action", action: "coup", targetId: old.players[1].id });
  assert.equal(p0.coins, 0);
});

test("Costly Coups: no seals are dealt and every Coup costs 10", () => {
  const { g, ps } = setup(3, "costly-coups");
  for (const p of ps) assert.equal(p.seals, 0);
  for (const coins of [7, 8, 9]) {
    ps[0].coins = coins;
    assert.ok(!availableActions(g, ps[0]).includes("coup"));
    assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id }), /costs you 10/);
  }
  ps[0].coins = 10;
  assert.deepEqual(availableActions(g, ps[0]), ["coup"]);
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(ps[0].coins, 0);
  assert.match(g.log.at(-1)!.text, /^P0 pays 10 and launches a Coup against P1\.$/);
  const v = viewFor(g, ps[0].id);
  assert.ok(v.players.every((p) => p.seals === 0));
  assert.equal(costOf(v, "coup", v.players[0]), 10);
});

test("the base game deals no seals and keeps the Coup at 7", () => {
  const { g, ps } = setup(3, "base");
  for (const p of ps) assert.equal(p.seals, undefined);
  ps[0].coins = 7;
  assert.ok(availableActions(g, ps[0]).includes("coup"));
  assert.equal(costOf(g, "coup", ps[0]), 7);
  // A stray seals field changes nothing outside the seal variants.
  ps[0].seals = 0;
  assert.equal(costOf(g, "coup", ps[0]), 7);
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[0].seals, 0);
  assert.match(g.log.at(-1)!.text, /^P0 pays 7 and launches a Coup against P1\.$/);
  const v = viewFor(g, ps[1].id);
  assert.ok(v.players.every((p) => !("seals" in p)));
  assert.equal(sealsDealt(v), null);
  assert.deepEqual(coupEntry(v), {});
  assert.equal(coupEffect(v, v.players[0]), null);
  // Other variants have no seal rule either.
  assert.equal(costOf({ variant: "bounty" }, "coup", { seals: 0 }), 7);
});

test("switching rules in the lobby deals or clears seals at the next start", () => {
  const { game: g } = createGame("SWAP", "P0");
  joinGame(g, "P1");
  applyMove(g, g.hostId, { type: "setVariant", variant: "sealed-coups" });
  applyMove(g, g.hostId, { type: "start" });
  assert.ok(g.players.every((p) => p.seals === 1));
  // End it, go back to the lobby in the base game.
  const [p0, p1] = g.players;
  p1.cards.forEach((c) => (c.revealed = true));
  g.currentPlayerId = p0.id;
  p0.coins = 10;
  p1.cards[0].revealed = false;
  applyMove(g, p0.id, { type: "action", action: "coup", targetId: p1.id });
  assert.equal(g.phase.type, "ended");
  applyMove(g, g.hostId, { type: "rematch" });
  applyMove(g, g.hostId, { type: "setVariant", variant: "base" });
  applyMove(g, g.hostId, { type: "start" });
  assert.ok(g.players.every((p) => p.seals === undefined));
});

test("the screens' Coup wording follows the variant and the player's seal", () => {
  assert.deepEqual(coupEntry({ variant: "sealed-coups" }), { badge: "7", cost: "Pay 7 with your seal, 10 without" });
  assert.deepEqual(coupEntry({ variant: "costly-coups" }), { badge: "10", cost: "Pay 10" });
  assert.equal(coupEffect({ variant: "sealed-coups" }, { seals: 1 }), "Uses your seal");
  assert.equal(coupEffect({ variant: "sealed-coups" }, { seals: 0 }), "No seal: costs 10");
  assert.equal(coupEffect({ variant: "costly-coups" }, { seals: 0 }), null);
});

// ---------------------------------------------------------------- bots

test("bot-only games of Sealed Coups and Costly Coups always finish", () => {
  for (const variant of ["sealed-coups", "costly-coups"] as const) {
    for (let n = 1; n <= 5; n++) {
      for (let i = 0; i < 25; i++) finish(botGame(n, variant), `${variant}, ${n + 1} players`);
    }
  }
});

/**
 * The gridlock the seal rule must never cause: no Shade anywhere, so nobody can truly
 * Assassinate, and Coups mostly cost 10. Games must still end, because whoever reaches 10 coins
 * has to Coup. Run with no seals and with one each.
 */
test("bot-only games with every Shade removed from the deck still end", () => {
  const others: Role[] = ["magnate", "corsair", "envoy", "warden"];
  let games = 0;
  for (const variant of ["costly-coups", "sealed-coups"] as const) {
    for (let n = 1; n <= 5; n++) {
      for (let i = 0; i < 30; i++) {
        const g = botGame(n, variant);
        // Replace each Shade, in hands and in the Court, with another character.
        let k = 0;
        for (const p of g.players) for (const c of p.cards) if (c.role === "shade") c.role = others[k++ % others.length];
        g.deck = g.deck.map((r) => (r === "shade" ? others[k++ % others.length] : r));
        assert.ok(![...g.deck, ...g.players.flatMap((p) => p.cards.map((c) => c.role))].includes("shade"));
        finish(g, `${variant}, ${n + 1} players, no Shade`);
        games++;
      }
    }
  }
  assert.equal(games, 300);
});

test("a bot with 7-9 coins and no seal never tries to Coup, and still moves", () => {
  for (const variant of ["sealed-coups", "costly-coups"] as const) {
    for (let i = 0; i < 200; i++) {
      const { g, ps } = table(variant);
      ps[0].coins = 7 + (i % 3);
      ps[0].seals = 0;
      const move = chooseMove(g, ps[0]);
      assert.ok(move.type === "action" && move.action !== "coup", JSON.stringify(move));
      applyMove(g, ps[0].id, move); // and it is legal
    }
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

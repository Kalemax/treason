// Sharper Shade ("sharper-shade") and Sharper Shade with Spoils ("sharper-shade-spoils"): a
// blocked assassination refunds its 3 coins; with Spoils, an assassination that exiles its target
// hands the Shade that player's coins.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pendingBots, runBots } from "../lib/bots";
import { addBot, applyMove, createGame, isAlive, joinGame, type Game, type Player } from "../lib/engine";
import type { Role } from "../lib/roles";
import { roleInfo } from "../lib/rules";
import type { VariantId } from "../lib/variant";
import { refundIfBlocked, shadePickerEffect, shadeReferenceEffect, spoilsFor, takesSpoils } from "../lib/variants/shade";
import { classify } from "../components/game/fx/herald";

const SHADE: VariantId = "sharper-shade";
const SPOILS: VariantId = "sharper-shade-spoils";

function setup(n: number, variant: VariantId): { g: Game; ps: Player[] } {
  const { game: g } = createGame("CODE", "P0", variant);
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

const allPass = (g: Game) => {
  const ph = g.phase as { awaiting: string[] };
  for (const id of [...ph.awaiting]) applyMove(g, id, { type: "pass" });
};

function influenceOf(p: Player) {
  return p.cards.filter((c) => !c.revealed).length;
}

function lastLines(g: Game, n: number): string[] {
  return g.log.slice(-n).map((e) => e.text);
}

// ---------------------------------------------------------------- the refund (both variants)

for (const variant of [SHADE, SPOILS]) {
  test(`${variant}: blocked assassination refunds the fee`, () => {
    const { g, ps } = setup(3, variant);
    ps[0].coins = 3;
    applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
    assert.equal(ps[0].coins, 0);
    applyMove(g, ps[1].id, { type: "block", role: "warden" });
    assert.equal(g.phase.type, "respondBlock");
    allPass(g);
    assert.equal(ps[0].coins, 3);
    assert.equal(influenceOf(ps[1]), 2);
    assert.equal(g.currentPlayerId, ps[1].id);
    assert.ok(lastLines(g, 2).includes(`${ps[0].name} gets the 3 coins back.`));
  });

  test(`${variant}: block proven against the Shade's challenge: fee refunded, Shade loses a card`, () => {
    const { g, ps } = setup(3, variant);
    give(ps[0], "shade", "magnate");
    give(ps[1], "warden", "corsair");
    ps[0].coins = 4;
    applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
    applyMove(g, ps[1].id, { type: "block", role: "warden" });
    applyMove(g, ps[0].id, { type: "challenge" });
    applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
    assert.equal(ps[0].coins, 4);
    assert.equal(g.phase.type, "loseInfluence");
    applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
    assert.equal(influenceOf(ps[0]), 1);
    assert.equal(influenceOf(ps[1]), 2);
    assert.equal(g.currentPlayerId, ps[1].id);
  });

  test(`${variant}: block proven against a bystander's challenge: fee refunded, bystander loses a card`, () => {
    const { g, ps } = setup(3, variant);
    give(ps[0], "shade", "magnate");
    give(ps[1], "warden", "corsair");
    give(ps[2], "envoy", "envoy");
    ps[0].coins = 3;
    applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
    applyMove(g, ps[1].id, { type: "block", role: "warden" });
    applyMove(g, ps[2].id, { type: "challenge" });
    applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
    applyMove(g, ps[2].id, { type: "reveal", cardIndex: 0 });
    assert.equal(ps[0].coins, 3);
    assert.equal(influenceOf(ps[2]), 1);
    assert.equal(influenceOf(ps[1]), 2);
  });

  test(`${variant}: Shade on their last card who calls a true block is exiled; the refund goes with them`, () => {
    const { g, ps } = setup(3, variant);
    give(ps[0], "shade", "magnate");
    ps[0].cards[1].revealed = true;
    give(ps[1], "warden", "corsair");
    ps[0].coins = 5;
    applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
    applyMove(g, ps[1].id, { type: "block", role: "warden" });
    applyMove(g, ps[0].id, { type: "challenge" });
    applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
    assert.equal(influenceOf(ps[0]), 0);
    assert.equal(ps[0].coins, 0);
    assert.equal(ps[1].coins, 2); // the Treasury takes an exiled player's purse; a Shade earns no spoils from it
    assert.equal(g.currentPlayerId, ps[1].id);
  });

  test(`${variant}: a block that stands because the last one to answer walks out still refunds`, () => {
    const { g, ps } = setup(4, variant);
    ps[0].coins = 3;
    applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
    applyMove(g, ps[1].id, { type: "block", role: "warden" });
    applyMove(g, ps[0].id, { type: "pass" });
    applyMove(g, ps[2].id, { type: "pass" });
    applyMove(g, ps[3].id, { type: "leave" });
    assert.equal(g.phase.type, "action");
    assert.equal(ps[0].coins, 3);
  });

  test(`${variant}: a block stands when its challenger walks out, and refunds`, () => {
    const { g, ps } = setup(3, variant);
    give(ps[1], "warden", "corsair");
    give(ps[2], "envoy", "corsair");
    ps[0].coins = 3;
    applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
    applyMove(g, ps[1].id, { type: "block", role: "warden" });
    applyMove(g, ps[2].id, { type: "challenge" });
    assert.equal(g.phase.type, "challengeDefense");
    applyMove(g, ps[2].id, { type: "leave" });
    assert.equal(ps[0].coins, 3);
    assert.equal(g.currentPlayerId, ps[1].id);
  });
}

test("sharper-shade-spoils: Shade caught bluffing: fee refunded, no spoils", () => {
  const { g, ps } = setup(3, SPOILS);
  give(ps[0], "magnate", "corsair");
  ps[1].cards[0].revealed = true;
  ps[0].coins = 3;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 3);
  assert.equal(ps[1].coins, 5);
  assert.equal(influenceOf(ps[1]), 1);
});

// ---------------------------------------------------------------- spoils

test("spoils: double danger: bluffed Warden loses both influence, fee stays spent, Shade takes the purse", () => {
  const { g, ps } = setup(3, SPOILS);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 3;
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 }); // can't prove, loses envoy
  // last card auto-revealed by the assassination
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 6);
  assert.ok(lastLines(g, 3).includes(`${ps[0].name} takes 6 coins from ${ps[1].name}'s purse.`));
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("spoils: assassinating a player's last card takes their coins", () => {
  const { g, ps } = setup(3, SPOILS);
  ps[0].coins = 3;
  ps[1].cards[0].revealed = true;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g); // nobody challenges, and the target does not block
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 5);
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("spoils: none while the target survives, or for a Coup", () => {
  const { g, ps } = setup(3, SPOILS);
  ps[0].coins = 3;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[1].coins, 5);

  const two = setup(3, SPOILS);
  two.ps[0].coins = 7;
  two.ps[1].cards[0].revealed = true;
  two.ps[1].coins = 5;
  applyMove(two.g, two.ps[0].id, { type: "action", action: "coup", targetId: two.ps[1].id });
  assert.equal(influenceOf(two.ps[1]), 0);
  assert.equal(two.ps[0].coins, 0);
  assert.equal(two.ps[1].coins, 0);
});

test("spoils: a last-card target caught bluffing the Warden is exiled by the assassination all the same", () => {
  const { g, ps } = setup(3, SPOILS);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[1].cards[1].revealed = true;
  ps[0].coins = 3;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "pass" });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" }); // single card that can't prove: auto-revealed
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[0].coins, 4);
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("spoils: a last-card target who calls a true Shade and loses is exiled by it all the same", () => {
  const { g, ps } = setup(3, SPOILS);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[1].cards[1].revealed = true;
  ps[0].coins = 3;
  ps[1].coins = 2;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[0].coins, 2);
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("spoils: a bystander who calls a true Shade and is exiled pays none", () => {
  const { g, ps } = setup(3, SPOILS);
  give(ps[0], "shade", "magnate");
  give(ps[2], "envoy", "corsair");
  ps[2].cards[1].revealed = true;
  ps[0].coins = 3;
  ps[2].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(influenceOf(ps[2]), 0);
  assert.equal(ps[2].coins, 0);
  assert.equal(ps[0].coins, 0);
  assert.equal(g.phase.type, "respondAction"); // the target may still block
});

test("spoils: two players, the winning assassination still takes the purse", () => {
  const { g, ps } = setup(2, SPOILS);
  ps[0].coins = 3;
  ps[1].cards[0].revealed = true;
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(g.phase.type, "ended");
  assert.equal(g.lastWinnerId, ps[0].id);
  assert.equal(ps[0].coins, 6);
});

test("spoils can carry the Shade past the forced-Coup mark; the Coup comes next turn", () => {
  const { g, ps } = setup(3, SPOILS);
  ps[0].coins = 8;
  ps[1].cards[0].revealed = true;
  ps[1].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(ps[0].coins, 12);
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "tax" }));
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[2].id });
  assert.equal(ps[0].coins, 5);
});

test("spoils: a loss that leaves the target alive keeps the spoils pending until the last card", () => {
  const { g, ps } = setup(3, SPOILS);
  ps[0].coins = 3;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(g.phase.type, "loseInfluence");
  assert.equal((g.phase as { spoilsTo?: string }).spoilsTo, ps[0].id);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
  assert.equal(ps[1].coins, 4);
});

// ---------------------------------------------------------------- refund only: no spoils

test("sharper-shade: assassinating a last card sends the target's coins to the Treasury", () => {
  const { g, ps } = setup(3, SHADE);
  ps[0].coins = 3;
  ps[1].cards[0].revealed = true;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 0);
  assert.ok(!g.log.some((e) => /purse/.test(e.text)));
});

test("sharper-shade: double danger exiles the target, the fee stays spent and nothing is taken", () => {
  const { g, ps } = setup(3, SHADE);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 3;
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 0);
});

test("sharper-shade: a last-card target who calls a true Shade and loses keeps nothing for the Shade", () => {
  const { g, ps } = setup(3, SHADE);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[1].cards[1].revealed = true;
  ps[0].coins = 3;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(influenceOf(ps[1]), 0);
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[1].coins, 0);
});

test("sharper-shade: two players, the winning assassination takes nothing", () => {
  const { g, ps } = setup(2, SHADE);
  ps[0].coins = 3;
  ps[1].cards[0].revealed = true;
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(g.phase.type, "ended");
  assert.equal(ps[0].coins, 0);
});

test("sharper-shade: a 2-card target choosing a card carries no pending spoils", () => {
  const { g, ps } = setup(3, SHADE);
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  allPass(g);
  assert.equal(g.phase.type, "loseInfluence");
  assert.equal((g.phase as { spoilsTo?: string }).spoilsTo, undefined);
});

// ---------------------------------------------------------------- the base game is untouched

test("base game: a blocked assassination keeps the fee spent, and an exile takes no spoils", () => {
  const { g, ps } = setup(3, "base");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  allPass(g);
  assert.equal(ps[0].coins, 0);
  assert.ok(!g.log.some((e) => /coins back/.test(e.text)));

  const two = setup(3, "base");
  two.ps[0].coins = 3;
  two.ps[1].cards[0].revealed = true;
  two.ps[1].coins = 5;
  applyMove(two.g, two.ps[0].id, { type: "action", action: "assassinate", targetId: two.ps[1].id });
  allPass(two.g);
  assert.equal(influenceOf(two.ps[1]), 0);
  assert.equal(two.ps[0].coins, 0);
  assert.equal(two.ps[1].coins, 0);
});

test("the rule switches follow the variant, and only for Assassinate", () => {
  for (const v of ["base", "bounty", "twins"] as const) {
    assert.equal(refundIfBlocked({ variant: v }, "assassinate"), false);
    assert.equal(takesSpoils({ variant: v }, "assassinate"), false);
  }
  assert.equal(refundIfBlocked({}, "assassinate"), false); // games saved before variants
  assert.equal(refundIfBlocked({ variant: SHADE }, "assassinate"), true);
  assert.equal(takesSpoils({ variant: SHADE }, "assassinate"), false);
  assert.equal(refundIfBlocked({ variant: SPOILS }, "assassinate"), true);
  assert.equal(takesSpoils({ variant: SPOILS }, "assassinate"), true);
  assert.equal(refundIfBlocked({ variant: SPOILS }, "steal"), false);
  assert.equal(takesSpoils({ variant: SPOILS }, "coup"), false);
  const act = { type: "assassinate" as const, actorId: "a", targetId: "t" };
  assert.equal(spoilsFor({ variant: SPOILS }, act, "t"), "a");
  assert.equal(spoilsFor({ variant: SPOILS }, act, "x"), undefined);
  assert.equal(spoilsFor({ variant: SHADE }, act, "t"), undefined);
});

test("card, picker and reference text follow the variant", () => {
  assert.equal(roleInfo({ variant: "base" }, "shade").action, "Assassinate: pay 3 coins, target loses an influence.");
  assert.match(roleInfo({ variant: SHADE }, "shade").action!, /Refunded if blocked\.$/);
  assert.match(roleInfo({ variant: SPOILS }, "shade").action!, /take an exiled target's coins/);
  assert.equal(roleInfo({ variant: SPOILS }, "magnate"), roleInfo({ variant: "base" }, "magnate"));
  assert.equal(shadePickerEffect({ variant: "base" }), undefined);
  assert.equal(shadePickerEffect({ variant: SHADE }), "Kill · refund if blocked");
  assert.equal(shadePickerEffect({ variant: SPOILS }), "Kill · refund if blocked · spoils");
  assert.equal(shadeReferenceEffect({ variant: "base" }), undefined);
  assert.match(shadeReferenceEffect({ variant: SPOILS })!, /take their coins/);
});

test("the herald counts a refund and spoils as gains", () => {
  assert.equal(classify("Rowan gets the 3 coins back."), "gain");
  assert.equal(classify("Rowan takes 6 coins from Bram's purse."), "gain");
  assert.equal(classify("Rowan takes 1 coin from Bram's purse."), "gain");
  assert.notEqual(classify("Assassinate fails and the 3 coins are returned."), "gain");
});

// ---------------------------------------------------------------- bots

function botGame(n: number, variant: VariantId): Game {
  const { game: g } = createGame("BOTS", "Host", variant);
  for (let i = 0; i < n; i++) addBot(g);
  applyMove(g, g.hostId, { type: "start" });
  g.players[0].isBot = true;
  return g;
}

for (const variant of [SHADE, SPOILS]) {
  test(`${variant}: bot-only games always finish without errors`, () => {
    for (let n = 1; n <= 5; n++) {
      for (let game = 0; game < 30; game++) {
        const g = botGame(n, variant);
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
}

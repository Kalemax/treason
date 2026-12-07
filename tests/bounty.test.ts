// The Bounty variant: exposing a bluff pays the challenger, and each seat shows its claims.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseMove, pendingBots, runBots } from "../lib/bots";
import { dossierOf } from "../lib/dossier";
import { addBot, applyMove, availableActions, createGame, isAlive, joinGame, type Game, type Player } from "../lib/engine";
import { ACTIONS, type Role } from "../lib/roles";
import { VARIANTS, type VariantId } from "../lib/variant";
import { BOUNTY_RE, CHALLENGE_BOUNTY, bountyFor, bountyText, charactersNeeded, claimsOnShow } from "../lib/variants/bounty";
import { viewFor } from "../lib/view";

function setup(n: number, variant: VariantId = "bounty"): { g: Game; ps: Player[] } {
  const { game: g } = createGame("BNTY", "P0", variant);
  for (let i = 1; i < n; i++) joinGame(g, `P${i}`);
  g.lastWinnerId = g.players[0].id; // P0 starts
  applyMove(g, g.players[0].id, { type: "start" });
  return { g, ps: g.players };
}

function give(p: Player, a: Role, b?: Role) {
  p.cards = [{ role: a, revealed: false }];
  if (b) p.cards.push({ role: b, revealed: false });
}

/** One live card: the other is already face up. */
function lastCard(p: Player, live: Role, lost: Role = "envoy") {
  p.cards = [
    { role: lost, revealed: true },
    { role: live, revealed: false },
  ];
}

const allPass = (g: Game) => {
  const ph = g.phase as { awaiting: string[] };
  for (const id of [...ph.awaiting]) applyMove(g, id, { type: "pass" });
};

const lastLines = (g: Game, n: number) => g.log.slice(-n).map((e) => e.text);
const total = (g: Game) => g.players.reduce((s, p) => s + p.coins, 0);

test("the bounty is 3 coins, in Bounty games only, and the rules text says so", () => {
  assert.equal(CHALLENGE_BOUNTY, 3);
  assert.equal(bountyFor({ variant: "bounty" }), 3);
  assert.equal(bountyFor({ variant: "base" }), 0);
  assert.equal(bountyFor({}), 0);
  assert.ok(VARIANTS.bounty.rules[0].includes(`bounty of ${CHALLENGE_BOUNTY} coins`));
});

test("exposing a bluffed action pays the challenger from the liar's purse", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  give(ps[1], "shade", "corsair");
  ps[0].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 2);
  assert.equal(ps[1].coins, 2 + 3);
  assert.equal(ps[2].coins, 2, "bystanders are untouched");
  assert.ok(g.log.some((e) => e.text === "P1 collects a bounty of 3 from P0."));
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("the Treasury makes up what the liar cannot pay", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  ps[0].coins = 1;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[2].coins, 2 + 3);
  assert.ok(g.log.some((e) => e.text === "P2 collects a bounty of 3 (1 from P0, 2 from the Treasury)."));
});

test("a liar with no coins: the whole bounty comes from the Treasury", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  ps[0].coins = 0;
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[1].coins, 5);
  assert.ok(g.log.some((e) => e.text === "P1 collects a bounty of 3 from the Treasury (P0 has no coins)."));
});

test("bluffed assassination: the fee is refunded first, then the bounty taken from it", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[2].id });
  assert.equal(ps[0].coins, 0);
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.equal(ps[0].cards[1].revealed, true);
  assert.equal(ps[0].coins, 0, "refunded 3, then paid 3");
  assert.equal(ps[1].coins, 2 + 3);
  assert.ok(g.log.some((e) => e.text === "P1 collects a bounty of 3 from P0."), "all of it from the liar, none from the Treasury");
  assert.equal(ps[2].cards.filter((c) => !c.revealed).length, 2);
  // The refund is logged before the bounty, so the purse reads right line by line.
  const texts = g.log.map((e) => e.text);
  assert.ok(texts.indexOf("Assassinate fails and the 3 coins are returned.") < texts.indexOf("P1 collects a bounty of 3 from P0."));
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("bluffed assassination with coins to spare: refund, then bounty", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  ps[0].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[2].id });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 5 - 3);
  assert.equal(ps[2].coins, 2 + 3);
});

test("a liar exiled by the lost card pays the bounty before their coins go to the Treasury", () => {
  const { g, ps } = setup(3);
  lastCard(ps[0], "warden");
  ps[0].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  // One card that can't prove it: revealed automatically.
  assert.equal(ps[0].cards[1].revealed, true);
  assert.equal(ps[0].coins, 0, "exiled: the rest goes back to the Treasury");
  assert.equal(ps[1].coins, 2 + 3);
  const texts = g.log.map((e) => e.text);
  assert.ok(texts.indexOf("P1 collects a bounty of 3 from P0.") < texts.indexOf("P0 has been exiled."));
});

test("an exiled Shade bluffer still pays out of the refunded fee", () => {
  const { g, ps } = setup(3);
  lastCard(ps[0], "magnate");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.equal(ps[0].coins, 0);
  assert.equal(ps[1].coins, 5);
  assert.ok(g.log.some((e) => e.text === "P1 collects a bounty of 3 from P0."));
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("two players: exposing the last card wins the game and still pays the bounty", () => {
  const { g, ps } = setup(2);
  lastCard(ps[0], "corsair");
  ps[0].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.equal(g.phase.type, "ended");
  assert.equal(g.lastWinnerId, ps[1].id);
  assert.equal(ps[1].coins, 2 + 3);
  assert.equal(ps[0].coins, 0);
});

test("a wrong challenge pays nothing: the challenger loses a card, coins as before", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  give(ps[1], "shade", "envoy");
  ps[0].coins = 2;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 5);
  assert.equal(ps[1].coins, 2);
  assert.ok(!g.log.some((e) => /bounty/.test(e.text)));
});

test("the bounty can lift the challenger to 10: they must Coup on their next turn", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  ps[1].coins = 8;
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[1].coins, 11);
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.deepEqual(availableActions(g, ps[1]), ["coup"]);
  assert.throws(() => applyMove(g, ps[1].id, { type: "action", action: "income" }));
});

test("exposing a bluffed 'Corsair or Envoy' block pays the actor once, then the steal goes through", () => {
  const { g, ps } = setup(3);
  give(ps[1], "magnate", "magnate");
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "pass" });
  applyMove(g, ps[1].id, { type: "block" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  // Bounty 3 out of 4, then the steal takes what is left (1).
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 2 + 3 + 1);
  assert.deepEqual(lastLines(g, 5), [
    "P1 cannot prove the Corsair or Envoy and loses the challenge.",
    "P0 collects a bounty of 3 from P1.",
    "P1 loses influence: Magnate is revealed.",
    "The block fails.",
    "P0 steals 1 coin from P1.",
  ]);
  assert.equal(g.log.filter((e) => BOUNTY_RE.test(e.text)).length, 1, "one claim, one bounty");
});

test("steal blocked by a bluffed block, challenged: the bounty leaves nothing to steal", () => {
  // engine.test.ts has the base-game version of this (P0 ends on 4).
  const { g, ps } = setup(3);
  give(ps[0], "corsair", "magnate");
  give(ps[1], "magnate", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "pass" });
  applyMove(g, ps[1].id, { type: "block", role: "envoy" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  // P1's 2 coins (and 1 from the Treasury) go to P0 first, leaving nothing to steal.
  assert.equal(ps[0].coins, 2 + 3);
  assert.equal(ps[1].coins, 0);
});

test("a bystander who exposes a bluffed block collects the bounty", () => {
  const { g, ps } = setup(3);
  give(ps[2], "shade", "corsair");
  applyMove(g, ps[0].id, { type: "action", action: "foreignAid" });
  applyMove(g, ps[2].id, { type: "block" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[2].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[1].coins, 2 + 3);
  assert.equal(ps[2].coins, 0);
  assert.equal(ps[0].coins, 2 + 2, "Foreign Aid goes through");
});

test("double danger: a bluffed Warden pays the bounty, then is exiled by the assassination", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 3;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[1].cards.filter((c) => !c.revealed).length, 0);
  assert.equal(ps[0].coins, 0 + 3, "the fee stays spent; the bounty is paid");
  assert.equal(ps[1].coins, 0);
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("a desperate Warden on the last card pays from the purse before exile", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "magnate");
  lastCard(ps[1], "corsair");
  ps[0].coins = 3;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block" });
  applyMove(g, ps[2].id, { type: "challenge" });
  assert.equal(ps[2].coins, 2 + 3);
  assert.equal(ps[1].coins, 0);
  assert.equal(ps[0].coins, 0);
  // The target is gone, so the assassination has nothing left to do.
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("coins only ever enter through the Treasury's share", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  ps[0].coins = 2;
  const before = total(g);
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[2].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(total(g), before + 1, "2 from the liar, 1 new from the Treasury");
});

test("bounty log wording, and the pattern the sim reads it with", () => {
  assert.equal(bountyText("A", "B", 3, 0), "A collects a bounty of 3 from B.");
  assert.equal(bountyText("A", "B", 2, 1), "A collects a bounty of 3 (2 from B, 1 from the Treasury).");
  assert.equal(bountyText("A", "B", 0, 3), "A collects a bounty of 3 from the Treasury (B has no coins).");
  const fromLiar = (s: string) => {
    const m = BOUNTY_RE.exec(s)!;
    return m[2] !== undefined ? Number(m[2]) : m[3] ? 0 : Number(m[1]);
  };
  assert.equal(fromLiar(bountyText("A", "B", 3, 0)), 3);
  assert.equal(fromLiar(bountyText("A", "B", 2, 1)), 2);
  assert.equal(fromLiar(bountyText("A", "B", 0, 3)), 0);
});

// ---------------------------------------------------------------- the base game is unaffected

test("base game: an exposed bluff pays no bounty and the refund rules are unchanged", () => {
  const { g, ps } = setup(3, "base");
  give(ps[0], "magnate", "warden");
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[2].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.equal(ps[0].coins, 3);
  assert.equal(ps[1].coins, 2);
  assert.ok(!g.log.some((e) => /bounty/.test(e.text)));
});

test("base game: seats carry no claimed row", () => {
  const { g, ps } = setup(3, "base");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  allPass(g);
  for (const p of viewFor(g, ps[1].id).players) assert.equal("claimed" in p, false);
});

// ---------------------------------------------------------------- claims on show

/** A seat's row as a map: "magnate" for a claim of one character, "corsair/envoy" for a block of either. */
const claimedIn = (g: Game, viewer: Player, subject: Player) => {
  const row = viewFor(g, viewer.id).players.find((p) => p.id === subject.id)!.claimed;
  assert.ok(row, "Bounty seats always carry a row");
  return Object.fromEntries(row.map((c) => [c.roles.join("/"), c.times]));
};

test("each seat shows the claims that stood, with counts, to everyone", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "envoy");
  assert.deepEqual(claimedIn(g, ps[1], ps[0]), {});
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  assert.deepEqual(claimedIn(g, ps[1], ps[0]), {}, "not until the claim has stood");
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  allPass(g);
  assert.deepEqual(claimedIn(g, ps[1], ps[0]), { magnate: 2 });
  assert.deepEqual(claimedIn(g, ps[0], ps[0]), { magnate: 2 }, "and to the player themselves");
  // A block that stands counts too.
  applyMove(g, ps[1].id, { type: "action", action: "foreignAid" });
  applyMove(g, ps[0].id, { type: "block" });
  allPass(g);
  // A block of a Steal claims Corsair or Envoy: one claim, of either.
  applyMove(g, ps[2].id, { type: "action", action: "steal", targetId: ps[0].id });
  applyMove(g, ps[1].id, { type: "pass" });
  applyMove(g, ps[0].id, { type: "block" });
  allPass(g);
  assert.deepEqual(claimedIn(g, ps[1], ps[0]), { magnate: 3, "corsair/envoy": 1 });
  assert.deepEqual(claimedIn(g, ps[1], ps[2]), { corsair: 1 }, "the steal claim stood before the block came in");
  const row = viewFor(g, ps[1].id).players[0].claimed!;
  assert.deepEqual(row.at(-1), { roles: ["corsair", "envoy"], times: 1 });
});

test("the claimed row clears on exchange, and per character when proven or lost", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "envoy");
  give(ps[1], "shade", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  allPass(g);
  assert.deepEqual(claimedIn(g, ps[2], ps[0]), { magnate: 1, corsair: 1 });
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  applyMove(g, ps[0].id, { type: "action", action: "exchange" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.deepEqual(claimedIn(g, ps[2], ps[0]), { magnate: 1, corsair: 1 });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  // Then the exchange itself clears it all.
  assert.equal(g.phase.type, "exchange");
  applyMove(g, ps[0].id, { type: "exchange", keep: [0, 1] });
  assert.deepEqual(claimedIn(g, ps[2], ps[0]), {});
});

test("losing a claimed card face up takes it off the row", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "envoy");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  ps[2].coins = 7;
  applyMove(g, ps[2].id, { type: "action", action: "coup", targetId: ps[0].id });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.deepEqual(claimedIn(g, ps[1], ps[0]), {});
});

test("a 'Corsair/Envoy' claim leaves the row when either character is proven or lost, and narrows when one is caught", () => {
  for (const how of ["proven", "lost", "caught", "kept"] as const) {
    const { g, ps } = setup(3);
    give(ps[0], "warden", "magnate");
    give(ps[1], "envoy", "magnate");
    give(ps[2], "shade", "warden");
    // P1 blocks a steal with "Corsair or Envoy"; it stands.
    applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
    applyMove(g, ps[2].id, { type: "pass" });
    applyMove(g, ps[1].id, { type: "block" });
    allPass(g);
    assert.deepEqual(claimedIn(g, ps[2], ps[1]), { "corsair/envoy": 1 });
    if (how === "proven") {
      // P1 claims Envoy to exchange, is called, and proves it: that Envoy goes back to the Court.
      applyMove(g, ps[1].id, { type: "action", action: "exchange" });
      applyMove(g, ps[2].id, { type: "challenge" });
      applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
      assert.deepEqual(claimedIn(g, ps[0], ps[1]), {});
    } else if (how === "lost") {
      ps[1].coins = 0;
      ps[2].coins = 7;
      applyMove(g, ps[1].id, { type: "action", action: "income" });
      applyMove(g, ps[2].id, { type: "action", action: "coup", targetId: ps[1].id });
      applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
      assert.deepEqual(claimedIn(g, ps[0], ps[1]), {});
    } else if (how === "caught") {
      // Caught claiming Corsair: they hold no Corsair, so "Corsair or Envoy" can only have been
      // the Envoy, and the row says so.
      applyMove(g, ps[1].id, { type: "action", action: "steal", targetId: ps[2].id });
      applyMove(g, ps[0].id, { type: "challenge" });
      applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
      assert.deepEqual(claimedIn(g, ps[0], ps[1]), { envoy: 1 });
    } else {
      // Losing some other card leaves it be.
      ps[2].coins = 7;
      applyMove(g, ps[1].id, { type: "action", action: "income" });
      applyMove(g, ps[2].id, { type: "action", action: "coup", targetId: ps[1].id });
      applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
      assert.deepEqual(claimedIn(g, ps[0], ps[1]), { "corsair/envoy": 1 });
    }
  }
});

test("the row can show more characters than cards: at least one claim was a lie", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "envoy");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[2].id });
  allPass(g);
  if (g.phase.type === "loseInfluence") applyMove(g, ps[2].id, { type: "reveal", cardIndex: 0 });
  const row = claimedIn(g, ps[1], ps[0]);
  assert.deepEqual(Object.keys(row), ["magnate", "shade", "corsair"]);
  const seat = viewFor(g, ps[1].id).players[0];
  assert.ok(charactersNeeded(seat.claimed!) > seat.cards.filter((c) => !c.revealed).length);
});

test("how many characters a row needs: an either-or claim is covered by a character claimed outright", () => {
  const one = (r: Role) => ({ roles: [r], times: 1 });
  const either = { roles: ["corsair", "envoy"] as Role[], times: 1 };
  assert.equal(charactersNeeded([]), 0);
  assert.equal(charactersNeeded([either]), 1);
  assert.equal(charactersNeeded([one("corsair"), either]), 1);
  assert.equal(charactersNeeded([one("magnate"), either]), 2);
  assert.equal(charactersNeeded([one("magnate"), one("shade"), either]), 3);
  assert.equal(charactersNeeded([one("magnate"), one("envoy"), either, one("shade")]), 3);
});

test("the row lists single claims first, folding a narrowed either-or claim into its character", () => {
  assert.deepEqual(claimsOnShow({ stood: { warden: 1, envoy: 1 }, stoodAny: { envoy: 1, "envoy/corsair": 2 } }), [
    { roles: ["envoy"], times: 2 },
    { roles: ["warden"], times: 1 },
    { roles: ["corsair", "envoy"], times: 2 },
  ]);
  assert.deepEqual(claimsOnShow(undefined), []);
});

test("the lobby shows no claims", () => {
  const { game: g } = createGame("LOBY", "Host", "bounty");
  joinGame(g, "A");
  for (const p of viewFor(g, g.players[0].id).players) assert.deepEqual(p.claimed, []);
});

test("nothing the bots track reaches a client, except the public claims row", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "envoy");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  allPass(g);
  applyMove(g, ps[1].id, { type: "action", action: "foreignAid" });
  allPass(g);
  // The table memory has more than the claims in it by now (faced, a declined block's lean).
  const d = dossierOf(g, ps[0].id);
  assert.ok(Object.keys(d.lean).length > 0 && dossierOf(g, ps[1].id).faced > 0);
  const view = viewFor(g, ps[1].id);
  const sent = JSON.stringify(view);
  for (const word of ["dossier", "persona", "lean", "stood", "faced", "caught", "proven", "nerve", "doubt"])
    assert.ok(!sent.includes(word), `${word} leaked`);
  const seat = view.players.find((p) => p.id === ps[0].id)!;
  assert.deepEqual(seat.claimed, [{ roles: ["magnate"], times: 1 }]);
  assert.deepEqual(seat.claimed, claimsOnShow(dossierOf(g, ps[0].id)));
  const allowed = ["id", "name", "coins", "cards", "alive", "isBot", "claimed"];
  for (const p of view.players) assert.deepEqual(Object.keys(p).sort(), [...allowed].sort());
});

// ---------------------------------------------------------------- bots

function botGame(n: number, variant: VariantId = "bounty"): Game {
  const { game: g } = createGame("BOTS", "Host", variant);
  for (let i = 0; i < n; i++) addBot(g);
  applyMove(g, g.hostId, { type: "start" });
  g.players[0].isBot = true;
  return g;
}

test("bot-only Bounty games always finish without errors", () => {
  let bounties = 0;
  for (let n = 1; n <= 5; n++) {
    for (let game = 0; game < 30; game++) {
      const g = botGame(n);
      let steps = 0;
      while (g.phase.type !== "ended") {
        assert.ok(pendingBots(g).length > 0, `stuck in ${g.phase.type}`);
        g.botDueAt = 0.5;
        runBots(g, 1);
        assert.ok(++steps < 2000, "game did not finish");
      }
      assert.equal(g.players.filter(isAlive).length, 1);
      bounties += g.log.filter((e) => BOUNTY_RE.test(e.text)).length;
    }
  }
  assert.ok(bounties > 0, "bounties get paid");
});

/** How often a neutral bot calls the same plausible Tax claim from a rich opponent, by variant. */
function callRate(variant: VariantId): number {
  let calls = 0;
  const N = 600;
  for (let i = 0; i < N; i++) {
    const { game: g } = createGame("CALL", "P0", variant);
    addBot(g);
    addBot(g);
    g.lastWinnerId = g.players[0].id;
    applyMove(g, g.hostId, { type: "start" });
    const ps = g.players;
    for (const p of ps) (p.isBot = true), (p.persona = { nerve: 0, doubt: 0 });
    give(ps[0], "envoy", "warden");
    give(ps[1], "shade", "corsair");
    ps[0].coins = 6;
    applyMove(g, ps[0].id, { type: "action", action: "tax" });
    if (chooseMove(g, ps[1]).type === "challenge") calls++;
  }
  return calls / N;
}

test("bots value the bounty: they call a claim more often in Bounty games", () => {
  const base = callRate("base");
  const bounty = callRate("bounty");
  assert.ok(bounty > base, `called ${bounty.toFixed(2)} with a bounty, ${base.toFixed(2)} without`);
});

test("bots bluff less when a caught bluff pays the caller", () => {
  const share = (variant: VariantId) => {
    let claims = 0;
    let bluffs = 0;
    for (let i = 0; i < 150; i++) {
      const g = botGame(3, variant);
      let steps = 0;
      while (g.phase.type !== "ended" && ++steps < 2000) {
        const bot = pendingBots(g)[0];
        const move = chooseMove(g, bot);
        if (move.type === "action" && ACTIONS[move.action].claim) {
          claims++;
          if (!bot.cards.some((c) => !c.revealed && c.role === ACTIONS[move.action].claim)) bluffs++;
        }
        applyMove(g, bot.id, move);
      }
    }
    return bluffs / claims;
  };
  const base = share("base");
  const bounty = share("bounty");
  assert.ok(bounty < base, `bluffed ${bounty.toFixed(2)} of claims with a bounty, ${base.toFixed(2)} without`);
});

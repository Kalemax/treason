// Rose & Thorn: houses, conversion, the Alms box and Pilfer, and the Confessor.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyMove,
  availableActions,
  blockOptions,
  canTarget,
  createGame,
  freeForAll,
  isAlive,
  joinGame,
  legalTargets,
  type Game,
  type Player,
} from "../lib/engine";
import { dossierOf } from "../lib/dossier";
import { ACTIONS, ALL_ROLES, COPIES_PER_ROLE, type ActionType, type House, type Role } from "../lib/roles";
import { viewFor } from "../lib/view";

function setup(n: number, starter = 0): { g: Game; ps: Player[] } {
  const { game: g } = createGame("TEST", "P0");
  for (let i = 1; i < n; i++) joinGame(g, `P${i}`);
  g.lastWinnerId = g.players[starter].id;
  applyMove(g, g.players[0].id, { type: "start" });
  return { g, ps: g.players };
}

function give(p: Player, a: Role, b?: Role) {
  p.cards = b
    ? [
        { role: a, revealed: false },
        { role: b, revealed: false },
      ]
    : [
        { role: a, revealed: true },
        { role: a, revealed: false },
      ];
}

function one(p: Player, lost: Role, live: Role) {
  p.cards = [
    { role: lost, revealed: true },
    { role: live, revealed: false },
  ];
}

const allPass = (g: Game) => {
  const ph = g.phase as { awaiting: string[] };
  for (const id of [...ph.awaiting]) applyMove(g, id, { type: "pass" });
};

const live = (p: Player) => p.cards.filter((c) => !c.revealed).length;
const exile = (p: Player) => p.cards.forEach((c) => (c.revealed = true));

// ---------------------------------------------------------------- setup

test("the Court is five characters, three each, with the Confessor and without the Envoy", () => {
  const { g, ps } = setup(3);
  const all = [...g.deck, ...ps.flatMap((p) => p.cards.map((c) => c.role))];
  assert.equal(all.length, 15);
  for (const r of ALL_ROLES) assert.equal(all.filter((x) => x === r).length, COPIES_PER_ROLE);
  assert.ok(all.includes("confessor"));
  assert.ok(!(all as string[]).includes("envoy"));
});

test("houses alternate around the table starting with the Rose for the first player", () => {
  const { ps } = setup(4, 2);
  const h = (i: number) => ps[i].house;
  assert.deepEqual([h(2), h(3), h(0), h(1)], ["rose", "thorn", "rose", "thorn"]);
  const five = setup(5, 1).ps.map((p) => p.house);
  // Odd tables: the last seat before the first player is a second Rose.
  assert.deepEqual(five, ["rose", "rose", "thorn", "rose", "thorn"]);
  const two = setup(2).ps.map((p) => p.house);
  assert.deepEqual(two, ["rose", "thorn"]);
});

// ---------------------------------------------------------------- the house rule

test("you may not Coup, Assassinate, Steal from or Question your own house", () => {
  const { g, ps } = setup(4); // P0 rose, P1 thorn, P2 rose, P3 thorn
  ps[0].coins = 7;
  for (const action of ["coup", "assassinate", "steal", "question"] as ActionType[]) {
    assert.throws(() => applyMove(g, ps[0].id, { type: "action", action, targetId: ps[2].id }), /own house/);
    assert.deepEqual(legalTargets(g, ps[0], action).map((p) => p.id), [ps[1].id, ps[3].id]);
  }
  assert.equal(canTarget(g, ps[0], ps[2]), false);
  assert.equal(canTarget(g, ps[0], ps[1]), true);
  // The view hands the UI exactly these targets.
  assert.deepEqual(viewFor(g, ps[0].id).you?.targets?.steal, [ps[1].id, ps[3].id]);
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  assert.equal(g.phase.type, "respondAction");
});

test("challenges are never restricted by house", () => {
  const { g, ps } = setup(3);
  give(ps[0], "warden", "corsair");
  applyMove(g, ps[0].id, { type: "action", action: "tax" });
  // P2 shares P0's house and still challenges.
  applyMove(g, ps[2].id, { type: "challenge" });
  assert.equal(g.phase.type, "challengeDefense");
});

test("foreign aid from your own house is not yours to block", () => {
  const { g, ps } = setup(4);
  applyMove(g, ps[0].id, { type: "action", action: "foreignAid" });
  assert.deepEqual(blockOptions(g, ps[2]), []);
  assert.deepEqual(blockOptions(g, ps[1]), ["magnate"]);
  assert.deepEqual(viewFor(g, ps[2].id).you?.blockOptions, []);
});

test("free-for-all when everyone living shares a house; re-checked on conversion and on exile", () => {
  const { g, ps } = setup(3); // rose, thorn, rose
  assert.equal(freeForAll(g), false);
  // Thorn is exiled: the two Roses left may now act against each other.
  exile(ps[1]);
  assert.equal(freeForAll(g), true);
  assert.equal(canTarget(g, ps[0], ps[2]), true);
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[2].id });
  allPass(g);
  assert.equal(ps[0].coins, 4);

  // A conversion flips it straight back.
  const b = setup(3);
  b.ps[0].coins = 3;
  applyMove(b.g, b.ps[0].id, { type: "action", action: "sway", targetId: b.ps[1].id });
  assert.equal(b.ps[1].house, "rose");
  assert.equal(freeForAll(b.g), true);
  assert.ok(b.g.log.some((e) => /No house protects anyone/.test(e.text)));
  assert.equal(viewFor(b.g, b.ps[1].id).freeForAll, true);
  // P1 (now Rose) may hit P0 (Rose) in a free-for-all.
  assert.equal(canTarget(b.g, b.ps[1], b.ps[0]), true);
  applyMove(b.g, b.ps[1].id, { type: "action", action: "defect" });
  assert.equal(freeForAll(b.g), false);
  assert.ok(b.g.log.some((e) => /divided again/.test(e.text)));
  assert.equal(canTarget(b.g, b.ps[2], b.ps[0]), false);
});

test("a legal target always exists, including for the forced Coup at 10+", () => {
  for (let trial = 0; trial < 300; trial++) {
    const n = 2 + (trial % 5);
    const { g, ps } = setup(n);
    for (const p of ps) p.house = Math.random() < 0.5 ? "rose" : ("thorn" as House);
    // Exile some at random, keeping two alive.
    for (const p of ps.slice(2)) if (Math.random() < 0.4) exile(p);
    for (const p of ps.filter(isAlive)) {
      assert.ok(legalTargets(g, p, "coup").length > 0, `no target for ${p.name}`);
      g.currentPlayerId = p.id;
      p.coins = 10;
      assert.deepEqual(availableActions(g, p), ["coup"]);
      p.coins = 2;
    }
  }
  // The concrete case: 10 coins, the only other living player shares my house.
  const { g, ps } = setup(3);
  exile(ps[1]);
  ps[0].coins = 10;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[2].id });
  assert.equal(g.phase.type, "loseInfluence");
});

test("with 2 players the houses differ and nothing is restricted", () => {
  const { g, ps } = setup(2);
  assert.notEqual(ps[0].house, ps[1].house);
  applyMove(g, ps[0].id, { type: "action", action: "defect" });
  assert.equal(ps[0].coins, 0);
  assert.equal(freeForAll(g), true);
  assert.equal(canTarget(g, ps[1], ps[0]), true);
});

// ---------------------------------------------------------------- conversion and the Alms box

test("Defect pays 1 into the Alms box, flips your house, and cannot be challenged or blocked", () => {
  const { g, ps } = setup(3);
  applyMove(g, ps[0].id, { type: "action", action: "defect" });
  assert.equal(ps[0].house, "thorn");
  assert.equal(ps[0].coins, 1);
  assert.equal(g.alms, 1);
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.equal(viewFor(g, ps[2].id).alms, 1);
  assert.equal(viewFor(g, ps[2].id).players[0].house, "thorn");
});

test("Sway pays 2 into the Alms box to flip any other living player, either house", () => {
  const { g, ps } = setup(3);
  applyMove(g, ps[0].id, { type: "action", action: "sway", targetId: ps[2].id }); // own house is fine
  assert.equal(ps[2].house, "thorn");
  assert.equal(ps[0].coins, 0);
  assert.equal(g.alms, 2);
  // Not on yourself, not on the exiled, and not without the coins.
  exile(ps[0]);
  ps[1].coins = 1;
  assert.throws(() => applyMove(g, ps[1].id, { type: "action", action: "sway", targetId: ps[2].id }));
  ps[1].coins = 2;
  assert.throws(() => applyMove(g, ps[1].id, { type: "action", action: "sway", targetId: ps[0].id }));
  assert.throws(() => applyMove(g, ps[1].id, { type: "action", action: "sway", targetId: ps[1].id }));
});

test("at 10+ coins you must Coup: no Defect, Sway or Pilfer", () => {
  const { g, ps } = setup(3);
  ps[0].coins = 10;
  g.alms = 4;
  for (const action of ["defect", "pilfer"] as ActionType[])
    assert.throws(() => applyMove(g, ps[0].id, { type: "action", action }), /must Coup/);
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "sway", targetId: ps[1].id }), /must Coup/);
});

test("Pilfer needs coins in the box; unchallenged it takes them all and hints at no Magnate", () => {
  const { g, ps } = setup(3);
  assert.ok(!availableActions(g, ps[0]).includes("pilfer"));
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "pilfer" }), /empty/);
  g.alms = 3;
  assert.ok(availableActions(g, ps[0]).includes("pilfer"));
  applyMove(g, ps[0].id, { type: "action", action: "pilfer" });
  assert.equal(g.phase.type, "respondAction");
  assert.deepEqual(blockOptions(g, ps[1]), []); // not blockable
  allPass(g);
  assert.equal(ps[0].coins, 5);
  assert.equal(g.alms, 0);
  assert.ok((dossierOf(g, ps[0].id).lean.magnate ?? 0) < 0);
});

test("Pilfer challenged, holding a Magnate with two cards: choose the card to lose, coins stay", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "shade");
  g.alms = 3;
  applyMove(g, ps[0].id, { type: "action", action: "pilfer" });
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.equal(g.phase.type, "challengeDefense");
  assert.ok(g.phase.type === "challengeDefense" && g.phase.inverted);
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 }); // gives up the Shade
  assert.equal(ps[0].cards[1].revealed, true);
  assert.equal(ps[0].coins, 2);
  assert.equal(g.alms, 3);
  assert.equal(live(ps[1]), 2);
  assert.equal(g.currentPlayerId, ps[1].id);
  // Everyone now knows the last card is a Magnate.
  assert.deepEqual(dossierOf(g, ps[0].id).holds, ["magnate"]);
  assert.equal(dossierOf(g, ps[0].id).caught, 1);
});

test("Pilfer challenged, last card a Magnate: lost at once, no decision", () => {
  const { g, ps } = setup(3);
  one(ps[0], "warden", "magnate");
  g.alms = 2;
  applyMove(g, ps[0].id, { type: "action", action: "pilfer" });
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.equal(isAlive(ps[0]), false);
  assert.equal(g.alms, 2);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("Pilfer challenged, no Magnate: hand shown and redrawn, challenger loses a card, coins taken", () => {
  const { g, ps } = setup(3);
  give(ps[0], "shade", "warden");
  g.deck = ["corsair", "confessor", "magnate", "corsair"];
  g.alms = 3;
  applyMove(g, ps[0].id, { type: "action", action: "pilfer" });
  applyMove(g, ps[2].id, { type: "challenge" });
  // Shown to the table in one reveal.
  assert.equal(g.flash?.kind, "clean");
  assert.deepEqual(g.flash?.roles, ["shade", "warden"]);
  assert.equal(g.deck.length, 4);
  assert.equal([...g.deck, ...ps[0].cards.map((c) => c.role)].filter((r) => r === "shade").length, 1);
  assert.equal(g.phase.type, "loseInfluence");
  applyMove(g, ps[2].id, { type: "reveal", cardIndex: 0 });
  assert.equal(live(ps[2]), 1);
  assert.equal(ps[0].coins, 5);
  assert.equal(g.alms, 0);
  assert.equal(dossierOf(g, ps[0].id).proven, 1);
});

test("Pilfer challenged and clean against a challenger on their last card ends a 2-player game", () => {
  const { g, ps } = setup(2);
  give(ps[0], "shade", "warden");
  one(ps[1], "shade", "corsair");
  g.alms = 2;
  applyMove(g, ps[0].id, { type: "action", action: "pilfer" });
  applyMove(g, ps[1].id, { type: "challenge" });
  assert.equal(g.phase.type, "ended");
  assert.ok(g.phase.type === "ended" && g.phase.winnerId === ps[0].id);
});

// ---------------------------------------------------------------- the Confessor

test("the Confessor blocks stealing", () => {
  const { g, ps } = setup(3);
  give(ps[1], "confessor", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "steal", targetId: ps[1].id });
  assert.deepEqual(blockOptions(g, ps[1]), ["corsair", "confessor"]);
  applyMove(g, ps[1].id, { type: "block", role: "confessor" });
  allPass(g);
  assert.equal(ps[1].coins, 2);
});

test("Question: the target shows a card, only the Confessor sees it, then leave it", () => {
  const { g, ps } = setup(3);
  give(ps[0], "confessor", "warden");
  give(ps[1], "magnate", "corsair");
  give(ps[2], "shade", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  assert.equal(g.phase.type, "respondAction");
  assert.deepEqual(blockOptions(g, ps[1]), []); // cannot be blocked
  allPass(g);
  assert.equal(g.phase.type as string, "showCard");
  assert.throws(() => applyMove(g, ps[2].id, { type: "show", cardIndex: 0 }));
  applyMove(g, ps[1].id, { type: "show", cardIndex: 1 });
  assert.equal(g.phase.type as string, "examine");

  const mine = viewFor(g, ps[0].id);
  assert.ok(mine.phase.type === "examine" && mine.phase.role === "corsair" && mine.phase.cardIndex === 1);
  for (const id of [ps[1].id, ps[2].id, null]) {
    const v = viewFor(g, id);
    assert.ok(v.phase.type === "examine" && v.phase.role === undefined);
    // The shown card is nowhere in anyone else's view (P1 sees their own hand, as always).
    if (id !== ps[1].id) assert.ok(!JSON.stringify(v).includes("corsair"));
  }
  assert.throws(() => applyMove(g, ps[1].id, { type: "examine", swap: true }));
  applyMove(g, ps[0].id, { type: "examine", swap: false });
  assert.equal(ps[1].cards[1].role, "corsair");
  assert.deepEqual(g.botNotes?.[ps[0].id]?.[ps[1].id], { cardIndex: 1, role: "corsair" });
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("Question: make them swap; the note is forgotten and the hand read fades", () => {
  const { g, ps } = setup(3);
  give(ps[0], "confessor", "warden");
  give(ps[1], "magnate", "corsair");
  dossierOf(g, ps[1].id).lean.magnate = 1;
  g.deck = ["shade", "shade", "warden"];
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  allPass(g);
  applyMove(g, ps[1].id, { type: "show", cardIndex: 0 });
  applyMove(g, ps[0].id, { type: "examine", swap: true });
  // The Magnate went into the Court and a card came out of the shuffled Court in its place.
  assert.deepEqual([...g.deck, ps[1].cards[0].role].sort(), ["magnate", "shade", "shade", "warden"]);
  assert.equal(g.deck.length, 3);
  assert.equal(g.botNotes?.[ps[0].id]?.[ps[1].id], undefined);
  const lean = dossierOf(g, ps[1].id).lean.magnate ?? 0;
  assert.ok(lean > 0.35 && lean < 1, "one card changed: the read fades, less than after an exchange");
});

test("Question a player with one card: no choice, straight to the look", () => {
  const { g, ps } = setup(3);
  one(ps[1], "warden", "shade");
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  allPass(g);
  assert.ok(g.phase.type === "examine" && g.phase.cardIndex === 1);
});

test("Question challenged: a bluffing Confessor fails and sees nothing", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.equal(g.botNotes?.[ps[0].id]?.[ps[1].id], undefined);
});

test("Question challenged by its target on their last card: the target is exiled, nothing to show", () => {
  const { g, ps } = setup(3);
  give(ps[0], "confessor", "warden");
  one(ps[1], "warden", "shade");
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(isAlive(ps[1]), false);
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("what a Confessor saw is forgotten when that card changes or is lost", () => {
  const see = () => {
    const { g, ps } = setup(3);
    give(ps[0], "confessor", "warden");
    give(ps[1], "magnate", "corsair");
    applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
    allPass(g);
    applyMove(g, ps[1].id, { type: "show", cardIndex: 0 });
    applyMove(g, ps[0].id, { type: "examine", swap: false });
    assert.ok(g.botNotes?.[ps[0].id]?.[ps[1].id]);
    return { g, ps };
  };
  // The card is lost.
  {
    const { g, ps } = see();
    ps[1].coins = 7;
    applyMove(g, ps[1].id, { type: "action", action: "coup", targetId: ps[0].id });
    applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
    g.currentPlayerId = ps[0].id;
    ps[0].coins = 7;
    applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
    applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
    assert.equal(g.botNotes?.[ps[0].id]?.[ps[1].id], undefined);
  }
  // The card proves a claim and is replaced.
  {
    const { g, ps } = see();
    applyMove(g, ps[1].id, { type: "action", action: "tax" });
    applyMove(g, ps[0].id, { type: "challenge" });
    applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
    assert.equal(g.botNotes?.[ps[0].id]?.[ps[1].id], undefined);
  }
  // The holder consults the Court.
  {
    const { g, ps } = see();
    applyMove(g, ps[1].id, { type: "action", action: "consult" });
    allPass(g);
    applyMove(g, ps[1].id, { type: "exchange", keep: [0, 1] });
    assert.equal(g.botNotes?.[ps[0].id]?.[ps[1].id], undefined);
  }
  // The other card being lost leaves the note alone.
  {
    const { g, ps } = see();
    ps[2].coins = 7;
    g.currentPlayerId = ps[2].id;
    applyMove(g, ps[2].id, { type: "action", action: "coup", targetId: ps[1].id });
    applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
    assert.deepEqual(g.botNotes?.[ps[0].id]?.[ps[1].id], { cardIndex: 0, role: "magnate" });
  }
});

test("houses, the Alms box and the free-for-all are public; notes are not", () => {
  const { g, ps } = setup(4);
  g.botNotes = { [ps[0].id]: { [ps[1].id]: { cardIndex: 0, role: ps[1].cards[0].role } } };
  g.alms = 3;
  for (const p of ps) {
    const v = viewFor(g, p.id);
    const sent = JSON.stringify(v);
    assert.ok(!sent.includes("botNotes") && !sent.includes("cardIndex"));
    assert.deepEqual(v.players.map((x) => x.house), ["rose", "thorn", "rose", "thorn"]);
    assert.equal(v.alms, 3);
    assert.equal(v.freeForAll, false);
  }
});

test("every action is in the table of record", () => {
  for (const a of ["defect", "sway", "pilfer", "consult", "question"] as ActionType[]) assert.ok(ACTIONS[a]);
  assert.equal(ACTIONS.pilfer.denies, "magnate");
  assert.ok(ACTIONS.question.hostile && !ACTIONS.sway.hostile);
});

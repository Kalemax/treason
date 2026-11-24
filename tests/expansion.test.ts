// Rose & Thorn: houses, conversion, the Alms box and Pilfer, and the reworked Confessor.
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
  notesOn,
  type Game,
  type Phase,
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

/** Runs `fn` with Math.random fixed at `r` (so the Question's random card is known). */
function withRandom<T>(r: number, fn: () => T): T {
  const real = Math.random;
  Math.random = () => r;
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}

const notes = (g: Game, viewer: Player, subject: Player) => notesOn(g, viewer.id, subject.id);

test("Question: the game picks the card at random, only the Confessor sees it, leave it and take 1 coin", () => {
  const { g, ps } = setup(3);
  give(ps[0], "confessor", "warden");
  give(ps[1], "magnate", "corsair");
  give(ps[2], "shade", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  assert.equal(g.phase.type, "respondAction");
  assert.deepEqual(blockOptions(g, ps[1]), []); // cannot be blocked
  // 0.9 of two cards: the right one. The target has no say.
  withRandom(0.9, () => allPass(g));
  const ph = g.phase as Phase;
  assert.ok(ph.type === "examine" && ph.cardIndex === 1);
  assert.ok(g.log.some((e) => e.text === "P0 looks at P1's right card."));

  const mine = viewFor(g, ps[0].id);
  assert.ok(mine.phase.type === "examine" && mine.phase.role === "corsair" && mine.phase.cardIndex === 1);
  for (const id of [ps[1].id, ps[2].id, null]) {
    const v = viewFor(g, id);
    // Everyone sees which card it is; only the Confessor sees what it is.
    assert.ok(v.phase.type === "examine" && v.phase.role === undefined && v.phase.cardIndex === 1);
    if (id !== ps[1].id) assert.ok(!JSON.stringify(v).includes("corsair"));
  }
  assert.throws(() => applyMove(g, ps[1].id, { type: "examine", swap: true }));
  assert.equal(ps[0].coins, 2);
  applyMove(g, ps[0].id, { type: "examine", swap: false });
  assert.equal(ps[1].cards[1].role, "corsair");
  assert.equal(ps[0].coins, 3, "the Question pays 1 coin once it resolves");
  assert.ok(g.log.some((e) => /takes 1 coin for the Question \(\+1\)/.test(e.text)));
  assert.deepEqual(notes(g, ps[0], ps[1]), [{ cardIndex: 1, role: "corsair" }]);
  assert.equal(g.currentPlayerId, ps[1].id);
  // The look is remembered for the Confessor's own eyes only.
  assert.deepEqual(viewFor(g, ps[0].id).you?.known, [{ playerId: ps[1].id, cardIndex: 1, role: "corsair" }]);
  for (const p of [ps[1], ps[2]]) assert.deepEqual(viewFor(g, p.id).you?.known, []);
});

test("Question picks either card: 0.1 lands on the left one", () => {
  const { g, ps } = setup(3);
  give(ps[1], "magnate", "corsair");
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  withRandom(0.1, () => allPass(g));
  assert.ok(g.phase.type === "examine" && g.phase.cardIndex === 0 && g.phase.role === "magnate");
  assert.ok(g.log.some((e) => e.text === "P0 looks at P1's left card."));
});

test("Question: make them swap; the note is forgotten, the hand read fades, the coin is still paid", () => {
  const { g, ps } = setup(3);
  give(ps[0], "confessor", "warden");
  give(ps[1], "magnate", "corsair");
  dossierOf(g, ps[1].id).lean.magnate = 1;
  g.deck = ["shade", "shade", "warden"];
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  withRandom(0, () => allPass(g));
  applyMove(g, ps[0].id, { type: "examine", swap: true });
  // The Magnate went into the Court and a card came out of the shuffled Court in its place.
  assert.deepEqual([...g.deck, ps[1].cards[0].role].sort(), ["magnate", "shade", "shade", "warden"]);
  assert.equal(g.deck.length, 3);
  assert.deepEqual(notes(g, ps[0], ps[1]), []);
  assert.equal(ps[0].coins, 3);
  const lean = dossierOf(g, ps[1].id).lean.magnate ?? 0;
  assert.ok(lean > 0.35 && lean < 1, "one card changed: the read fades, less than after an exchange");
});

test("Question a player with one card: that card, no choice", () => {
  const { g, ps } = setup(3);
  one(ps[1], "warden", "shade");
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  allPass(g);
  assert.ok(g.phase.type === "examine" && g.phase.cardIndex === 1);
  assert.ok(g.log.some((e) => e.text === "P0 looks at P1's last card."));
});

test("Question twice: both cards known, each until it changes", () => {
  const { g, ps } = setup(2);
  give(ps[1], "magnate", "corsair");
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  withRandom(0, () => allPass(g));
  applyMove(g, ps[0].id, { type: "examine", swap: false });
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  withRandom(0.9, () => allPass(g));
  applyMove(g, ps[0].id, { type: "examine", swap: false });
  assert.deepEqual(
    notes(g, ps[0], ps[1]).sort((a, b) => a.cardIndex - b.cardIndex),
    [
      { cardIndex: 0, role: "magnate" },
      { cardIndex: 1, role: "corsair" },
    ],
  );
});

test("Question challenged: a bluffing Confessor fails, sees nothing and gets no coin", () => {
  const { g, ps } = setup(3);
  give(ps[0], "magnate", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.equal(ps[0].coins, 2);
  assert.deepEqual(notes(g, ps[0], ps[1]), []);
});

test("Question challenged by its target on their last card: the target is exiled, the coin is still paid", () => {
  const { g, ps } = setup(3);
  give(ps[0], "confessor", "warden");
  one(ps[1], "warden", "shade");
  applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(isAlive(ps[1]), false);
  assert.equal(ps[0].coins, 3);
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("what a Confessor saw is forgotten when that card changes or is lost", () => {
  const see = () => {
    const { g, ps } = setup(3);
    give(ps[0], "confessor", "warden");
    give(ps[1], "magnate", "corsair");
    applyMove(g, ps[0].id, { type: "action", action: "question", targetId: ps[1].id });
    withRandom(0, () => allPass(g));
    applyMove(g, ps[0].id, { type: "examine", swap: false });
    assert.equal(notes(g, ps[0], ps[1]).length, 1);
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
    assert.deepEqual(notes(g, ps[0], ps[1]), []);
    assert.equal(g.notes?.[ps[0].id]?.[ps[1].id], undefined);
  }
  // The card proves a claim and is replaced.
  {
    const { g, ps } = see();
    applyMove(g, ps[1].id, { type: "action", action: "tax" });
    applyMove(g, ps[0].id, { type: "challenge" });
    applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
    assert.deepEqual(notes(g, ps[0], ps[1]), []);
  }
  // The holder consults the Court.
  {
    const { g, ps } = see();
    applyMove(g, ps[1].id, { type: "action", action: "consult" });
    allPass(g);
    applyMove(g, ps[1].id, { type: "exchange", keep: [0, 1] });
    assert.deepEqual(notes(g, ps[0], ps[1]), []);
  }
  // The holder Pilfers, is challenged, and redraws a clean hand.
  {
    const { g, ps } = see();
    give(ps[1], "shade", "warden");
    (g.notes![ps[0].id][ps[1].id] = [{ cardIndex: 0, role: "shade" }]);
    g.alms = 2;
    applyMove(g, ps[1].id, { type: "action", action: "pilfer" });
    applyMove(g, ps[2].id, { type: "challenge" });
    assert.deepEqual(notes(g, ps[0], ps[1]), []);
  }
  // The other card being lost leaves the note alone.
  {
    const { g, ps } = see();
    ps[2].coins = 7;
    g.currentPlayerId = ps[2].id;
    applyMove(g, ps[2].id, { type: "action", action: "coup", targetId: ps[1].id });
    applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
    assert.deepEqual(notes(g, ps[0], ps[1]), [{ cardIndex: 0, role: "magnate" }]);
    assert.equal(viewFor(g, ps[0].id).you?.known?.length, 1);
  }
});

// ---------------------------------------------------------------- Denounce

/** P0 (Rose) to move with 5 coins and the cards given; P1 is Thorn. */
function denounceTable(n = 3, mine: [Role, Role] = ["confessor", "warden"]) {
  const { g, ps } = setup(n);
  give(ps[0], ...mine);
  ps[0].coins = 5;
  return { g, ps };
}

test("Denounce is in the table of record: pay 5, a Confessor claim, hostile, never blocked", () => {
  assert.equal(ACTIONS.denounce.cost, 5);
  assert.equal(ACTIONS.denounce.claim, "confessor");
  assert.ok(ACTIONS.denounce.hostile && ACTIONS.denounce.needsTarget);
  assert.equal(ACTIONS.denounce.blockers, "none");
});

test("Denounce a hit: the named card is lost, the coins are spent", () => {
  const { g, ps } = denounceTable();
  give(ps[1], "corsair", "magnate");
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "magnate" });
  assert.equal(ps[0].coins, 0);
  assert.ok(g.log.some((e) => e.text === "P0 claims Confessor and pays 5 to denounce P1 as a Magnate."));
  assert.equal(g.phase.type, "respondAction");
  assert.deepEqual(blockOptions(g, ps[1]), []);
  assert.ok(viewFor(g, ps[1].id).you?.canChallenge);
  allPass(g);
  assert.equal(ps[1].cards[1].revealed, true);
  assert.equal(ps[1].cards[0].revealed, false);
  const tail = g.log.slice(-2).map((e) => e.text);
  assert.deepEqual(tail, ["P0 denounces P1 as a Magnate.", "P1 loses influence: Magnate is revealed."]);
  assert.equal(ps[0].coins, 0);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("Denounce a miss: nothing happens to them, the coins are lost, and the table knows", () => {
  const { g, ps } = denounceTable();
  give(ps[1], "corsair", "warden");
  dossierOf(g, ps[1].id).lean.magnate = 1.2;
  dossierOf(g, ps[1].id).stood.magnate = 2;
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "magnate" });
  allPass(g);
  assert.equal(live(ps[1]), 2);
  assert.equal(ps[0].coins, 0);
  assert.deepEqual(g.log.slice(-2).map((e) => e.text), ["P0 denounces P1 as a Magnate.", "P1 is no Magnate. The 5 coins are lost."]);
  const d = dossierOf(g, ps[1].id);
  assert.equal(d.lean.magnate, -4, "the strongest negative read");
  assert.equal(d.stood.magnate, undefined);
  // The read fades as usual once their hand changes.
  applyMove(g, ps[1].id, { type: "action", action: "consult" });
  allPass(g);
  applyMove(g, ps[1].id, { type: "exchange", keep: [0, 1] });
  assert.ok((d.lean.magnate ?? 0) > -2 && (d.lean.magnate ?? 0) < 0);
});

test("Denounce must name a character of the Court; any of the five, the Confessor included", () => {
  const { g, ps } = denounceTable();
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id }), /Name a character/);
  assert.throws(
    () => applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "envoy" as Role }),
    /Name a character/,
  );
  assert.equal(ps[0].coins, 5, "a refused move costs nothing");
  give(ps[1], "confessor", "shade");
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "confessor" });
  allPass(g);
  assert.equal(ps[1].cards[0].revealed, true);
});

test("Denounce costs 5, is barred against your own house, and is never aimed at the exiled", () => {
  const { g, ps } = denounceTable(4);
  ps[0].coins = 4;
  assert.ok(!availableActions(g, ps[0]).includes("denounce"));
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "shade" }), /afford/);
  ps[0].coins = 5;
  assert.deepEqual(legalTargets(g, ps[0], "denounce").map((p) => p.id), [ps[1].id, ps[3].id]);
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[2].id, role: "shade" }), /own house/);
  exile(ps[3]);
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[3].id, role: "shade" }));
  assert.deepEqual(viewFor(g, ps[0].id).you?.targets?.denounce, [ps[1].id]);
});

test("Denounce caught bluffing: the card is lost, the 5 coins come back, it never resolves", () => {
  const { g, ps } = denounceTable(3, ["magnate", "warden"]);
  give(ps[1], "corsair", "shade");
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "shade" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 5);
  assert.equal(live(ps[1]), 2);
  assert.ok(!g.log.some((e) => / denounces /.test(e.text)));
  assert.ok(g.log.some((e) => e.text === "Denounce fails and the 5 coins are returned."));
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("Denounce challenged by a third player and proven: the challenger loses a card, then it resolves", () => {
  const { g, ps } = denounceTable();
  give(ps[1], "corsair", "shade");
  give(ps[2], "magnate", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "shade" });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 }); // the Confessor
  assert.equal(g.phase.type, "loseInfluence");
  applyMove(g, ps[2].id, { type: "reveal", cardIndex: 1 });
  assert.equal(ps[1].cards[1].revealed, true, "the Shade is lost");
  assert.equal(live(ps[2]), 1);
});

test("Denounce challenged by its target and proven: they lose a card, and not the one it names", () => {
  const { g, ps } = denounceTable();
  give(ps[1], "shade", "magnate");
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "magnate" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  // One card other than the Magnate: no choice to make. It goes, then the Denounce takes the Magnate.
  assert.equal(isAlive(ps[1]), false);
  assert.ok(g.log.some((e) => e.text === "P1 loses influence: Shade is revealed."));
  assert.ok(g.log.some((e) => e.text === "P1 loses influence: Magnate is revealed."));
});

test("a target holding two of the named character loses one to the challenge and one to the Denounce", () => {
  const { g, ps } = denounceTable();
  give(ps[1], "magnate", "magnate");
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "magnate" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(g.phase.type, "loseInfluence");
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(isAlive(ps[1]), false);
});

test("the named card is refused as a challenge forfeit while the target holds another to give", () => {
  const { g, ps } = denounceTable(3);
  // The moment the target lost the challenge, holding the named card and one other.
  ps[1].cards = [
    { role: "magnate", revealed: false },
    { role: "shade", revealed: false },
  ];
  g.phase = {
    type: "loseInfluence",
    playerId: ps[1].id,
    reason: "You lost a challenge against P0. The Denounce still goes ahead.",
    next: { kind: "continueAction", act: { type: "denounce", actorId: ps[0].id, targetId: ps[1].id, role: "magnate" } },
  };
  assert.throws(() => applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 }), /other than your Magnate/);
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
  assert.equal(isAlive(ps[1]), false);
});

test("Denounce on a target's last card exiles them; heads-up, it ends the game", () => {
  const { g, ps } = denounceTable(2);
  one(ps[1], "shade", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "warden" });
  allPass(g);
  assert.ok(g.phase.type === "ended" && g.phase.winnerId === ps[0].id);
});

test("Denounce whose target is exiled challenging it: nothing to resolve, the coins stay spent", () => {
  const { g, ps } = denounceTable();
  one(ps[1], "shade", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "magnate" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(isAlive(ps[1]), false);
  assert.equal(ps[0].coins, 0);
  assert.ok(!g.log.some((e) => / is no /.test(e.text)));
  assert.equal(g.phase.type, "action");
});

test("a Denounce hit wipes notes on that card; a miss is public and never a private note", () => {
  const { g, ps } = denounceTable();
  give(ps[1], "magnate", "corsair");
  g.notes = { [ps[0].id]: { [ps[1].id]: [{ cardIndex: 0, role: "magnate" }] } };
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[1].id, role: "magnate" });
  allPass(g);
  assert.deepEqual(notes(g, ps[0], ps[1]), []);
  // A miss on P2: everyone's view is unchanged, and no one holds a note on P2.
  g.currentPlayerId = ps[0].id;
  ps[0].coins = 5;
  give(ps[2], "warden", "warden");
  ps[2].house = "thorn";
  applyMove(g, ps[0].id, { type: "action", action: "denounce", targetId: ps[2].id, role: "shade" });
  allPass(g);
  for (const p of ps) assert.deepEqual(notesOn(g, p.id, ps[2].id), []);
});

test("houses, the Alms box and the free-for-all are public; each player gets only their own notes", () => {
  const { g, ps } = setup(4);
  give(ps[1], "shade", "corsair");
  for (const p of [ps[0], ps[2], ps[3]]) give(p, "magnate", "warden");
  g.notes = {
    [ps[0].id]: { [ps[1].id]: [{ cardIndex: 0, role: "shade" }] },
    [ps[2].id]: { [ps[1].id]: [{ cardIndex: 1, role: "corsair" }] },
  };
  g.alms = 3;
  for (const p of ps) {
    const v = viewFor(g, p.id);
    const sent = JSON.stringify(v);
    assert.ok(!sent.includes("notes"));
    assert.deepEqual(v.players.map((x) => x.house), ["rose", "thorn", "rose", "thorn"]);
    assert.equal(v.alms, 3);
    assert.equal(v.freeForAll, false);
    if (p === ps[0]) assert.deepEqual(v.you?.known, [{ playerId: ps[1].id, cardIndex: 0, role: "shade" }]);
    else if (p === ps[2]) assert.deepEqual(v.you?.known, [{ playerId: ps[1].id, cardIndex: 1, role: "corsair" }]);
    else assert.deepEqual(v.you?.known, []);
    // P1's own hand is theirs to see; nobody else's view names a card of P1's they did not see.
    if (p !== ps[0] && p !== ps[1]) assert.ok(!sent.includes("shade"));
    if (p !== ps[2] && p !== ps[1]) assert.ok(!sent.includes("corsair"));
  }
  // A spectator gets nothing.
  assert.equal(viewFor(g, null).you, null);
});

test("every action is in the table of record", () => {
  for (const a of ["defect", "sway", "pilfer", "consult", "question", "denounce"] as ActionType[]) assert.ok(ACTIONS[a]);
  assert.equal(ACTIONS.pilfer.denies, "magnate");
  assert.ok(ACTIONS.question.hostile && !ACTIONS.sway.hostile);
});

// The Rival Court (variant "rival-court"): choosing the court, seat-based blocks, each rival's
// rules, the Changeling's Masquerade with the Court, and that other games are untouched.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseMove, lieProbability, pendingBots, runBots } from "../lib/bots";
import { dossierOf } from "../lib/dossier";
import { addBot, applyMove, availableActions, blockOptions, createGame, isAlive, joinGame, type Game, type Player } from "../lib/engine";
import { ALL_ROLES, type ActionType, type Role } from "../lib/roles";
import { actionsInPlay, blockersOf, courtRoles } from "../lib/rules";
import {
  CLASSIC_COURT,
  collectAmount,
  isValidCourt,
  RIVAL_COURT,
  SEAT_INFO,
  SEAT_OF,
  seatBlockers,
  SEATS,
  waylayAmount,
} from "../lib/variants/rivalCourt";
import { viewFor } from "../lib/view";

/** Classic court with the given rivals swapped into their seats. */
function courtWith(...rivals: Role[]): Role[] {
  return SEATS.map((s) => rivals.find((r) => SEAT_OF[r] === s) ?? SEAT_INFO[s].classic);
}

function setup(n: number, court: Role[]): { g: Game; ps: Player[] } {
  const { game: g } = createGame("RIVL", "P0", "rival-court");
  for (let i = 1; i < n; i++) joinGame(g, `P${i}`);
  applyMove(g, g.hostId, { type: "court", court });
  g.lastWinnerId = g.players[0].id; // P0 starts
  applyMove(g, g.hostId, { type: "start" });
  return { g, ps: g.players };
}

/** A game of bots only (the host too), in this court. */
function botGame(n: number, court: Role[]): Game {
  const { game: g } = createGame("BOTS", "P0", "rival-court");
  g.court = [...court];
  for (let i = 1; i < n; i++) addBot(g);
  g.lastWinnerId = g.players[0].id;
  applyMove(g, g.hostId, { type: "start" });
  g.players[0].isBot = true;
  return g;
}

function give(p: Player, a: Role, b?: Role) {
  p.cards = [{ role: a, revealed: false }, b ? { role: b, revealed: false } : { role: a, revealed: true }];
}

const live = (p: Player) => p.cards.filter((c) => !c.revealed).length;
const deckAndHands = (g: Game) => [...g.deck, ...g.players.flatMap((p) => p.cards.map((c) => c.role))];

/** Everyone still to respond lets it go (the target passing also declines to block). */
const allPass = (g: Game) => {
  const ph = g.phase as { awaiting?: string[] };
  for (const id of [...(ph.awaiting ?? [])]) applyMove(g, id, { type: "pass" });
};

/** Everyone but `keep` lets it go, leaving `keep` to answer. */
const othersPass = (g: Game, keep: Player) => {
  const ph = g.phase as { awaiting: string[] };
  for (const id of ph.awaiting.filter((x) => x !== keep.id)) applyMove(g, id, { type: "pass" });
};

// ---------------------------------------------------------------- the court

test("a new Rival Court lobby starts on a valid random court; the host can change it", () => {
  const { game: g } = createGame("CRT1", "Host", "rival-court");
  const a = joinGame(g, "A");
  assert.ok(isValidCourt(g.court));
  assert.throws(() => applyMove(g, a.id, { type: "court", court: RIVAL_COURT }), /host/);
  applyMove(g, g.hostId, { type: "court", court: [...RIVAL_COURT].reverse() });
  assert.deepEqual(g.court, RIVAL_COURT, "stored in seat order");
  assert.deepEqual(viewFor(g, a.id).court, RIVAL_COURT, "everyone sees it");
});

test("switching a lobby to the Rival Court deals it a court", () => {
  const { game: g } = createGame("CRT3", "Host");
  assert.equal(g.court, undefined);
  applyMove(g, g.hostId, { type: "setVariant", variant: "rival-court" });
  assert.ok(isValidCourt(g.court));
});

test("a court must have exactly one character per seat", () => {
  const { game: g } = createGame("CRT2", "Host", "rival-court");
  const host = g.hostId;
  const bad: unknown[] = [
    ["magnate", "usurer", "warden", "corsair", "envoy"],
    ["magnate", "shade", "warden", "corsair"],
    ["magnate", "shade", "warden", "corsair", "envoy", "usurer"],
    ["magnate", "shade", "warden", "corsair", "jester"],
    "magnate",
  ];
  for (const court of bad) assert.throws(() => applyMove(g, host, { type: "court", court: court as Role[] }), /each seat/);
  joinGame(g, "A");
  applyMove(g, host, { type: "start" });
  assert.throws(() => applyMove(g, host, { type: "court", court: CLASSIC_COURT }), /lobby/);
});

test("the deck is the court, three of each; a rematch keeps the court", () => {
  const court = courtWith("poisoner", "changeling");
  const { g, ps } = setup(3, court);
  const all = deckAndHands(g);
  assert.equal(all.length, 15);
  for (const r of court) assert.equal(all.filter((x) => x === r).length, 3);
  ps[1].cards.forEach((c) => (c.revealed = true));
  ps[2].cards.forEach((c) => (c.revealed = true));
  ps[0].coins = 1;
  applyMove(g, ps[0].id, { type: "action", action: "income" });
  assert.equal(g.phase.type, "ended");
  applyMove(g, ps[0].id, { type: "rematch" });
  assert.deepEqual(g.court, court);
});

test("a Rival Court game with no court stored plays the classic five", () => {
  const { game: g } = createGame("OLD1", "Host", "rival-court");
  joinGame(g, "A");
  delete g.court;
  assert.deepEqual(courtRoles(g), CLASSIC_COURT);
  applyMove(g, g.hostId, { type: "start" });
  assert.deepEqual(new Set(deckAndHands(g)), new Set(CLASSIC_COURT));
});

test("only the court's characters' actions are offered", () => {
  const { g, ps } = setup(3, RIVAL_COURT);
  ps[0].coins = 3;
  assert.deepEqual(availableActions(g, ps[0]), ["income", "foreignAid", "collect", "poison", "waylay", "masquerade", "masqueradeCourt"]);
  assert.throws(() => applyMove(g, ps[0].id, { type: "action", action: "tax" }));
  const classic = setup(3, CLASSIC_COURT);
  classic.ps[0].coins = 3;
  assert.deepEqual(availableActions(classic.g, classic.ps[0]), ["income", "foreignAid", "tax", "assassinate", "steal", "exchange"]);
});

test("blocks follow the seats of whichever characters are in play", () => {
  assert.deepEqual(seatBlockers("foreignAid", RIVAL_COURT), ["usurer"]);
  assert.deepEqual(seatBlockers("poison", RIVAL_COURT), ["castellan"]);
  assert.deepEqual(seatBlockers("waylay", RIVAL_COURT), ["brigand", "changeling"]);
  assert.deepEqual(seatBlockers("waylay", courtWith("brigand")), ["brigand", "envoy"]);
  assert.deepEqual(seatBlockers("steal", courtWith("changeling")), ["corsair", "changeling"]);
  assert.deepEqual(seatBlockers("assassinate", courtWith("castellan")), ["castellan"]);
  assert.deepEqual(seatBlockers("poison", courtWith("poisoner")), ["warden"]);
  assert.deepEqual(seatBlockers("coup", CLASSIC_COURT), []);
  assert.deepEqual(seatBlockers("coup", courtWith("castellan")), ["castellan"]);

  const { g, ps } = setup(3, courtWith("usurer"));
  assert.deepEqual(blockersOf(g, "foreignAid"), ["usurer"]);
  applyMove(g, ps[0].id, { type: "action", action: "foreignAid" });
  assert.deepEqual(blockOptions(g, ps[1]), ["usurer"]);
  assert.throws(() => applyMove(g, ps[1].id, { type: "block", role: "magnate" }));
  applyMove(g, ps[1].id, { type: "block", role: "usurer" });
  allPass(g);
  assert.equal(ps[0].coins, 2);
});

// ---------------------------------------------------------------- other games are untouched

test("every other game keeps the classic five and the base rules", () => {
  const { game: g } = createGame("BASE", "Host");
  const a = joinGame(g, "A");
  assert.throws(() => applyMove(g, g.hostId, { type: "court", court: RIVAL_COURT }), /classic/);
  assert.equal(g.court, undefined);
  assert.deepEqual(courtRoles(g), ALL_ROLES);
  assert.deepEqual(blockersOf(g, "steal"), ["corsair", "envoy"]);
  assert.deepEqual(blockersOf(g, "coup"), []);
  assert.ok(!actionsInPlay(g).some((x) => ["collect", "poison", "waylay", "masquerade", "masqueradeCourt"].includes(x)));
  g.lastWinnerId = g.hostId;
  applyMove(g, g.hostId, { type: "start" });
  assert.deepEqual(new Set(deckAndHands(g)), new Set(ALL_ROLES));
  assert.ok(!g.log.some((e) => e.text.startsWith("The Court:")));
  const v = viewFor(g, a.id);
  assert.equal(v.court, undefined);
  assert.ok(!JSON.stringify(v).includes('"poisoned"'));
  const host = g.players[0];
  host.coins = 7;
  a.coins = 6;
  assert.throws(() => applyMove(g, host.id, { type: "action", action: "masqueradeCourt" }));
  applyMove(g, host.id, { type: "action", action: "coup", targetId: a.id });
  assert.equal(g.phase.type, "loseInfluence", "a Coup lands at once");
});

// ---------------------------------------------------------------- Usurer

test("Collect takes 2 plus 1 per face-up card, to at most 5", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(collectAmount), [2, 3, 4, 5, 5, 5]);
  const { g, ps } = setup(4, courtWith("usurer"));
  ps[2].cards[0].revealed = true;
  applyMove(g, ps[0].id, { type: "action", action: "collect" });
  allPass(g);
  assert.equal(ps[0].coins, 2 + 3);
});

test("Collect challenged: a bluff gains nothing and costs a card; the truth costs the challenger", () => {
  let { g, ps } = setup(3, courtWith("usurer"));
  give(ps[0], "magnate", "warden");
  applyMove(g, ps[0].id, { type: "action", action: "collect" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 1 });
  assert.equal(ps[0].coins, 2);
  assert.equal(live(ps[0]), 1);

  ({ g, ps } = setup(3, courtWith("usurer")));
  give(ps[0], "usurer", "warden");
  give(ps[1], "shade", "envoy");
  applyMove(g, ps[0].id, { type: "action", action: "collect" });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  // The challenger's lost card counts: 2 + 1.
  assert.equal(ps[0].coins, 2 + 3);
});

// ---------------------------------------------------------------- Poisoner

test("Poison: the target is poisoned, publicly, and pays 3 at the start of their turn", () => {
  const { g, ps } = setup(3, courtWith("poisoner"));
  ps[0].coins = 2;
  ps[2].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "poison", targetId: ps[2].id });
  allPass(g);
  allPass(g);
  assert.equal(ps[0].coins, 0);
  assert.equal(viewFor(g, ps[1].id).players[2].poisoned, true, "everyone can see it");
  assert.equal(viewFor(g, ps[1].id).players[0].poisoned, undefined);
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  // ps[2]'s turn opens on the antidote, before any action.
  assert.deepEqual(g.phase, { type: "antidote", playerId: ps[2].id });
  assert.deepEqual(pendingBots(g), []);
  assert.throws(() => applyMove(g, ps[2].id, { type: "action", action: "income" }));
  assert.throws(() => applyMove(g, ps[1].id, { type: "antidote", pay: true }));
  applyMove(g, ps[2].id, { type: "antidote", pay: true });
  assert.equal(ps[2].coins, 1);
  assert.equal(live(ps[2]), 2);
  assert.equal(g.phase.type, "action");
  assert.equal(viewFor(g, ps[1].id).players[2].poisoned, undefined);
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  assert.equal(ps[2].coins, 2);
});

test("Poison: a target who can pay may refuse and lose a card, then plays on", () => {
  const { g, ps } = setup(3, courtWith("poisoner"));
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 2;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "poison", targetId: ps[1].id });
  allPass(g);
  allPass(g);
  assert.deepEqual(g.phase, { type: "antidote", playerId: ps[1].id });
  applyMove(g, ps[1].id, { type: "antidote", pay: false });
  assert.equal(g.phase.type, "loseInfluence");
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[1].coins, 5);
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("Poison: a target who cannot pay loses a card, and is exiled if it was the last", () => {
  const { g, ps } = setup(3, courtWith("poisoner"));
  give(ps[0], "poisoner", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 2;
  applyMove(g, ps[0].id, { type: "action", action: "poison", targetId: ps[1].id });
  allPass(g);
  allPass(g);
  // ps[1] had 2 coins: no antidote, straight to choosing a card.
  assert.equal(g.phase.type, "loseInfluence");
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 1 });
  assert.equal(g.phase.type, "action");
  assert.equal(g.currentPlayerId, ps[1].id);

  const two = setup(3, courtWith("poisoner"));
  give(two.ps[1], "envoy");
  two.ps[0].coins = 2;
  applyMove(two.g, two.ps[0].id, { type: "action", action: "poison", targetId: two.ps[1].id });
  allPass(two.g);
  allPass(two.g);
  assert.equal(isAlive(two.ps[1]), false);
  assert.equal(two.g.currentPlayerId, two.ps[2].id);
  assert.equal(two.g.phase.type, "action");
});

test("Poison comes before a forced Coup", () => {
  const { g, ps } = setup(3, courtWith("poisoner"));
  ps[0].coins = 2;
  ps[1].coins = 11;
  applyMove(g, ps[0].id, { type: "action", action: "poison", targetId: ps[1].id });
  allPass(g);
  allPass(g);
  assert.equal(g.phase.type, "antidote");
  applyMove(g, ps[1].id, { type: "antidote", pay: true });
  assert.equal(ps[1].coins, 8);
  assert.ok(availableActions(g, ps[1]).includes("income"), "8 coins: no longer forced to Coup");
});

test("Poison is blocked by the Shield (both ways) and refunded when the claim is caught", () => {
  // Blocked by a real Warden: the fee stays spent.
  let { g, ps } = setup(3, courtWith("poisoner"));
  give(ps[1], "warden", "envoy");
  ps[0].coins = 2;
  applyMove(g, ps[0].id, { type: "action", action: "poison", targetId: ps[1].id });
  othersPass(g, ps[1]);
  assert.deepEqual(blockOptions(g, ps[1]), ["warden"]);
  applyMove(g, ps[1].id, { type: "block", role: "warden" });
  allPass(g);
  assert.equal(ps[0].coins, 0);
  assert.ok(!g.poison?.[ps[1].id]);

  // A bluffed Castellan block, called: the blocker loses a card and is poisoned anyway.
  ({ g, ps } = setup(3, courtWith("poisoner", "castellan")));
  give(ps[0], "poisoner", "magnate");
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 2;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "poison", targetId: ps[1].id });
  othersPass(g, ps[1]);
  applyMove(g, ps[1].id, { type: "block" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(live(ps[1]), 1);
  assert.equal(g.poison?.[ps[1].id], ps[0].id);
  assert.deepEqual(g.phase, { type: "antidote", playerId: ps[1].id });

  // A bluffed poison, called: the fee comes back.
  ({ g, ps } = setup(3, courtWith("poisoner")));
  give(ps[0], "magnate", "warden");
  ps[0].coins = 2;
  applyMove(g, ps[0].id, { type: "action", action: "poison", targetId: ps[1].id });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 2);
  assert.ok(!g.poison?.[ps[1].id]);
});

test("Poison: no double dose, and it lapses with its target", () => {
  // Two players, the only target already poisoned: Poison is off the menu.
  const two = setup(2, courtWith("poisoner"));
  const [a, b] = two.ps;
  a.coins = 4;
  two.g.poison = { [b.id]: a.id };
  assert.ok(!availableActions(two.g, a).includes("poison"));
  assert.throws(() => applyMove(two.g, a.id, { type: "action", action: "poison", targetId: b.id }));

  const four = setup(4, courtWith("poisoner"));
  const [p, q, r] = four.ps;
  p.coins = 2;
  applyMove(four.g, p.id, { type: "action", action: "poison", targetId: r.id });
  allPass(four.g);
  allPass(four.g);
  assert.throws(() => applyMove(four.g, q.id, { type: "action", action: "poison", targetId: r.id }), /already poisoned/);
  give(r, "envoy");
  q.coins = 7;
  applyMove(four.g, q.id, { type: "action", action: "coup", targetId: r.id });
  assert.equal(isAlive(r), false);
  assert.ok(!four.g.poison?.[r.id], "lapses with its target");
  assert.equal(four.g.phase.type, "action");
});

test("Poison still takes hold after the Poisoner is exiled", () => {
  const { g, ps } = setup(3, courtWith("poisoner"));
  const [a, b, c] = ps;
  give(a, "poisoner");
  a.coins = 2;
  c.coins = 1;
  applyMove(g, a.id, { type: "action", action: "poison", targetId: c.id });
  allPass(g);
  allPass(g);
  b.coins = 7;
  applyMove(g, b.id, { type: "action", action: "coup", targetId: a.id });
  assert.equal(isAlive(a), false);
  // c's turn begins poisoned with 1 coin: a card goes.
  assert.equal(g.currentPlayerId, c.id);
  assert.equal(g.phase.type, "loseInfluence");
});

// ---------------------------------------------------------------- Castellan

test("without a Castellan in play a Coup lands at once", () => {
  const { g, ps } = setup(3, CLASSIC_COURT);
  ps[0].coins = 7;
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(g.phase.type, "loseInfluence");
});

test("with a Castellan in play, a Coup waits on a target who could pay the Ransom", () => {
  const { g, ps } = setup(3, courtWith("castellan"));
  ps[0].coins = 7;
  ps[1].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  assert.equal(g.phase.type, "loseInfluence", "3 coins: no Ransom possible");

  const s = setup(3, courtWith("castellan"));
  s.ps[0].coins = 7;
  s.ps[1].coins = 4;
  applyMove(s.g, s.ps[0].id, { type: "action", action: "coup", targetId: s.ps[1].id });
  assert.equal(s.g.phase.type, "respondAction");
  if (s.g.phase.type !== "respondAction") return;
  assert.deepEqual(s.g.phase.awaiting, [s.ps[1].id]);
  assert.equal(s.g.phase.challengeAllowed, false);
  assert.deepEqual(blockOptions(s.g, s.ps[1]), ["castellan"]);
  assert.throws(() => applyMove(s.g, s.ps[1].id, { type: "challenge" }));
  applyMove(s.g, s.ps[1].id, { type: "pass" });
  assert.equal(s.g.phase.type, "loseInfluence");
});

test("Ransom unchallenged: pay 4, keep your cards; the Coup's coins stay spent", () => {
  const { g, ps } = setup(3, courtWith("castellan"));
  ps[0].coins = 7;
  ps[1].coins = 5;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block" });
  assert.equal(g.phase.type, "respondBlock");
  assert.ok(g.log.at(-1)!.text.includes("ransom"));
  allPass(g);
  assert.equal(ps[1].coins, 1);
  assert.equal(ps[0].coins, 0);
  assert.equal(live(ps[1]), 2);
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("Ransom challenged and proven: the challenger loses a card and the Ransom is still paid", () => {
  const { g, ps } = setup(3, courtWith("castellan"));
  give(ps[1], "castellan", "envoy");
  give(ps[2], "magnate", "corsair");
  ps[0].coins = 7;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "castellan" });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  applyMove(g, ps[2].id, { type: "reveal", cardIndex: 0 });
  assert.equal(live(ps[2]), 1);
  assert.equal(live(ps[1]), 2);
  assert.equal(ps[1].coins, 0);
});

test("Ransom bluffed and caught: a card for the lie, nothing paid, and the Coup lands too", () => {
  const { g, ps } = setup(3, courtWith("castellan"));
  give(ps[1], "envoy", "corsair");
  ps[0].coins = 7;
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "castellan" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  // Second card goes to the Coup (auto-revealed as the last one).
  assert.equal(isAlive(ps[1]), false);
  assert.equal(g.currentPlayerId, ps[2].id);
});

test("the Castellan blocks assassination like the Warden", () => {
  const { g, ps } = setup(3, courtWith("castellan"));
  ps[0].coins = 3;
  applyMove(g, ps[0].id, { type: "action", action: "assassinate", targetId: ps[1].id });
  othersPass(g, ps[1]);
  assert.deepEqual(blockOptions(g, ps[1]), ["castellan"]);
  applyMove(g, ps[1].id, { type: "block", role: "castellan" });
  allPass(g);
  assert.equal(live(ps[1]), 2);
  assert.equal(ps[1].coins, 2, "blocking an assassination costs nothing");
});

test("Ransom in a two-player game on the last card", () => {
  const { g, ps } = setup(2, courtWith("castellan"));
  give(ps[1], "castellan");
  ps[0].coins = 7;
  ps[1].coins = 4;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "block", role: "castellan" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  // The challenger loses one of two; the Castellan survives on one card and pays.
  assert.deepEqual(g.phase.type === "loseInfluence" && g.phase.playerId, ps[0].id);
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(live(ps[0]), 1);
  assert.equal(isAlive(ps[1]), true);
  assert.equal(ps[1].coins, 0);
});

// ---------------------------------------------------------------- Brigand

test("Waylay takes half a purse, rounded up, at most 4", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 12].map(waylayAmount), [0, 1, 1, 2, 2, 3, 3, 4, 4, 4]);
  const { g, ps } = setup(3, courtWith("brigand"));
  ps[1].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "waylay", targetId: ps[1].id });
  allPass(g);
  allPass(g);
  assert.equal(ps[0].coins, 6);
  assert.equal(ps[1].coins, 3);
});

test("Waylay is blocked by the Hand and the Whisper, by the target only", () => {
  const { g, ps } = setup(3, courtWith("brigand", "changeling"));
  give(ps[1], "magnate", "warden");
  ps[1].coins = 6;
  applyMove(g, ps[0].id, { type: "action", action: "waylay", targetId: ps[1].id });
  assert.deepEqual(blockOptions(g, ps[2]), []);
  othersPass(g, ps[1]);
  assert.deepEqual(blockOptions(g, ps[1]), ["brigand", "changeling"]);
  applyMove(g, ps[1].id, { type: "block", role: "changeling" });
  applyMove(g, ps[0].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: 0 });
  assert.equal(ps[0].coins, 2 + 3, "the bluffed block fails and the Waylay goes through");

  const s = setup(3, courtWith("brigand"));
  give(s.ps[1], "envoy", "warden");
  s.ps[1].coins = 4;
  applyMove(s.g, s.ps[0].id, { type: "action", action: "waylay", targetId: s.ps[1].id });
  othersPass(s.g, s.ps[1]);
  assert.deepEqual(blockOptions(s.g, s.ps[1]), ["brigand", "envoy"]);
  applyMove(s.g, s.ps[1].id, { type: "block", role: "envoy" });
  allPass(s.g);
  assert.equal(s.ps[1].coins, 4);
});

// ---------------------------------------------------------------- Changeling

function masq(n = 3) {
  const { g, ps } = setup(n, courtWith("changeling"));
  give(ps[0], "changeling", "magnate");
  give(ps[1], "shade", "corsair");
  applyMove(g, ps[0].id, { type: "action", action: "masquerade", targetId: ps[1].id });
  allPass(g);
  return { g, ps };
}

test("Masquerade: choose a card to give, take one of theirs at random", () => {
  const { g, ps } = masq();
  assert.equal(g.phase.type, "masquerade");
  assert.equal(g.phase.type === "masquerade" && g.phase.act.actorId, ps[0].id);
  assert.deepEqual(pendingBots(g), []);
  assert.throws(() => applyMove(g, ps[1].id, { type: "give", cardIndex: 0 }));
  applyMove(g, ps[0].id, { type: "give", cardIndex: 1 });
  assert.equal(ps[0].cards[0].role, "changeling");
  assert.ok(["shade", "corsair"].includes(ps[0].cards[1].role));
  assert.deepEqual(ps[1].cards.map((c) => c.role).sort(), [ps[0].cards[1].role === "shade" ? "corsair" : "shade", "magnate"].sort());
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("Masquerade: the giver alone sees which card they handed over, until it changes", () => {
  const { g, ps } = masq(4);
  applyMove(g, ps[0].id, { type: "give", cardIndex: 1 });
  const j = ps[1].cards.findIndex((c) => c.role === "magnate");
  assert.deepEqual(viewFor(g, ps[0].id).you?.known, [{ playerId: ps[1].id, cardIndex: j, role: "magnate" }]);
  // The target knows what was taken from them; nobody else knows anything.
  const taken = ps[0].cards[1].role;
  assert.deepEqual(viewFor(g, ps[1].id).you?.known, [{ playerId: ps[0].id, cardIndex: 1, role: taken }]);
  for (const viewer of [ps[2].id, ps[3].id, null]) {
    const sent = JSON.stringify(viewFor(g, viewer));
    assert.ok(!sent.includes('"known"') && !sent.includes('"maskNotes"') && !sent.includes('"swap"'), "no private memory leaks");
    const v = viewFor(g, viewer);
    assert.ok(v.players[1].cards.every((c) => c.role === null), "the target's cards stay hidden");
  }
  assert.equal(viewFor(g, ps[0].id).you?.swap?.gave, "magnate");
  // The card changes (lost face up): the marker goes.
  applyMove(g, ps[1].id, { type: "action", action: "income" });
  applyMove(g, ps[2].id, { type: "action", action: "income" });
  applyMove(g, ps[3].id, { type: "action", action: "income" });
  ps[0].coins = 7;
  applyMove(g, ps[0].id, { type: "action", action: "coup", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: j });
  assert.equal(viewFor(g, ps[0].id).you?.known, undefined);
});

test("Masquerade: with one card there is no choice; knowledge goes when that card moves on", () => {
  const { g, ps } = setup(3, courtWith("changeling"));
  give(ps[0], "changeling");
  give(ps[1], "magnate", "magnate");
  applyMove(g, ps[0].id, { type: "action", action: "masquerade", targetId: ps[1].id });
  allPass(g);
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.equal(ps[0].cards[0].role, "magnate");
  const known = viewFor(g, ps[0].id).you?.known;
  assert.equal(known?.length, 1);
  // ps[1] passes the Changeling it was given straight on to ps[2].
  applyMove(g, ps[1].id, { type: "action", action: "masquerade", targetId: ps[2].id });
  allPass(g);
  applyMove(g, ps[1].id, { type: "give", cardIndex: known![0].cardIndex });
  assert.equal(viewFor(g, ps[0].id).you?.known, undefined);
  assert.ok(viewFor(g, ps[1].id).you?.known?.some((k) => k.playerId === ps[2].id && k.role === "changeling"));
});

test("Masquerade: knowledge goes when the target proves that card in a challenge", () => {
  const { g, ps } = masq();
  applyMove(g, ps[0].id, { type: "give", cardIndex: 1 });
  const j = ps[1].cards.findIndex((c) => c.role === "magnate");
  applyMove(g, ps[1].id, { type: "action", action: "tax" });
  applyMove(g, ps[2].id, { type: "challenge" });
  applyMove(g, ps[1].id, { type: "reveal", cardIndex: j });
  assert.equal(viewFor(g, ps[0].id).you?.known, undefined);
});

test("Masquerade fizzles if the target is exiled first", () => {
  const { g, ps } = setup(3, courtWith("changeling"));
  give(ps[0], "changeling", "magnate");
  give(ps[1], "shade");
  applyMove(g, ps[0].id, { type: "action", action: "masquerade", targetId: ps[1].id });
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(isAlive(ps[1]), false);
  assert.equal(g.currentPlayerId, ps[2].id);
  assert.equal(g.phase.type, "action");
});

test("Masquerade: table reads of both players fade, less than after an Exchange", () => {
  const { g, ps } = masq();
  dossierOf(g, ps[0].id).lean.magnate = 1;
  dossierOf(g, ps[1].id).lean.shade = 1;
  applyMove(g, ps[0].id, { type: "give", cardIndex: 1 });
  assert.ok(Math.abs((dossierOf(g, ps[0].id).lean.magnate ?? 0) - 0.6) < 1e-9);
  assert.ok(Math.abs((dossierOf(g, ps[1].id).lean.shade ?? 0) - 0.6) < 1e-9);
});

// ---------------------------------------------------------------- Changeling with the Court (issue #4)

test("with the Changeling in the Whisper seat there is still a way to change cards with the Court", () => {
  const { g, ps } = setup(3, RIVAL_COURT);
  assert.ok(!availableActions(g, ps[0]).includes("exchange"), "no Envoy in this court");
  assert.ok(availableActions(g, ps[0]).includes("masqueradeCourt"));
  assert.ok(actionsInPlay(g).includes("masqueradeCourt"));
  assert.ok(!actionsInPlay(setup(3, CLASSIC_COURT).g).includes("masqueradeCourt"), "only with the Changeling in play");
});

test("Masquerade with the Court: give a card of your choice, draw one at random from the Court", () => {
  const { g, ps } = setup(3, RIVAL_COURT);
  give(ps[0], "changeling", "castellan");
  // The Court holds no Castellan and one Brigand, so whatever comes back is new.
  const rest = deckAndHands(g).slice(0);
  void rest;
  g.deck = ["usurer", "usurer", "poisoner", "brigand", "poisoner"];
  const before = [...g.deck].sort();
  applyMove(g, ps[0].id, { type: "action", action: "masqueradeCourt" });
  assert.match(g.log.at(-1)!.text, /claims Changeling to masquerade with the Court/);
  allPass(g);
  assert.equal(g.phase.type, "masquerade");
  assert.deepEqual(pendingBots(g), []);
  applyMove(g, ps[0].id, { type: "give", cardIndex: 1 });
  assert.equal(ps[0].cards[0].role, "changeling", "the card kept stays");
  const got = ps[0].cards[1].role;
  assert.ok(["usurer", "poisoner", "brigand"].includes(got), "drawn from the Court");
  assert.equal(g.deck.length, 5, "the Court keeps its size");
  assert.ok(g.deck.includes("castellan"), "the card given went into the Court");
  assert.deepEqual([...g.deck, got].sort(), [...before, "castellan"].sort());
  assert.match(g.log.at(-1)!.text, /trades a card with the Court/);
  // Only the actor learns what they got; nobody learns anything about anyone else's hand.
  assert.deepEqual(viewFor(g, ps[0].id).you?.swap, { id: viewFor(g, ps[0].id).you!.swap!.id, gave: "castellan", got });
  assert.equal(viewFor(g, ps[0].id).you?.known, undefined);
  for (const viewer of [ps[1].id, ps[2].id, null]) assert.ok(!JSON.stringify(viewFor(g, viewer)).includes('"swap"'));
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("Masquerade with the Court: with one card there is no choice", () => {
  const { g, ps } = setup(3, RIVAL_COURT);
  give(ps[0], "brigand");
  g.deck = ["usurer", "usurer", "usurer"];
  applyMove(g, ps[0].id, { type: "action", action: "masqueradeCourt" });
  allPass(g);
  assert.equal(ps[0].cards[0].role, "usurer");
  assert.ok(g.deck.includes("brigand"));
  assert.equal(g.currentPlayerId, ps[1].id);
});

test("Masquerade with the Court is a claim: a bluff caught costs a card and changes nothing", () => {
  const { g, ps } = setup(3, RIVAL_COURT);
  give(ps[0], "usurer", "castellan");
  applyMove(g, ps[0].id, { type: "action", action: "masqueradeCourt" });
  assert.equal(g.phase.type === "respondAction" && g.phase.challengeAllowed, true);
  assert.deepEqual(blockOptions(g, ps[1]), [], "it cannot be blocked");
  applyMove(g, ps[1].id, { type: "challenge" });
  applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
  assert.equal(live(ps[0]), 1);
  assert.equal(ps[0].cards[1].role, "castellan");
  assert.equal(g.currentPlayerId, ps[1].id);
  assert.equal(g.phase.type, "action");
});

test("walking out while choosing a Masquerade card or the antidote never stalls the game", () => {
  const m = setup(4, RIVAL_COURT);
  const [a] = m.ps;
  give(a, "changeling", "brigand");
  applyMove(m.g, a.id, { type: "action", action: "masqueradeCourt" });
  allPass(m.g);
  assert.equal(m.g.phase.type, "masquerade");
  applyMove(m.g, a.id, { type: "leave" });
  assert.equal(m.g.phase.type, "action");
  assert.equal(m.g.currentPlayerId, m.ps[1].id);

  const p = setup(4, courtWith("poisoner"));
  const [x, y] = p.ps;
  x.coins = 2;
  y.coins = 5;
  applyMove(p.g, x.id, { type: "action", action: "poison", targetId: y.id });
  allPass(p.g);
  allPass(p.g);
  assert.equal(p.g.phase.type, "antidote");
  applyMove(p.g, y.id, { type: "leave" });
  assert.equal(p.g.phase.type, "action");
  assert.equal(p.g.currentPlayerId, p.ps[2].id);
  assert.ok(!p.g.poison?.[y.id]);
});

test("every rival claim, challenged: the truth costs the challenger, a bluff costs the claimant", () => {
  const claims: { action: ActionType; role: Role; target: boolean }[] = [
    { action: "collect", role: "usurer", target: false },
    { action: "poison", role: "poisoner", target: true },
    { action: "waylay", role: "brigand", target: true },
    { action: "masquerade", role: "changeling", target: true },
    { action: "masqueradeCourt", role: "changeling", target: false },
  ];
  for (const { action, role, target } of claims) {
    for (const honest of [true, false]) {
      const { g, ps } = setup(3, RIVAL_COURT);
      give(ps[0], honest ? role : "castellan", "castellan");
      give(ps[2], "usurer", "brigand");
      ps[0].coins = 2;
      ps[1].coins = 4;
      applyMove(g, ps[0].id, { type: "action", action, ...(target ? { targetId: ps[1].id } : {}) });
      applyMove(g, ps[2].id, { type: "challenge" });
      applyMove(g, ps[0].id, { type: "reveal", cardIndex: 0 });
      if (honest) {
        assert.equal(g.phase.type, "loseInfluence", `${action}: challenger pays`);
        applyMove(g, ps[2].id, { type: "reveal", cardIndex: 0 });
        assert.equal(live(ps[0]), 2);
        assert.notEqual(g.phase.type, "loseInfluence");
      } else {
        assert.equal(live(ps[0]), 1, `${action}: claimant pays`);
        assert.equal(live(ps[2]), 2);
        assert.equal(ps[0].coins, 2, `${action}: nothing gained, any fee refunded`);
        assert.equal(g.currentPlayerId, ps[1].id);
      }
    }
  }
});

// ---------------------------------------------------------------- bots

test("a bot uses what it privately knows: a card it handed over is a claim it can trust", () => {
  const g = botGame(3, courtWith("changeling"));
  const [a, b, c] = g.players;
  give(a, "changeling", "magnate");
  give(b, "shade", "corsair");
  give(c, "envoy", "warden");
  applyMove(g, a.id, { type: "action", action: "masquerade", targetId: b.id });
  allPass(g);
  applyMove(g, a.id, { type: "give", cardIndex: 1 });
  assert.equal(lieProbability(g, a, b, "magnate"), 0, "a knows b holds the Magnate it gave");
  assert.ok(lieProbability(g, c, b, "magnate") > 0, "c knows nothing of it");
  assert.ok(!JSON.stringify(viewFor(g, c.id)).includes('"known"'));
});

test("bots ransom a Coup when they hold the Castellan and can pay", () => {
  let ransomed = 0;
  for (let i = 0; i < 40; i++) {
    const g = botGame(3, courtWith("castellan"));
    const [a, b] = g.players;
    give(b, "castellan", "envoy");
    a.coins = 7;
    b.coins = 5;
    applyMove(g, a.id, { type: "action", action: "coup", targetId: b.id });
    if (chooseMove(g, b).type === "block") ransomed++;
  }
  assert.ok(ransomed >= 36, `ransomed ${ransomed} of 40`);
});

test("bots pay for the antidote when they can", () => {
  let paid = 0;
  for (let i = 0; i < 40; i++) {
    const g = botGame(3, courtWith("poisoner"));
    const [a, b] = g.players;
    a.coins = 2;
    b.coins = 4;
    applyMove(g, a.id, { type: "action", action: "poison", targetId: b.id });
    allPass(g);
    if (g.phase.type === "respondAction") allPass(g);
    if (g.phase.type !== "antidote") continue;
    const m = chooseMove(g, b);
    if (m.type === "antidote" && m.pay) paid++;
  }
  assert.ok(paid >= 36, `paid ${paid} of 40`);
});

test("bots stuck with a poor hand and no Envoy trade cards with the Court", () => {
  let court = 0;
  for (let i = 0; i < 200; i++) {
    const g = botGame(3, RIVAL_COURT);
    const [a] = g.players;
    give(a, "changeling", "changeling");
    a.coins = 1;
    const m = chooseMove(g, a);
    if (m.type === "action" && m.action === "masqueradeCourt") court++;
  }
  assert.ok(court >= 30, `traded with the Court ${court} of 200 times`);
});

test("bot-only games finish in every kind of court, and the Court Masquerade gets played", () => {
  const courts = [RIVAL_COURT, ...SEATS.map((s) => courtWith(SEAT_INFO[s].rival))];
  let courtMasquerades = 0;
  for (const court of courts) {
    for (let n = 2; n <= 6; n++) {
      for (let game = 0; game < 8; game++) {
        const g = botGame(n, court);
        let steps = 0;
        while (g.phase.type !== "ended") {
          assert.ok(pendingBots(g).length > 0, `stuck in ${g.phase.type}`);
          g.botDueAt = 0.5;
          runBots(g, 1);
          assert.ok(++steps < 3000, "game did not finish");
        }
        assert.equal(g.players.filter(isAlive).length, 1);
        courtMasquerades += g.log.filter((e) => /masquerade with the Court/.test(e.text)).length;
      }
    }
  }
  assert.ok(courtMasquerades > 0, "bots use the Court Masquerade");
});

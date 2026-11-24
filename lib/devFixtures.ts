// Hand-written game views for the /dev preview pages (development only). They let every
// screen and phase be seen without playing a real game into that state.
import type { LogEntry } from "./engine";
import { SEALS_PER_PLAYER, actionCost, type ActionType, type Role } from "./roles";
import type { GameView, PublicCard, PublicPhase, PublicPlayer } from "./view";

const up = (role: Role): PublicCard => ({ role, revealed: false });
const down: PublicCard = { role: null, revealed: false };
const lost = (role: Role): PublicCard => ({ role, revealed: true });

function player(id: string, name: string, coins: number, cards: PublicCard[], isBot = false, seals = SEALS_PER_PLAYER): PublicPlayer {
  return { id, name, coins, seals, cards, isBot, alive: cards.some((c) => !c.revealed) };
}

const ME = "me";
const ISOLDE = "p1";
const BRAM = "p2";
const CASSIUS = "p3";
const ODETTE = "p4";
const FENWICK = "p5";

const six = (myCoins = 5, myCards: PublicCard[] = [up("magnate"), up("corsair")]): PublicPlayer[] => [
  player(ME, "Rowan", myCoins, myCards),
  player(ISOLDE, "Isolde", 3, [down, down]),
  player(BRAM, "Bram", 7, [down, lost("shade")], true),
  player(CASSIUS, "Cassius", 2, [down, down]),
  player(ODETTE, "Odette", 0, [lost("warden"), lost("envoy")], true),
  player(FENWICK, "Fenwick the Unready", 9, [down, down]),
];

/**
 * Sealed Coups preview, as if one seal each were dealt: I still hold mine (`mySeal`), Isolde and
 * Fenwick (9 coins, can Coup) hold theirs, Bram (7 coins, cannot Coup yet) and Cassius have
 * broken theirs.
 */
const sealedSix = (myCoins: number, mySeal: boolean): PublicPlayer[] =>
  six(myCoins).map((p) => ({ ...p, seals: p.id === ME ? Number(mySeal) : p.id === ISOLDE || p.id === FENWICK ? 1 : 0 }));

/** The actions `me` can pay for, as the server would list them. */
const affordable = (me: PublicPlayer): ActionType[] =>
  me.coins >= 10 ? ["coup"] : ALL_ACTIONS.filter((a) => me.coins >= actionCost(a, me));

const LOG: LogEntry[] = [
  { id: 1, text: "The game begins. Rowan goes first." },
  { id: 2, text: "Rowan takes Income." },
  { id: 3, text: "Isolde claims Magnate to take Tax." },
  { id: 4, text: "Bram challenges Isolde's Magnate." },
  { id: 5, text: "Isolde reveals Magnate and wins the challenge." },
  { id: 6, text: "Bram loses influence: Shade is revealed." },
  { id: 7, text: "Isolde collects Tax (+3)." },
];

const ALL_ACTIONS = ["income", "foreignAid", "coup", "tax", "assassinate", "steal", "exchange"] as const;

function view(phase: PublicPhase, over: Partial<GameView> = {}): GameView {
  return {
    code: "DEMO",
    version: 42,
    youId: ME,
    hostId: ME,
    players: six(),
    deckCount: 3,
    currentPlayerId: ME,
    phase,
    log: LOG,
    lastWinnerId: null,
    flash: null,
    sealsDealt: SEALS_PER_PLAYER,
    you: { actions: [], canChallenge: false, blockOptions: [] },
    ...over,
  };
}

/** Every in-game state worth looking at. Keys are used as ?s=<key> on /dev/table. */
export const TABLE_FIXTURES: Record<string, { label: string; view: GameView }> = {
  myTurn: {
    label: "My turn (5 coins)",
    view: view({ type: "action" }, { you: { actions: ALL_ACTIONS.filter((a) => a !== "coup"), canChallenge: false, blockOptions: [] } }),
  },
  myTurnPoor: {
    label: "My turn (1 coin)",
    view: view(
      { type: "action" },
      { players: six(1), you: { actions: ["income", "foreignAid", "tax", "steal", "exchange"], canChallenge: false, blockOptions: [] } },
    ),
  },
  myTurnRich: {
    label: `My turn (8 coins${SEALS_PER_PLAYER > 0 ? ", seal: can Coup" : ", no seal: cannot Coup yet"})`,
    view: view({ type: "action" }, { players: six(8), you: { actions: affordable(six(8)[0]), canChallenge: false, blockOptions: [] } }),
  },
  sealHeld: {
    label: "Seals dealt: 8 coins and my seal (Coup at 7); seats with and without seals",
    view: view(
      { type: "action" },
      { players: sealedSix(8, true), sealsDealt: 1, you: { actions: affordable(sealedSix(8, true)[0]), canChallenge: false, blockOptions: [] } },
    ),
  },
  sealSpent: {
    label: "Seals dealt: 8 coins, my seal spent (Coup needs 10)",
    view: view(
      { type: "action" },
      { players: sealedSix(8, false), sealsDealt: 1, you: { actions: affordable(sealedSix(8, false)[0]), canChallenge: false, blockOptions: [] } },
    ),
  },
  mustCoup: {
    label: "My turn (10 coins, must Coup)",
    view: view({ type: "action" }, { players: six(11), you: { actions: ["coup"], canChallenge: false, blockOptions: [] } }),
  },
  theirTurn: {
    label: "Another player's turn",
    view: view({ type: "action" }, { currentPlayerId: ISOLDE }),
  },
  respondSteal: {
    label: "Respond: I am being stolen from (challenge / block x2 / allow)",
    view: view(
      { type: "respondAction", act: { type: "steal", actorId: FENWICK, targetId: ME }, awaiting: [ME, ISOLDE, CASSIUS], challengeAllowed: true },
      { currentPlayerId: FENWICK, you: { actions: [], canChallenge: true, blockOptions: ["corsair", "envoy"] } },
    ),
  },
  respondAssassinate: {
    label: "Respond: I am being assassinated",
    view: view(
      { type: "respondAction", act: { type: "assassinate", actorId: ISOLDE, targetId: ME }, awaiting: [ME, CASSIUS, FENWICK], challengeAllowed: true },
      { currentPlayerId: ISOLDE, you: { actions: [], canChallenge: true, blockOptions: ["warden"] } },
    ),
  },
  respondTax: {
    label: "Respond: someone claims Tax (challenge / allow)",
    view: view(
      { type: "respondAction", act: { type: "tax", actorId: CASSIUS }, awaiting: [ME, ISOLDE, FENWICK], challengeAllowed: true },
      { currentPlayerId: CASSIUS, you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  respondForeignAid: {
    label: "Respond: Foreign Aid (block / allow)",
    view: view(
      { type: "respondAction", act: { type: "foreignAid", actorId: BRAM }, awaiting: [ME, ISOLDE, CASSIUS, FENWICK], challengeAllowed: false },
      { currentPlayerId: BRAM, you: { actions: [], canChallenge: false, blockOptions: ["magnate"] } },
    ),
  },
  waitingOnOthers: {
    label: "I claimed Tax; waiting on the table",
    view: view({ type: "respondAction", act: { type: "tax", actorId: ME }, awaiting: [ISOLDE, BRAM, FENWICK], challengeAllowed: true }),
  },
  respondBlock: {
    label: "My steal was blocked (challenge / allow block)",
    view: view(
      {
        type: "respondBlock",
        act: { type: "steal", actorId: ME, targetId: FENWICK },
        block: { blockerId: FENWICK, role: "envoy" },
        awaiting: [ME, ISOLDE, BRAM, CASSIUS],
      },
      { you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  challengedMe: {
    label: "I was challenged: reveal a card",
    view: view({ type: "challengeDefense", act: { type: "tax", actorId: ME }, challengerId: CASSIUS, defenderId: ME, claimedRole: "magnate" }),
  },
  challengedOther: {
    label: "Someone else was challenged",
    view: view(
      { type: "challengeDefense", act: { type: "assassinate", actorId: ISOLDE, targetId: BRAM }, challengerId: BRAM, defenderId: ISOLDE, claimedRole: "shade" },
      { currentPlayerId: ISOLDE },
    ),
  },
  loseInfluenceMe: {
    label: "I must lose an influence",
    view: view(
      { type: "loseInfluence", playerId: ME, reason: "You lost a challenge against Isolde.", next: { kind: "endTurn" } },
      { currentPlayerId: ISOLDE },
    ),
  },
  loseInfluenceOther: {
    label: "Someone else must lose an influence",
    view: view({ type: "loseInfluence", playerId: FENWICK, reason: "Rowan launched a Coup against you.", next: { kind: "endTurn" } }),
  },
  exchangeMe: {
    label: "Exchange: choose cards to keep",
    view: view({ type: "exchange", act: { type: "exchange", actorId: ME }, keepCount: 2, options: ["magnate", "corsair", "warden", "shade"] }, { deckCount: 1 }),
  },
  exchangeOther: {
    label: "Someone else is exchanging",
    view: view({ type: "exchange", act: { type: "exchange", actorId: CASSIUS }, keepCount: 2 }, { currentPlayerId: CASSIUS, deckCount: 1 }),
  },
  oneCardLeft: {
    label: "My turn, one influence already lost",
    view: view(
      { type: "action" },
      {
        players: six(4, [lost("magnate"), up("envoy")]),
        you: { actions: ALL_ACTIONS.filter((a) => a !== "coup"), canChallenge: false, blockOptions: [] },
      },
    ),
  },
  exiled: {
    label: "I am exiled, watching",
    view: view({ type: "action" }, { players: six(0, [lost("magnate"), lost("corsair")]), currentPlayerId: FENWICK }),
  },
  spectator: {
    label: "Spectator (no seat)",
    view: view({ type: "action" }, { youId: null, you: null, currentPlayerId: ISOLDE, players: six().map((p) => (p.id === ME ? { ...p, cards: [down, down] } : p)) }),
  },
  wonByMe: {
    label: "Game over: I won",
    view: view(
      { type: "ended", winnerId: ME },
      {
        players: [
          player(ME, "Rowan", 6, [up("magnate"), lost("corsair")]),
          player(ISOLDE, "Isolde", 3, [lost("shade"), lost("warden")]),
          player(BRAM, "Bram", 7, [lost("envoy"), lost("shade")], true),
          player(CASSIUS, "Cassius", 2, [lost("corsair"), lost("magnate")]),
          player(ODETTE, "Odette", 0, [lost("warden"), lost("envoy")], true),
          player(FENWICK, "Fenwick the Unready", 9, [lost("warden"), lost("envoy")]),
        ],
      },
    ),
  },
  wonByOther: {
    label: "Game over: someone else won (I am not host)",
    view: view(
      { type: "ended", winnerId: FENWICK },
      {
        hostId: ISOLDE,
        currentPlayerId: FENWICK,
        players: [
          player(ME, "Rowan", 1, [lost("magnate"), lost("corsair")]),
          player(ISOLDE, "Isolde", 3, [lost("shade"), lost("warden")]),
          player(FENWICK, "Fenwick the Unready", 9, [up("warden"), up("envoy")]),
        ],
      },
    ),
  },
  twoPlayer: {
    label: "Two players, my turn",
    view: view(
      { type: "action" },
      {
        players: [player(ME, "Rowan", 2, [up("shade"), up("warden")]), player(BRAM, "Bram", 2, [down, down], true)],
        deckCount: 11,
        you: { actions: ["income", "foreignAid", "tax", "steal", "exchange"], canChallenge: false, blockOptions: [] },
      },
    ),
  },
};

const lobbyPlayers = (n: number): PublicPlayer[] =>
  [
    player(ME, "Rowan", 2, []),
    player(ISOLDE, "Isolde", 2, []),
    player(BRAM, "Bram", 2, [], true),
    player(CASSIUS, "Cassius", 2, []),
    player(ODETTE, "Odette", 2, [], true),
    player(FENWICK, "Fenwick the Unready", 2, []),
  ].slice(0, n);

/** Lobby states. Keys are used as ?s=<key> on /dev/lobby. */
export const LOBBY_FIXTURES: Record<string, { label: string; view: GameView }> = {
  host: { label: "Host, 4 players", view: view({ type: "lobby" }, { players: lobbyPlayers(4), currentPlayerId: null }) },
  alone: { label: "Host, alone", view: view({ type: "lobby" }, { players: lobbyPlayers(1), currentPlayerId: null }) },
  full: { label: "Host, full table", view: view({ type: "lobby" }, { players: lobbyPlayers(6), currentPlayerId: null, lastWinnerId: ISOLDE }) },
  guest: { label: "Guest, 3 players", view: view({ type: "lobby" }, { players: lobbyPlayers(3), hostId: ISOLDE, currentPlayerId: null }) },
};

export const DEMO_FLASH = { id: 1, playerId: ISOLDE, role: "magnate" as Role };

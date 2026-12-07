// Hand-written game views for the /dev preview pages (development only). They let every
// screen and phase be seen without playing a real game into that state.
import type { LogEntry } from "./engine";
import type { Role } from "./roles";
import type { GameView, PublicCard, PublicPhase, PublicPlayer } from "./view";

const up = (role: Role): PublicCard => ({ role, revealed: false });
const down: PublicCard = { role: null, revealed: false };
const lost = (role: Role): PublicCard => ({ role, revealed: true });

function player(id: string, name: string, coins: number, cards: PublicCard[], isBot = false): PublicPlayer {
  return { id, name, coins, cards, isBot, alive: cards.some((c) => !c.revealed) };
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
    variant: "base",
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
    notice: null,
    you: { actions: [], canChallenge: false, blockOptions: [] },
    ...over,
  };
}

// ---- The Rival Court ----

const RIVALS: Role[] = ["usurer", "poisoner", "castellan", "brigand", "changeling"];
const MIXED_COURT: Role[] = ["usurer", "shade", "castellan", "corsair", "changeling"];

const RIVAL_LOG: LogEntry[] = [
  { id: 1, text: "The Court: Usurer, Poisoner, Castellan, Brigand, Changeling." },
  { id: 2, text: "The game begins. Rowan goes first." },
  { id: 3, text: "Rowan claims Usurer to Collect." },
  { id: 4, text: "Rowan collects on the ruin of others (+3)." },
  { id: 5, text: "Isolde claims Poisoner and pays 2 to poison Cassius." },
  { id: 6, text: "Cassius is poisoned: at the start of their turn, pay 3 or lose an influence." },
  { id: 7, text: "Bram claims Brigand to waylay Fenwick the Unready." },
];

/** The six-seat table with rival cards: Cassius poisoned (or me, with `mePoisoned`). */
const rivalSix = (myCoins = 5, mePoisoned = false, myCards: PublicCard[] = [up("usurer"), up("changeling")]): PublicPlayer[] => [
  { ...player(ME, "Rowan", myCoins, myCards), ...(mePoisoned ? { poisoned: true } : {}) },
  player(ISOLDE, "Isolde", 3, [down, down]),
  player(BRAM, "Bram", 7, [down, lost("poisoner")], true),
  { ...player(CASSIUS, "Cassius", 2, [down, down]), ...(mePoisoned ? {} : { poisoned: true }) },
  player(ODETTE, "Odette", 0, [lost("castellan"), lost("brigand")], true),
  player(FENWICK, "Fenwick the Unready", 9, [down, down]),
];

/** A Rival Court view, in the all-rivals court unless `over` says otherwise. */
function rival(phase: PublicPhase, over: Partial<GameView> = {}): GameView {
  return view(phase, { variant: "rival-court", court: RIVALS, players: rivalSix(), log: RIVAL_LOG, ...over });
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
    label: "My turn (8 coins, can Coup)",
    view: view({ type: "action" }, { players: six(8), you: { actions: [...ALL_ACTIONS], canChallenge: false, blockOptions: [] } }),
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
  // ---- The Rival Court ----
  rivalTurn: {
    label: "Rivals: my turn, all five rivals in play (Cassius poisoned)",
    view: rival(
      { type: "action" },
      { you: { actions: ["income", "foreignAid", "collect", "poison", "waylay", "masquerade", "masqueradeCourt"], canChallenge: false, blockOptions: [] } },
    ),
  },
  mixedTurn: {
    label: "Rivals: my turn, a mixed court (Usurer, Shade, Castellan, Corsair, Changeling)",
    view: rival(
      { type: "action" },
      {
        court: MIXED_COURT,
        log: LOG,
        players: six(5, [up("usurer"), up("castellan")]).map((p) => (p.id === ODETTE ? { ...p, cards: [lost("castellan"), lost("changeling")] } : p)),
        you: {
          actions: ["income", "foreignAid", "collect", "assassinate", "steal", "masquerade", "masqueradeCourt"],
          canChallenge: false,
          blockOptions: [],
        },
      },
    ),
  },
  respondPoison: {
    label: "Rivals: I am being poisoned (challenge / block with Castellan / allow)",
    view: rival(
      { type: "respondAction", act: { type: "poison", actorId: ISOLDE, targetId: ME }, awaiting: [ME, BRAM, FENWICK], challengeAllowed: true },
      { currentPlayerId: ISOLDE, you: { actions: [], canChallenge: true, blockOptions: ["castellan"] } },
    ),
  },
  antidoteMe: {
    label: "Rivals: I am poisoned at the start of my turn (pay 3 / lose a card)",
    view: rival({ type: "antidote", playerId: ME }, { players: rivalSix(5, true) }),
  },
  antidoteOther: {
    label: "Rivals: someone else is choosing the antidote",
    view: rival({ type: "antidote", playerId: CASSIUS }, { currentPlayerId: CASSIUS }),
  },
  respondCoup: {
    label: "Rivals: I am Couped with 6 coins (ransom with Castellan / take the Coup)",
    view: rival(
      { type: "respondAction", act: { type: "coup", actorId: FENWICK, targetId: ME }, awaiting: [ME], challengeAllowed: false },
      { players: rivalSix(6), currentPlayerId: FENWICK, you: { actions: [], canChallenge: false, blockOptions: ["castellan"] } },
    ),
  },
  ransomChallenge: {
    label: "Rivals: my Coup was ransomed (challenge the Castellan / allow)",
    view: rival(
      {
        type: "respondBlock",
        act: { type: "coup", actorId: ME, targetId: FENWICK },
        block: { blockerId: FENWICK, role: "castellan" },
        awaiting: [ME, ISOLDE, BRAM, CASSIUS],
      },
      { players: rivalSix(0), you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  respondWaylay: {
    label: "Rivals: I am being waylaid (block with Brigand or Changeling)",
    view: rival(
      { type: "respondAction", act: { type: "waylay", actorId: CASSIUS, targetId: ME }, awaiting: [ME], challengeAllowed: false },
      { players: rivalSix(7), currentPlayerId: CASSIUS, you: { actions: [], canChallenge: false, blockOptions: ["brigand", "changeling"] } },
    ),
  },
  respondMasquerade: {
    label: "Rivals: someone masquerades with me",
    view: rival(
      { type: "respondAction", act: { type: "masquerade", actorId: ISOLDE, targetId: ME }, awaiting: [ME, BRAM, CASSIUS, FENWICK], challengeAllowed: true },
      { currentPlayerId: ISOLDE, you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  masqueradeMe: {
    label: "Rivals: Masquerade, choose the card to give",
    view: rival({ type: "masquerade", act: { type: "masquerade", actorId: ME, targetId: ISOLDE } }),
  },
  masqueradeCourtMe: {
    label: "Rivals: Masquerade with the Court, choose the card to give",
    view: rival({ type: "masquerade", act: { type: "masqueradeCourt", actorId: ME } }),
  },
  masqueradeOther: {
    label: "Rivals: someone else is choosing a card to trade",
    view: rival({ type: "masquerade", act: { type: "masquerade", actorId: CASSIUS, targetId: FENWICK } }, { currentPlayerId: CASSIUS }),
  },
  afterMasquerade: {
    label: "Rivals: just after my Masquerade (what I got, and the card I know Isolde holds)",
    view: rival(
      { type: "action" },
      {
        currentPlayerId: ISOLDE,
        players: rivalSix(5, false, [up("usurer"), up("poisoner")]),
        log: [...RIVAL_LOG, { id: 8, text: "Rowan claims Changeling to masquerade with Isolde." }, { id: 9, text: "Rowan trades a card with Isolde." }],
        you: {
          actions: [],
          canChallenge: false,
          blockOptions: [],
          known: [{ playerId: ISOLDE, cardIndex: 1, role: "changeling" }],
          swap: { id: 9, withId: ISOLDE, gave: "changeling", got: "poisoner" },
        },
      },
    ),
  },
  afterCourtMasquerade: {
    label: "Rivals: just after my Masquerade with the Court",
    view: rival(
      { type: "action" },
      {
        currentPlayerId: ISOLDE,
        players: rivalSix(5, false, [up("usurer"), up("castellan")]),
        log: [
          ...RIVAL_LOG,
          { id: 8, text: "Rowan claims Changeling to masquerade with the Court." },
          { id: 9, text: "Rowan trades a card with the Court." },
        ],
        you: { actions: [], canChallenge: false, blockOptions: [], swap: { id: 9, gave: "changeling", got: "castellan" } },
      },
    ),
  },
  rivalEnded: {
    label: "Rivals: game over, I won",
    view: rival(
      { type: "ended", winnerId: ME },
      {
        players: [
          player(ME, "Rowan", 6, [up("castellan"), lost("brigand")]),
          player(ISOLDE, "Isolde", 0, [lost("poisoner"), lost("usurer")]),
          player(BRAM, "Bram", 0, [lost("changeling"), lost("castellan")], true),
        ],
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
  variant: {
    label: "Host, playing a variant",
    view: view({ type: "lobby" }, { players: lobbyPlayers(3), currentPlayerId: null, variant: "sharper-shade-spoils" }),
  },
  hostMixed: {
    label: "Host, Rival Court with a mixed court",
    view: rival({ type: "lobby" }, { players: lobbyPlayers(4), currentPlayerId: null, court: MIXED_COURT, log: [] }),
  },
  guestRivals: {
    label: "Guest, Rival Court: the host picked all rivals",
    view: rival({ type: "lobby" }, { players: lobbyPlayers(3), hostId: ISOLDE, currentPlayerId: null, log: [] }),
  },
};

export const DEMO_FLASH = { id: 1, playerId: ISOLDE, role: "magnate" as Role };

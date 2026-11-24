// Hand-written game views for the /dev preview pages (development only). They let every
// screen and phase be seen without playing a real game into that state.
import type { Flash, LogEntry } from "./engine";
import { ACTIONS, type ActionType, type House, type Role } from "./roles";
import type { GameView, PublicCard, PublicPhase, PublicPlayer } from "./view";

const up = (role: Role): PublicCard => ({ role, revealed: false });
const down: PublicCard = { role: null, revealed: false };
const lost = (role: Role): PublicCard => ({ role, revealed: true });

function player(id: string, name: string, coins: number, cards: PublicCard[], isBot = false, house?: House): PublicPlayer {
  return { id, name, coins, cards, isBot, alive: cards.some((c) => !c.revealed), ...(house ? { house } : {}) };
}

const ME = "me";
const ISOLDE = "p1";
const BRAM = "p2";
const CASSIUS = "p3";
const ODETTE = "p4";
const FENWICK = "p5";

/** Houses alternate from Rowan (who went first): Rose, Thorn, Rose, ... */
const six = (myCoins = 5, myCards: PublicCard[] = [up("magnate"), up("corsair")]): PublicPlayer[] => [
  player(ME, "Rowan", myCoins, myCards, false, "rose"),
  player(ISOLDE, "Isolde", 3, [down, down], false, "thorn"),
  player(BRAM, "Bram", 7, [down, lost("shade")], true, "rose"),
  player(CASSIUS, "Cassius", 2, [down, down], false, "thorn"),
  player(ODETTE, "Odette", 0, [lost("warden"), lost("confessor")], true, "rose"),
  player(FENWICK, "Fenwick the Unready", 9, [down, down], false, "thorn"),
];

const LOG: LogEntry[] = [
  { id: 1, text: "The game begins. Rowan goes first." },
  { id: 2, text: "With the Rose: Rowan, Bram, Odette. With the Thorn: Isolde, Cassius, Fenwick the Unready." },
  { id: 3, text: "Isolde claims Magnate to collect Tax." },
  { id: 4, text: "Bram challenges Isolde's Magnate." },
  { id: 5, text: "Isolde reveals Magnate and wins the challenge." },
  { id: 6, text: "Bram loses influence: Shade is revealed." },
  { id: 7, text: "Isolde collects Tax (+3)." },
  { id: 8, text: "Cassius pays 2 into the Alms box to sway Odette." },
];

const ALL_ACTIONS: ActionType[] = ["income", "foreignAid", "coup", "defect", "sway", "pilfer", "tax", "assassinate", "steal", "consult", "question", "denounce"];
const BUT = (...not: ActionType[]) => ALL_ACTIONS.filter((a) => !not.includes(a));

/** The players I may aim each targeted action at, as the engine would work them out. */
function targetsFor(players: PublicPlayer[], actions: ActionType[]): Partial<Record<ActionType, string[]>> {
  const me = players.find((p) => p.id === ME);
  const alive = players.filter((p) => p.alive);
  const ffa = alive.every((p) => p.house === alive[0]?.house);
  const out: Partial<Record<ActionType, string[]>> = {};
  for (const a of actions) {
    if (!ACTIONS[a].needsTarget || !me) continue;
    out[a] = alive.filter((p) => p.id !== ME && (!ACTIONS[a].hostile || ffa || p.house !== me.house)).map((p) => p.id);
  }
  return out;
}

function view(phase: PublicPhase, over: Partial<GameView> = {}): GameView {
  const v: GameView = {
    code: "DEMO",
    version: 42,
    youId: ME,
    hostId: ME,
    players: six(),
    deckCount: 3,
    alms: 3,
    freeForAll: false,
    currentPlayerId: ME,
    phase,
    log: LOG,
    lastWinnerId: null,
    flash: null,
    you: { actions: [], canChallenge: false, blockOptions: [] },
    ...over,
  };
  if (v.you && !v.you.targets) v.you = { ...v.you, targets: targetsFor(v.players, v.you.actions) };
  return v;
}

/** Everyone left with the Rose: a free-for-all. */
const ffaPlayers = (): PublicPlayer[] => [
  player(ME, "Rowan", 4, [up("shade"), up("warden")], false, "rose"),
  player(ISOLDE, "Isolde", 3, [down, lost("corsair")], false, "rose"),
  player(BRAM, "Bram", 6, [down, down], true, "rose"),
  player(CASSIUS, "Cassius", 0, [lost("magnate"), lost("corsair")], false, "thorn"),
];

const CLEAN_FLASH: Flash = { id: 99, playerId: ISOLDE, role: "shade", roles: ["shade", "warden"], kind: "clean" };
const PILFER_LOG: LogEntry[] = [
  ...LOG,
  { id: 9, text: "Isolde claims to hold no Magnate and reaches for the Alms box (3 coins)." },
  { id: 10, text: "Rowan challenges Isolde's Pilfer: Isolde must hold no Magnate." },
  { id: 11, text: "Isolde shows Shade and Warden: no Magnate. Isolde wins the challenge." },
];

const DENOUNCE_LOG: LogEntry[] = [
  ...LOG,
  { id: 9, text: "Rowan claims Confessor to question Isolde." },
  { id: 10, text: "Rowan looks at Isolde's left card." },
  { id: 11, text: "Rowan hands the card back to Isolde." },
  { id: 12, text: "Rowan takes 1 coin for the Question (+1)." },
  { id: 13, text: "Rowan claims Confessor and pays 5 to denounce Fenwick the Unready as a Magnate." },
  { id: 14, text: "Rowan denounces Fenwick the Unready as a Magnate." },
];

/** What Rowan saw when Questioning: Isolde's left card. Rowan's eyes only. */
const KNOWN = [{ playerId: ISOLDE, cardIndex: 0, role: "magnate" as Role }];

/** Every in-game state worth looking at. Keys are used as ?s=<key> on /dev/table. */
export const TABLE_FIXTURES: Record<string, { label: string; view: GameView; ui?: { targeting?: ActionType; naming?: string } }> = {
  myTurn: {
    label: "My turn (5 coins)",
    view: view({ type: "action" }, { you: { actions: BUT("coup"), canChallenge: false, blockOptions: [] } }),
  },
  myTurnPoor: {
    label: "My turn (1 coin)",
    view: view(
      { type: "action" },
      { players: six(1), alms: 0, you: { actions: ["income", "foreignAid", "defect", "tax", "steal", "consult", "question"], canChallenge: false, blockOptions: [] } },
    ),
  },
  myTurnRich: {
    label: "My turn (8 coins, can Coup)",
    view: view({ type: "action" }, { players: six(8), alms: 6, you: { actions: [...ALL_ACTIONS], canChallenge: false, blockOptions: [] } }),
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
      { currentPlayerId: FENWICK, you: { actions: [], canChallenge: true, blockOptions: ["corsair", "confessor"] } },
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
      { type: "respondAction", act: { type: "foreignAid", actorId: CASSIUS }, awaiting: [ME, ISOLDE, BRAM, FENWICK], challengeAllowed: false },
      { currentPlayerId: CASSIUS, you: { actions: [], canChallenge: false, blockOptions: ["magnate"] } },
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
        block: { blockerId: FENWICK, role: "confessor" },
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
  consultOther: {
    label: "Consult: someone else is consulting the Court",
    view: view({ type: "exchange", act: { type: "consult", actorId: CASSIUS }, keepCount: 2 }, { currentPlayerId: CASSIUS, deckCount: 1 }),
  },
  oneCardLeft: {
    label: "My turn, one influence already lost",
    view: view(
      { type: "action" },
      {
        players: six(4, [lost("magnate"), up("confessor")]),
        you: { actions: BUT("coup"), canChallenge: false, blockOptions: [] },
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
          player(BRAM, "Bram", 7, [lost("confessor"), lost("shade")], true),
          player(CASSIUS, "Cassius", 2, [lost("corsair"), lost("magnate")]),
          player(ODETTE, "Odette", 0, [lost("warden"), lost("confessor")], true),
          player(FENWICK, "Fenwick the Unready", 9, [lost("warden"), lost("confessor")]),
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
          player(FENWICK, "Fenwick the Unready", 9, [up("warden"), up("confessor")]),
        ],
      },
    ),
  },
  twoPlayer: {
    label: "Two players, my turn",
    view: view(
      { type: "action" },
      {
        players: [player(ME, "Rowan", 2, [up("shade"), up("warden")], false, "rose"), player(BRAM, "Bram", 2, [down, down], true, "thorn")],
        deckCount: 11,
        alms: 0,
        you: { actions: ["income", "foreignAid", "defect", "sway", "tax", "steal", "consult", "question"], canChallenge: false, blockOptions: [] },
      },
    ),
  },

  // ---------------- Rose & Thorn
  freeForAll: {
    label: "Houses: free-for-all (everyone left is a Rose), my turn",
    view: view(
      { type: "action" },
      { players: ffaPlayers(), freeForAll: true, alms: 5, deckCount: 6, you: { actions: BUT("coup"), canChallenge: false, blockOptions: [] } },
    ),
  },
  foreignAidOwnHouse: {
    label: "Houses: my own house takes Foreign Aid (no block offered)",
    view: view(
      { type: "respondAction", act: { type: "foreignAid", actorId: BRAM }, awaiting: [ISOLDE, CASSIUS, FENWICK], challengeAllowed: false },
      { currentPlayerId: BRAM },
    ),
  },
  respondPilfer: {
    label: "Pilfer: someone claims no Magnate (challenge / allow)",
    view: view(
      { type: "respondAction", act: { type: "pilfer", actorId: ISOLDE }, awaiting: [ME, BRAM, CASSIUS, FENWICK], challengeAllowed: true },
      { currentPlayerId: ISOLDE, alms: 3, you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  pilferCaughtMe: {
    label: "Pilfer: I was caught holding a Magnate (choose a card to lose)",
    view: view(
      { type: "challengeDefense", act: { type: "pilfer", actorId: ME }, challengerId: FENWICK, defenderId: ME, claimedRole: "magnate", inverted: true },
      { alms: 3 },
    ),
  },
  pilferCaughtOther: {
    label: "Pilfer: someone else caught holding a Magnate",
    view: view(
      { type: "challengeDefense", act: { type: "pilfer", actorId: ISOLDE }, challengerId: ME, defenderId: ISOLDE, claimedRole: "magnate", inverted: true },
      { currentPlayerId: ISOLDE, alms: 3 },
    ),
  },
  pilferClean: {
    label: "Pilfer: challenged and clean, hand shown (open with the reveal overlay)",
    view: view(
      { type: "loseInfluence", playerId: ME, reason: "You lost a challenge against Isolde.", next: { kind: "continueAction", act: { type: "pilfer", actorId: ISOLDE } } },
      { currentPlayerId: ISOLDE, alms: 3, flash: CLEAN_FLASH, log: PILFER_LOG },
    ),
  },
  respondQuestionMe: {
    label: "Question: I am being questioned (challenge / allow)",
    view: view(
      { type: "respondAction", act: { type: "question", actorId: CASSIUS, targetId: ME }, awaiting: [ME, ISOLDE, BRAM, FENWICK], challengeAllowed: true },
      { currentPlayerId: CASSIUS, you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  examineMe: {
    label: "Question: I look at their random card (leave / make them swap, +1 either way)",
    view: view({ type: "examine", act: { type: "question", actorId: ME, targetId: FENWICK }, cardIndex: 1, role: "shade" }),
  },
  examineMine: {
    label: "Question: my card is being examined",
    view: view({ type: "examine", act: { type: "question", actorId: CASSIUS, targetId: ME }, cardIndex: 0 }, { currentPlayerId: CASSIUS }),
  },
  examineOther: {
    label: "Question: someone else looks at a third player's card (marked on the seat)",
    view: view({ type: "examine", act: { type: "question", actorId: ISOLDE, targetId: CASSIUS }, cardIndex: 1 }, { currentPlayerId: ISOLDE }),
  },
  knownMarker: {
    label: "Notes: I know one of Isolde's cards (marker on her seat), my turn",
    view: view({ type: "action" }, { you: { actions: BUT("coup"), canChallenge: false, blockOptions: [], known: KNOWN } }),
  },
  denounceTarget: {
    label: "Denounce: choose a target",
    view: view({ type: "action" }, { you: { actions: BUT("coup"), canChallenge: false, blockOptions: [], known: KNOWN } }),
    ui: { targeting: "denounce" },
  },
  denounceName: {
    label: "Denounce: name a character (no note on the target)",
    view: view({ type: "action" }, { you: { actions: BUT("coup"), canChallenge: false, blockOptions: [], known: KNOWN } }),
    ui: { targeting: "denounce", naming: FENWICK },
  },
  denounceNameSeen: {
    label: "Denounce: name a character (I saw one of the target's cards)",
    view: view({ type: "action" }, { you: { actions: BUT("coup"), canChallenge: false, blockOptions: [], known: KNOWN } }),
    ui: { targeting: "denounce", naming: ISOLDE },
  },
  respondDenounceMe: {
    label: "Denounce: I am denounced as a Magnate and hold one (challenge / allow)",
    view: view(
      { type: "respondAction", act: { type: "denounce", actorId: CASSIUS, targetId: ME, role: "magnate" }, awaiting: [ME, ISOLDE, BRAM, FENWICK], challengeAllowed: true },
      { currentPlayerId: CASSIUS, you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  respondDenounceMeMiss: {
    label: "Denounce: I am denounced as a Shade and hold none",
    view: view(
      { type: "respondAction", act: { type: "denounce", actorId: CASSIUS, targetId: ME, role: "shade" }, awaiting: [ME, ISOLDE, BRAM, FENWICK], challengeAllowed: true },
      { currentPlayerId: CASSIUS, you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  respondDenounceOther: {
    label: "Denounce: someone denounces a third player (challenge / allow)",
    view: view(
      { type: "respondAction", act: { type: "denounce", actorId: ISOLDE, targetId: BRAM, role: "corsair" }, awaiting: [ME, BRAM, CASSIUS, FENWICK], challengeAllowed: true },
      { currentPlayerId: ISOLDE, you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  denounceHit: {
    label: "Denounce: a hit (Fenwick loses his Magnate)",
    view: view(
      { type: "action" },
      {
        currentPlayerId: ISOLDE,
        players: six(0).map((p) => (p.id === FENWICK ? { ...p, cards: [down, lost("magnate")] } : p)),
        log: [...DENOUNCE_LOG, { id: 15, text: "Fenwick the Unready loses influence: Magnate is revealed." }],
        you: { actions: [], canChallenge: false, blockOptions: [], known: KNOWN },
      },
    ),
  },
  denounceMiss: {
    label: "Denounce: a miss (Fenwick is no Magnate)",
    view: view(
      { type: "action" },
      {
        currentPlayerId: ISOLDE,
        players: six(0),
        log: [...DENOUNCE_LOG, { id: 15, text: "Fenwick the Unready is no Magnate. The 5 coins are lost." }],
        you: { actions: [], canChallenge: false, blockOptions: [], known: KNOWN },
      },
    ),
  },
  consultMe: {
    label: "Consult: keep 2 of 3",
    view: view({ type: "exchange", act: { type: "consult", actorId: ME }, keepCount: 2, options: ["magnate", "corsair", "warden"] }, { deckCount: 2 }),
  },
  consultOneCard: {
    label: "Consult on my last card: keep 1 of 2",
    view: view(
      { type: "exchange", act: { type: "consult", actorId: ME }, keepCount: 1, options: ["confessor", "shade"] },
      { players: six(4, [lost("magnate"), up("confessor")]), deckCount: 2 },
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

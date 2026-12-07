// Rose & Thorn views for the /dev preview pages (development only), spread into TABLE_FIXTURES.
// "rt*" keys play "rose-thorn"; "rtc*" keys play "rose-thorn-confessor" (the reworked Confessor).
import type { Flash, LogEntry } from "../engine";
import { ACTIONS, type ActionType, type Role } from "../roles";
import type { VariantId } from "../variant";
import type { GameView, KnownCard, PublicCard, PublicPhase, PublicPlayer } from "../view";
import { actionsOf, isHostile, type House } from "./roseThorn";

const up = (role: Role): PublicCard => ({ role, revealed: false });
const down: PublicCard = { role: null, revealed: false };
const lost = (role: Role): PublicCard => ({ role, revealed: true });

function player(id: string, name: string, coins: number, cards: PublicCard[], house: House, isBot = false): PublicPlayer {
  return { id, name, coins, cards, isBot, alive: cards.some((c) => !c.revealed), house };
}

const ME = "me";
const ISOLDE = "p1";
const BRAM = "p2";
const CASSIUS = "p3";
const ODETTE = "p4";
const FENWICK = "p5";

/** Houses alternate from Rowan (who went first): Rose, Thorn, Rose, ... */
const six = (myCoins = 5, myCards: PublicCard[] = [up("magnate"), up("corsair")]): PublicPlayer[] => [
  player(ME, "Rowan", myCoins, myCards, "rose"),
  player(ISOLDE, "Isolde", 3, [down, down], "thorn"),
  player(BRAM, "Bram", 7, [down, lost("shade")], "rose", true),
  player(CASSIUS, "Cassius", 2, [down, down], "thorn"),
  player(ODETTE, "Odette", 0, [lost("warden"), lost("confessor")], "rose", true),
  player(FENWICK, "Fenwick the Unready", 9, [down, down], "thorn"),
];

/** Everyone left with the Rose: a free-for-all. */
const ffaPlayers = (): PublicPlayer[] => [
  player(ME, "Rowan", 4, [up("shade"), up("warden")], "rose"),
  player(ISOLDE, "Isolde", 3, [down, lost("corsair")], "rose"),
  player(BRAM, "Bram", 6, [down, down], "rose", true),
  player(CASSIUS, "Cassius", 0, [lost("magnate"), lost("corsair")], "thorn"),
];

const LOG: LogEntry[] = [
  { id: 1, text: "The game begins. Rowan goes first." },
  { id: 2, text: "With the Rose: Rowan, Bram, Odette. With the Thorn: Isolde, Cassius, Fenwick the Unready." },
  { id: 3, text: "Isolde collects Tax (+3)." },
  { id: 4, text: "Odette now stands with the Rose." },
];

/** The players I may aim each targeted action at, as the engine would work them out. */
function targetsFor(players: PublicPlayer[], actions: ActionType[]): Partial<Record<ActionType, string[]>> {
  const me = players.find((p) => p.id === ME);
  const alive = players.filter((p) => p.alive);
  const ffa = alive.every((p) => p.house === alive[0]?.house);
  const out: Partial<Record<ActionType, string[]>> = {};
  for (const a of actions) {
    if (!ACTIONS[a].needsTarget || !me) continue;
    out[a] = alive.filter((p) => p.id !== ME && (!isHostile(a) || ffa || p.house !== me.house)).map((p) => p.id);
  }
  return out;
}

function view(variant: VariantId, phase: PublicPhase, over: Partial<GameView> = {}): GameView {
  const v: GameView = {
    code: "DEMO",
    variant,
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
    notice: null,
    you: { actions: [], canChallenge: false, blockOptions: [] },
    ...over,
  };
  if (v.you && !v.you.targets) v.you = { ...v.you, targets: targetsFor(v.players, v.you.actions) };
  return v;
}

const turn = (variant: VariantId, known?: KnownCard[]) => ({
  actions: actionsOf({ variant }).filter((a) => a !== "coup"),
  canChallenge: false,
  blockOptions: [],
  ...(known ? { known } : {}),
});

const CLEAN_FLASH: Flash = { id: 99, playerId: ISOLDE, role: "shade", roles: ["shade", "warden"], kind: "clean" };

/** What Rowan saw when Questioning: Isolde's left card. Rowan's eyes only. */
const KNOWN: KnownCard[] = [{ playerId: ISOLDE, cardIndex: 0, role: "magnate" }];

const RT: VariantId = "rose-thorn";
const RTC: VariantId = "rose-thorn-confessor";

export const ROSE_THORN_FIXTURES: Record<string, { label: string; view: GameView; ui?: { targeting?: ActionType; naming?: string } }> = {
  rtMyTurn: {
    label: "Rose & Thorn: my turn (house actions, Confessor)",
    view: view(RT, { type: "action" }, { you: turn(RT) }),
  },
  rtTargetSteal: {
    label: "Rose & Thorn: choose a Steal target (my house is protected)",
    view: view(RT, { type: "action" }, { you: turn(RT) }),
    ui: { targeting: "steal" },
  },
  rtFreeForAll: {
    label: "Rose & Thorn: free-for-all (everyone left is a Rose)",
    view: view(RT, { type: "action" }, { players: ffaPlayers(), freeForAll: true, alms: 5, deckCount: 6, you: turn(RT) }),
  },
  rtRespondPilfer: {
    label: "Rose & Thorn: Pilfer, someone claims no Magnate",
    view: view(
      RT,
      { type: "respondAction", act: { type: "pilfer", actorId: ISOLDE }, awaiting: [ME, BRAM, CASSIUS, FENWICK], challengeAllowed: true },
      { currentPlayerId: ISOLDE, you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  rtPilferCaught: {
    label: "Rose & Thorn: Pilfer, I was caught holding a Magnate",
    view: view(RT, { type: "challengeDefense", act: { type: "pilfer", actorId: ME }, challengerId: FENWICK, defenderId: ME, claimedRole: "magnate", inverted: true }),
  },
  rtPilferClean: {
    label: "Rose & Thorn: Pilfer challenged and clean (open with the reveal overlay)",
    view: view(
      RT,
      { type: "loseInfluence", playerId: ME, reason: "You lost a challenge against Isolde.", next: { kind: "continueAction", act: { type: "pilfer", actorId: ISOLDE } } },
      {
        currentPlayerId: ISOLDE,
        flash: CLEAN_FLASH,
        log: [
          ...LOG,
          { id: 5, text: "Rowan challenges Isolde's Pilfer: Isolde must hold no Magnate." },
          { id: 6, text: "Isolde shows Shade and Warden: no Magnate. Isolde wins the challenge." },
        ],
      },
    ),
  },
  rtStealBlock: {
    label: "Rose & Thorn: I am stolen from (block as Corsair or Confessor)",
    view: view(
      RT,
      { type: "respondAction", act: { type: "steal", actorId: FENWICK, targetId: ME }, awaiting: [ME, BRAM, ODETTE], challengeAllowed: true },
      { currentPlayerId: FENWICK, you: { actions: [], canChallenge: true, blockOptions: ["corsair", "confessor"] } },
    ),
  },
  rtShowCard: {
    label: "Rose & Thorn: I am Questioned, show a card",
    view: view(RT, { type: "showCard", act: { type: "question", actorId: CASSIUS, targetId: ME } }, { currentPlayerId: CASSIUS }),
  },
  rtExamineMe: {
    label: "Rose & Thorn: I see the card shown (leave / make them swap)",
    view: view(RT, { type: "examine", act: { type: "question", actorId: ME, targetId: FENWICK }, cardIndex: 1, role: "shade" }),
  },
  rtConsultOther: {
    label: "Rose & Thorn: someone else is consulting the Court",
    view: view(RT, { type: "exchange", act: { type: "consult", actorId: CASSIUS }, keepCount: 2 }, { currentPlayerId: CASSIUS, deckCount: 2 }),
  },
  rtConsultMe: {
    label: "Rose & Thorn: Consult, keep 2 of 3",
    view: view(RT, { type: "exchange", act: { type: "consult", actorId: ME }, keepCount: 2, options: ["magnate", "corsair", "warden"] }, { deckCount: 2 }),
  },
  rtcMyTurn: {
    label: "Reworked Confessor: my turn (Denounce), I know one of Isolde's cards",
    view: view(RTC, { type: "action" }, { players: six(6), you: turn(RTC, KNOWN) }),
  },
  rtcExamineMe: {
    label: "Reworked Confessor: I look at a random card (+1 either way)",
    view: view(RTC, { type: "examine", act: { type: "question", actorId: ME, targetId: FENWICK }, cardIndex: 1, role: "shade" }),
  },
  rtcExamineOther: {
    label: "Reworked Confessor: someone looks at a third player's card",
    view: view(RTC, { type: "examine", act: { type: "question", actorId: ISOLDE, targetId: BRAM }, cardIndex: 0 }, { currentPlayerId: ISOLDE }),
  },
  rtcDenounceName: {
    label: "Reworked Confessor: Denounce, name a character (I saw one of the target's cards)",
    view: view(RTC, { type: "action" }, { players: six(6), you: turn(RTC, KNOWN) }),
    ui: { targeting: "denounce", naming: ISOLDE },
  },
  rtcRespondDenounceMe: {
    label: "Reworked Confessor: I am denounced as a Magnate and hold one",
    view: view(
      RTC,
      { type: "respondAction", act: { type: "denounce", actorId: CASSIUS, targetId: ME, role: "magnate" }, awaiting: [ME, BRAM, ODETTE], challengeAllowed: true },
      { currentPlayerId: CASSIUS, you: { actions: [], canChallenge: true, blockOptions: [] } },
    ),
  },
  rtcDenounceMiss: {
    label: "Reworked Confessor: a Denounce misses",
    view: view(
      RTC,
      { type: "action" },
      {
        currentPlayerId: ISOLDE,
        log: [
          ...LOG,
          { id: 5, text: "Isolde denounces Bram as a Magnate." },
          { id: 6, text: "Bram is no Magnate. The 5 coins are lost." },
        ],
      },
    ),
  },
};

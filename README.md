# Treason

A multiplayer bluffing card game for 2–6 players, played in the browser with a join code.
Built with Next.js and deployed on Vercel, with game state in Upstash Redis.

## Characters: the Rival Court

Every game plays exactly five characters, three cards each, one for each **seat** at court. Each
seat has a classic holder and a rival; the host picks one per seat in the lobby (a new lobby starts
on a random mix, a rematch keeps the court). Blocks belong to the seat, so they work whichever
character holds it: the **Coin** blocks Foreign Aid, the **Shield** blocks killing (Assassinate,
Poison), the **Hand** and the **Whisper** block theft (Steal, Waylay).

| Seat | Character | Action | Counteraction |
| --- | --- | --- | --- |
| Coin | Magnate | Tax: take 3 coins | Blocks Foreign Aid |
| Coin | Usurer | Collect: take 2 coins, +1 per face-up card on the table (max 5) | Blocks Foreign Aid |
| Blade | Shade | Assassinate: pay 3, target loses an influence | — |
| Blade | Poisoner | Poison: pay 2; at the start of the target's next turn they pay 3 or lose an influence | — |
| Shield | Warden | — | Blocks killing |
| Shield | Castellan | Ransom: when Couped with 4+ coins, pay 4 to turn it away (a claim, challengeable) | Blocks killing |
| Hand | Corsair | Steal: take 2 coins from a player | Blocks theft |
| Hand | Brigand | Waylay: take half a player's coins, rounded up (max 4) | Blocks theft |
| Whisper | Envoy | Exchange: draw 2 from the Court, return 2 | Blocks theft |
| Whisper | Changeling | Masquerade: give a player one of your cards, take one of theirs at random | Blocks theft |

General actions: Income (+1), Foreign Aid (+2, blockable by the Coin character), Coup (pay 7;
mandatory at 10+ coins; only a Castellan's Ransom can stop it).

Poison is public and shown on the seat; it cannot be doubled up, it still works if the Poisoner
is exiled, it lapses if its target is, and it is dealt with before anything else on the target's
turn (even a forced Coup). After a Masquerade each side privately knows the card it handed over;
that knowledge is shown only to them, and only until that card changes.

## Bots

The host can seat bots in the lobby. They bluff, they call bluffs on judgement, and they are
never certain unless the cards make it so:

- Every choice is weighed in coins and then drawn at random with better options more likely, so
  the same position does not always get the same move. Each bot also rolls its own temperament
  (appetite for bluffing, readiness to challenge) when it sits down.
- To judge a claim they count cards (their own hand plus everything face up) and read the table:
  what you have claimed before, whether you took a hit you could have blocked, whether you have
  been caught, whether you are claiming more characters than you have cards. They never see a
  hidden card. That public memory lives in `lib/dossier.ts`.
- They adapt: a table that never challenges gets bluffed more, and a known liar gets called more.

`npm run sim` plays bot games at every table size over several courts (Classic, all Rivals, each
single rival, random) and prints how often bots bluff, how often bluffs
and honest claims get called, how cards are lost, and win rates against the old honest bot
(`scripts/legacyBot.ts`) and against scripted players. Use it after any rules change; the
numbers the bots' judgement rests on are in `TUNE` at the top of `lib/bots.ts`.

## Changing the rules

- `lib/roles.ts` — characters, seats, actions, costs, the seat block rules, starting coins, player limits, and the tunable rival numbers.
- `lib/engine.ts` — the turn/challenge/block state machine (server only).
- `lib/view.ts` — what each player is allowed to see.
- `lib/bots.ts` — bot decisions; `lib/dossier.ts` — the public table memory they read.
- `lib/variant.ts` — names a rules variant and lists its changes (shown on the home page and in the reference).
- `components/cards/` — the cards: frame (`CardFace`), back (`CardBack`), and one illustrated portrait per character in `portraits/` (see the README there).
- `components/game/` — the screens: table, seats, prompt, reference chart, lobby. `components/GameClient.tsx` only owns polling and state.
- `app/styles/` — one stylesheet per area; `theme.css` holds the palette and shared primitives.
- `tests/engine.test.ts` — rules tests (`npm test`); `tests/rivals.test.ts` covers the court and the rivals.

## Running locally

```bash
npm install
npm run dev
```

Without Redis env vars the server keeps games in memory, which is fine for local play.

UI previews (development only): `/dev` lists every table and lobby state rendered from fixtures in `lib/devFixtures.ts`, and `/dev/cards` shows all card and coin art at every size. `npm run gallery` writes the same art gallery to `preview/gallery.html` without a dev server.

## Deploying

1. Import the repo into Vercel.
2. In the Vercel project, add **Upstash for Redis** from the Marketplace (Storage tab) and connect it to the project. This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. Redeploy.

Clients poll every ~1.2s while the tab is visible (5s when hidden). Each poll costs one Redis command.

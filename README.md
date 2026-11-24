# Treason

A multiplayer bluffing card game for 2–6 players, played in the browser with a join code.
Built with Next.js and deployed on Vercel, with game state in Upstash Redis.

## Characters

| Character | Action | Counteraction |
| --- | --- | --- |
| Magnate | Tax: take 3 coins | Blocks Foreign Aid |
| Shade | Assassinate: pay 3, target loses an influence | — |
| Corsair | Steal: take 2 coins from a player | Blocks stealing |
| Confessor | Question: look at one of a player's face-down cards, chosen at random; leave it, or make them swap it with the Court; then take 1 coin. Denounce: pay 5 and name a character; if the target holds it face down they lose it, if not the coins are lost and the whole table learns they hold none. Consult: draw 1 from the Court, return 1 | Blocks stealing |
| Warden | — | Blocks assassination |

General actions: Income (+1), Foreign Aid (+2, blockable by Magnate), Coup (pay 7, unblockable; mandatory at 10+ coins).

### Rose & Thorn: Confessor reworked (this branch's rules variant)

- **Houses.** Every player sits with the Rose or the Thorn, in public, alternating around the table from whoever goes first. You may not Coup, Assassinate, Steal from, Question or Denounce a player of your own house, nor block their Foreign Aid. Challenges are never restricted. When everyone still in the game shares one house it is a free-for-all and nothing is restricted.
- **Defect** (pay 1): change your own house. **Sway** (pay 2): change any other player's house. Neither is a claim; neither can be challenged or blocked. The coins go into the **Alms box**.
- **Pilfer**: take every coin in the Alms box, claiming you hold no Magnate. Anyone may challenge: holding a Magnate, you lose a card and the coins stay; holding none, you show your hand, shuffle it into the Court, draw fresh cards, the challenger loses a card and you take the coins.
- The **Confessor**, Keeper of Secrets, replaces the Envoy (the Envoy's art stays in the repo, unused). It blocks stealing and has three actions:
  - **Question** (free): the game picks one of the target's face-down cards at random and only you see it. The table sees which card it was. Leave it with them (you remember it until it changes), or make them swap it with the Court. Either way you then take 1 coin. A Question caught as a bluff pays nothing.
  - **Denounce** (pay 5): name any character of the Court. If the target holds it face down they lose that card, face up. If not, nothing happens to them, your coins are gone, and the table now knows they held none of it. It can be challenged like any claim (a caught bluff costs a card and refunds the 5) but never blocked. If the target challenges and loses, the card they give up for the challenge may not be the one named, while they hold another: the Denounce still goes ahead after it.
  - **Consult**: draw 1 from the Court, return 1.
- What you saw by Questioning is your private note: the table marks that card for you alone until it is swapped, consulted away, replaced after proving a claim, redrawn after a Pilfer, or lost.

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

`npm run sim` plays a few thousand bot games and prints how often bots bluff, how often bluffs
and honest claims get called, how cards are lost, and win rates against the old honest bot
(`scripts/legacyBot.ts`) and against scripted players. Use it after any rules change; the
numbers the bots' judgement rests on are in `TUNE` at the top of `lib/bots.ts`.

## Changing the rules

- `lib/roles.ts` — characters, actions, costs, who can block what, starting coins, player limits.
- `lib/engine.ts` — the turn/challenge/block state machine (server only).
- `lib/view.ts` — what each player is allowed to see.
- `lib/bots.ts` — bot decisions; `lib/dossier.ts` — the public table memory they read.
- `lib/variant.ts` — names a rules variant and lists its changes (shown on the home page and in the reference).
- `components/cards/` — the cards: frame (`CardFace`), back (`CardBack`), and one illustrated portrait per character in `portraits/` (see the README there).
- `components/game/` — the screens: table, seats, prompt, reference chart, lobby. `components/GameClient.tsx` only owns polling and state.
- `app/styles/` — one stylesheet per area; `theme.css` holds the palette and shared primitives.
- `tests/engine.test.ts` — rules tests (`npm test`).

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

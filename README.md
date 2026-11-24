# Treason

A multiplayer bluffing card game for 2–6 players, played in the browser with a join code.
Built with Next.js and deployed on Vercel, with game state in Upstash Redis.

## Characters

| Character | Action | Counteraction |
| --- | --- | --- |
| Magnate | Tax: take 3 coins | Blocks Foreign Aid |
| Shade | Assassinate: pay 3, target loses an influence | — |
| Corsair | Steal: take 2 coins from a player | Blocks stealing |
| Envoy | Exchange: draw 2 from the Court, return 2 | Blocks stealing |
| Warden | — | Blocks assassination |

General actions: Income (+1), Foreign Aid (+2, blockable by Magnate), Coup (pay 7; mandatory at 10+ coins; only Bulwark below can stop it).

### Variant: Twins (`twin-claims`)

A player with two face-down cards may claim to hold a **pair** (two of the same character) for a
stronger power. A pair claim can be challenged like any claim. It is proven only by holding both:
they are shown, shuffled back into the Court and replaced, and the challenger loses a card. Failing
that, the claimant loses one card of their choice and the action (or block) fails.

| Pair | Power | Effect |
| --- | --- | --- |
| Two Magnates | Windfall | Take 5 coins. Not blockable. |
| Two Shades | Ambush | Pay 3, target loses an influence. Cannot be blocked. |
| Two Corsairs | Plunder | Take up to 4 coins from a player. Blocked by Corsair or Envoy, like Steal. |
| Two Envoys | Grand Exchange | Draw up to 4 from the Court, keep 2. |
| Two Wardens | Bulwark (block) | A Coup aimed at you fails. The attacker's 7 coins stay spent. |

A Coup aimed at a player with two cards now waits for that player alone to allow it or claim
Bulwark; nobody can challenge the Coup itself, but anyone may challenge the Bulwark. A caught
Bulwark bluff costs a card for the lie and then the Coup takes the other. A Coup at a player on
their last card lands at once.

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

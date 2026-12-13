# Treason

A multiplayer bluffing card game for 2–6 players, played in the browser with a join code.
Built with Next.js and deployed on Vercel, with game state in Upstash Redis.

Play it at **https://treason.vercel.app**.

## Playing

1. Enter your name, pick a **game mode** and create a game, or type a friend's code to join theirs.
2. In the lobby the host can seat bots, change the mode, and start once two or more players are in.
3. Take one action per turn. Anyone may challenge a character claim; the loser of a challenge
   loses an influence (a card). Lose both cards and you are exiled. The last player standing wins.

**Leaving.** The Leave button in the top bar takes you back to the home page, after asking first.
- If only bots would be left, the game ends.
- Otherwise you are exiled on the spot and both your cards are turned face up.
- Everyone sees a banner: "[name] left the game."
- Whatever was waiting on you moves on, and a host who leaves hands the host role to the next human.
- Players who left are not seated in the rematch.

## Characters (Classic)

| Character | Action | Counteraction |
| --- | --- | --- |
| Magnate | Tax: take 3 coins | Blocks Foreign Aid |
| Shade | Assassinate: pay 3, target loses an influence | — |
| Corsair | Steal: take 2 coins from a player | Blocks stealing |
| Envoy | Exchange: draw 2 from the Court, return 2 | Blocks stealing |
| Warden | — | Blocks assassination |

**General actions:**
- Income: take 1 coin.
- Foreign Aid: take 2 coins. A Magnate can block it.
- Coup: pay 7, and the target loses an influence. It cannot be blocked, and you must Coup at 10+ coins.

**Blocking a steal** is one claim: "Corsair or Envoy". You don't say which you hold, and a challenge
is won by showing either. Cards drawn from the Court are picked at random every time, with a
cryptographic random source.

## Game modes

Pick a mode on the home page. The choice is remembered, and a link can open one directly:
`/?mode=twins`. The host can still change the mode in the lobby, and the mode's rules are shown in
the lobby and in the in-game reference.

| Mode | id | What changes |
| --- | --- | --- |
| Classic | `base` | The rules above. |
| Sharper Shade | `sharper-shade` | A blocked assassination costs nothing. |
| Sharper Shade with Spoils | `sharper-shade-spoils` | Blocked assassinations are refunded, and the Shade loots the exiled. |
| Bounty | `bounty` | Exposing a bluff pays; everyone's claims are on show. |
| Sealed Coups | `sealed-coups` | One cheap Coup each; after that a Coup costs 10. |
| Costly Coups | `costly-coups` | Every Coup costs 10. |
| Twins | `twins` | Claim a pair of one character for a stronger power. |
| Rose & Thorn | `rose-thorn` | Two houses, an Alms box, and the Confessor. |
| Rose & Thorn: Confessor reworked | `rose-thorn-confessor` | Rose & Thorn with a paid Question and the Denounce. |
| The Rival Court | `rival-court` | Five new rivals: pick who holds each seat at court. |

The full rules of every mode, which files implement each one, and how to add a mode are in
[docs/modes.md](docs/modes.md).

## Bots

The host can seat bots in the lobby. They bluff, they call bluffs on judgement, and they are
never certain unless the cards make it so:

- Every choice is weighed in coins and then drawn at random with better options more likely, so
  the same position does not always get the same move. Each bot also rolls its own temperament
  (appetite for bluffing, readiness to challenge) when it sits down.
- To judge a claim they count cards (their own hand plus everything face up) and read the table:
  what you have claimed before, whether you took a hit you could have blocked, whether you have
  been caught, whether you are claiming more characters than you have cards. They never see a
  hidden card unless the rules show it to them (a Masquerade, or a Confessor's Question). That
  public memory lives in `lib/dossier.ts`.
- They adapt: a table that never challenges gets bluffed more, and a known liar gets called more.
- **How much they lie and call.**
  - In bot-only games at 3–4 players they bluff on roughly 40% of their claims, and catch about
    a fifth of other bots' bluffs.
  - With only two players left they play tighter.
  - The settings that control this are `TUNE.reluctance`, `TUNE.zeal` and `TUNE.distrust` in
    `lib/bots.ts`.
- **They take their time.**
  - Each bot move waits about 2.2–3 seconds, depending on the phase, plus up to 0.6 s of
    randomness, so a person can follow what happened.
  - Change it with `BOT_DELAY_MS` and `BOT_JITTER_MS` in `lib/bots.ts`.

`npm run sim` plays a few thousand bot-only games. It prints:
- how often bots bluff;
- how often bluffs and honest claims get called;
- how cards are lost;
- win rates against the old honest bot (`scripts/legacyBot.ts`) and against scripted players.

Use it after any rules change. The numbers the bots' judgement rests on are in `TUNE` at the top
of `lib/bots.ts`. Add `variant=<id>` to play one mode, `only=self` to skip the head-to-head tables,
and `detail` to split claims by action. The header of `scripts/sim.ts` lists every option.

## Code map

| Path | What it holds |
| --- | --- |
| `lib/roles.ts` | Characters, actions, costs, who can block what, starting coins, player limits. |
| `lib/variant.ts` | The game modes: ids, names, blurbs and rules text. |
| `lib/rules.ts` | What a mode changes, as functions of the game: `courtRoles`, `actionsInPlay`, `blockersOf`, `blockScope`, `costOf`, `roleInfo`. The engine, bots and screens ask these instead of reading `lib/roles.ts` directly. |
| `lib/variants/` | Mode-specific rules and data (one file per mode family; see [docs/modes.md](docs/modes.md)). |
| `lib/engine.ts` | The turn/challenge/block state machine, Court draws, leaving (server only). |
| `lib/view.ts` | What each player is allowed to see. |
| `lib/bots.ts`, `lib/dossier.ts` | Bot decisions, pacing and tuning; the public table memory they read. |
| `lib/store.ts`, `app/api/` | Game storage (Redis, or memory locally) and the HTTP API. |
| `components/game/` | The screens: home-page mode picker (`VariantPicker`), lobby, table, seats, prompt, reference chart. `components/game/variants/` holds each mode's own pieces. |
| `components/GameClient.tsx` | Polling, state, leaving and the notice banner. |
| `components/cards/` | The cards: frame (`CardFace`), back (`CardBack`), and one illustrated portrait per character in `portraits/` (see the README there). |
| `app/styles/` | One stylesheet per area; `theme.css` holds the palette and shared primitives. |
| `tests/` | `npm test`: engine and bot tests, plus one file per mode. |
| `scripts/` | `sim.ts` (bot statistics), `smoke.ts` (a full game over HTTP), `gallery.tsx` (card art preview). |

## Running locally

```bash
npm install
npm run dev
```

Without Redis env vars the server keeps games in memory, which is fine for local play.

Checks:

```bash
npm test
```

```bash
npm run typecheck
```

```bash
npm run sim -- 300 variant=twins only=self
```

`npm run smoke -- http://localhost:3000 3 rival-court` creates a game through the HTTP API, seats
3 bots, and plays it to the end from the human seat in the mode given (default `base`). For The
Rival Court a fifth argument picks the court: `rivals`, `classic` or `random`.

UI previews (development only):
- `/dev` lists every table and lobby state, in every mode, rendered from fixtures in
  `lib/devFixtures.ts` and `lib/variants/roseThornFixtures.ts`.
- `/dev/cards` shows all card and coin art at every size.
- `npm run gallery` writes the same art gallery to `preview/gallery.html` without a dev server.

## Deploying

The Vercel project is connected to this repository: every push to `main` deploys to production at
https://treason.vercel.app.

To set up a new deployment:

1. Import the repo into Vercel.
2. In the Vercel project, add **Upstash for Redis** from the Marketplace (Storage tab) and connect it to the project. This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. Redeploy.

Clients poll every ~1.2s while the tab is visible (5s when hidden). Each poll costs one Redis command.

See [CHANGELOG.md](CHANGELOG.md) for what changed and when.

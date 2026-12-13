# Game modes

Every game is played under one mode, chosen when it is created and changeable by the host in the
lobby. The mode is stored on the game (`Game.variant`) and never changes once play starts.

- **Choosing one.** The home page lists every mode (`components/game/VariantPicker.tsx`). It
  remembers the last choice in `localStorage` (`treason:variant`) and reads `?mode=<id>` from the
  URL, so `https://treason.vercel.app/?mode=rival-court` opens with The Rival Court selected.
- **In the lobby** the host's mode menu sends the move `{ type: "setVariant", variant }`. Everyone
  else sees the mode's name and rules.
- **In play** the reference chart (Reference, in the top bar) shows the characters and actions of the
  mode in play, followed by its extra rules.

The rules text below is the same text the game shows; it lives in `lib/variant.ts`.

## Classic — `base`

The original five characters (Magnate, Shade, Corsair, Envoy, Warden) and the general actions
(Income, Foreign Aid, Coup). See the [README](../README.md#characters-classic). Every other mode
starts from these rules.

## Sharper Shade — `sharper-shade`

- A blocked assassination costs nothing: the Shade gets the 3 coins back.

## Sharper Shade with Spoils — `sharper-shade-spoils`

- A blocked assassination costs nothing: the Shade gets the 3 coins back.
- An assassination that exiles its target gives the Shade all of that player's coins.

## Bounty — `bounty`

- Expose a bluff and collect a bounty of 3 coins: from the liar's purse as far as it goes, the
  Treasury paying the rest.
- Claims on show: each seat lists the characters that player has claimed since their hand last
  changed.

## Sealed Coups — `sealed-coups`

- Everyone starts with one Coup seal, shown on their seat.
- A Coup with a seal costs 7 and breaks the seal. Without one a Coup costs 10.
- Broken seals never come back.
- At 10+ coins you must still Coup, so a kill is always in reach.

## Costly Coups — `costly-coups`

- No Coup seals are dealt: every Coup costs 10 coins, not 7.
- At 10+ coins you must still Coup.

## Twins — `twins`

With two face-down cards you may claim a **pair** of one character for a stronger power:

| Pair | Power |
| --- | --- |
| Two Magnates | Windfall: take 5 coins. Cannot be blocked. |
| Two Shades | Ambush: pay 3, the target loses a card. Cannot be blocked. |
| Two Corsairs | Plunder: take up to 4 coins from a player. Blocked like Steal. |
| Two Envoys | Grand Exchange: draw 4 from the Court, keep 2. |
| Two Wardens | Bulwark: block a Coup aimed at you. The 7 coins stay spent. |

A pair is proven only by showing both cards. Fail and you lose one card, as for any claim.

## Rose & Thorn — `rose-thorn`

- **Houses.** Everyone sits with the Rose or the Thorn, in the open.
  - You may not Coup, Assassinate, Steal from, Question or block your own house.
  - That limit lifts once everyone left is in one house.
- **Changing house.** Neither move can be challenged or blocked.
  - Defect (pay 1) changes your own house.
  - Sway (pay 2) changes another player's house.
- **The Alms box.** The coins paid to Defect and Sway go into the Alms box.
  - Pilfer takes the whole box.
  - It claims you hold *no* Magnate, and anyone may challenge it.
- **The Confessor replaces the Envoy.** It blocks stealing, and has two actions:
  - Consult: draw 1 from the Court, return 1.
  - Question: see one card of a player, and maybe make them swap it.

## Rose & Thorn: Confessor reworked — `rose-thorn-confessor`

Rose & Thorn, with these changes:

- **The houses** work as in Rose & Thorn, and you may not Denounce your own house either.
- **Question** shows you one of a player's cards, drawn at random. You may make them swap it, and
  you take 1 coin.
- **Denounce** (Confessor, pay 5): name a character.
  - If the target holds it, they lose it.
  - If not, the coins are lost and the table learns they hold none.
- **Consult** still draws 1 and returns 1.

## The Rival Court — `rival-court`

The court has five **seats**: Coin, Blade, Shield, Hand and Whisper.
- Each seat has a classic character and a rival. The host picks one per seat in the lobby, or
  leaves a random mix.
- Blocks go by seat: whoever holds the Hand seat blocks stealing, whichever character that is.

| Seat | Classic | Rival | Rival's power |
| --- | --- | --- | --- |
| Coin | Magnate | Usurer | Collect 2 coins, +1 per lost card on the table, up to 5. Blocks Foreign Aid. |
| Blade | Shade | Poisoner | Pay 2 to poison a player. At the start of their next turn they pay 3 or lose a card. |
| Shield | Warden | Castellan | Blocks killing. When Couped, pay 4 to turn the Coup away (a claim, so it can be challenged). |
| Hand | Corsair | Brigand | Waylay takes half a player's coins, rounded up, up to 4. Blocks theft. |
| Whisper | Envoy | Changeling | Masquerade: give a player, or the Court, a card of yours for one of theirs, at random. Blocks theft. |

**What the Changeling learns.**
- With a player: you choose the card you give, and take one of theirs at random. Each of you sees
  the card you gave and the card you got, so each now knows one card the other holds.
- With the Court: you give one of your cards back and draw one at random.

## Where each mode lives

All modes share one engine. The shared code reads the mode through a few functions, so most rules
changes never touch the engine directly:

- **`lib/variant.ts`** defines the modes, with their ids, names, blurbs and rules text.
  - `variantOf(g)` gives a game's mode.
  - `plays(g, ...ids)` tests for one or more modes.
- **`lib/rules.ts`** answers the per-mode questions. The engine, the bots and the screens call these
  instead of reading `lib/roles.ts` directly:

  | Function | What it answers |
  | --- | --- |
  | `courtRoles(g)` | The characters in the deck. |
  | `courtSize(g)` | The number of cards in the deck. |
  | `actionsInPlay(g)` | The actions a player may take. |
  | `blockersOf(g, action)` | The characters that can block an action. |
  | `blockScope(g, action)` | Who may block an action. |
  | `costOf(g, action, player)` | What an action costs. |
  | `roleInfo(g, role)` | A character's name and wording. |

Where a mode needs more than that, its own code is in these files:

| Mode | Rules and data | Screens | Tests |
| --- | --- | --- | --- |
| Sharper Shade (both) | `lib/variants/shade.ts` | — | `tests/shade.test.ts` |
| Bounty | `lib/variants/bounty.ts` | `components/game/variants/Bounty.tsx` | `tests/bounty.test.ts` |
| Sealed / Costly Coups | `lib/variants/coups.ts` | `components/game/variants/SealMark.tsx` | `tests/coups.test.ts` |
| Twins | `lib/variants/twins.ts`, `lib/variants/twinsBots.ts` | `components/game/variants/Twins.tsx` | `tests/twins.test.ts` |
| Rose & Thorn (both) | `lib/variants/roseThorn.ts`, `lib/variants/roseThornFixtures.ts` | `components/game/variants/RoseThorn.tsx`, `Houses.tsx` | `tests/rose-thorn.test.ts`, `tests/rose-thorn-bots.test.ts` |
| The Rival Court | `lib/variants/rivalCourt.ts` | `components/game/variants/RivalCourt.tsx`, `CourtPicker.tsx` | `tests/rivals.test.ts` |

`lib/engine.ts`, `lib/bots.ts` and `lib/view.ts` branch on the mode where a rule adds a phase or a
choice: for example, the Poisoner's antidote, the Masquerade, or the Confessor's Question. Each
mode-specific field on `Game` is commented with the mode it belongs to.

## Adding a mode

1. **Define the mode.** In `lib/variant.ts`:
   - Add the id to `VariantId`.
   - Add an entry to `VARIANTS` with its name, blurb and rules.
   - Add the id to `VARIANT_ORDER`, which sets its place on the home page.

   The picker, the lobby and the reference chart pick the new mode up from there.
2. **Express the rules.** Use the functions in `lib/rules.ts` where you can. Put anything bigger in
   a new `lib/variants/<mode>.ts`, and have the engine call into it behind `plays(g, "<id>")`, so
   no other mode is affected.
3. **Teach the bots.** `lib/bots.ts` already reads the rules functions. A new action or phase also
   needs a decision there, or a bot will stall on it. `npm run sim -- 300 variant=<id> only=self`
   reports stuck games and how the bots play the mode.
4. **Add the screens.** Put mode-only pieces in `components/game/variants/`, and render nothing
   outside that mode. For preview states, add fixtures to `lib/devFixtures.ts` so they appear
   under `/dev`.
5. **Test it.**
   - Add `tests/<mode>.test.ts`.
   - Run `npm test` and `npm run typecheck`.
   - With `npm run dev` running, run `npm run smoke -- http://localhost:3000 3 <id>`. It plays a
     full game over HTTP.

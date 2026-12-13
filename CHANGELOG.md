# Changelog

## 2026-12-07: All modes in one game

Live at https://treason.vercel.app.

### Game modes

The rule variants used to live on separate branches. They are now one game, and the mode is
chosen per game:

- A mode picker on the home page, remembered between visits. A link can open a mode directly
  with `/?mode=<id>`.
- The host can change the mode in the lobby, and everyone sees its rules there and in the
  reference chart.
- The ten modes:
  - Classic
  - Sharper Shade
  - Sharper Shade with Spoils
  - Bounty
  - Sealed Coups
  - Costly Coups
  - Twins
  - Rose & Thorn
  - Rose & Thorn: Confessor reworked
  - The Rival Court

  See [docs/modes.md](docs/modes.md) for the rules of each.

The old variant branches (`assassin-buff`, `new-cards` and the rest) are retired: everything
they held is on `main`.

### Fixes (GitHub issues)

- **#1 Blocking stealing.**
  - A steal is blocked with a single "Block as Corsair or Envoy" claim. In Rose & Thorn it reads
    "Corsair or Confessor"; in The Rival Court it names whichever characters hold the Hand and Whisper seats.
  - A challenge is won by showing either character.
- **#2 Challenging actions UI.**
  - The "Call the bluff" line under each prompt is gone.
  - Allow is now the green button.
- **#3 Leave game.**
  - A Leave button in the top bar, with a confirmation.
  - Leaving mid-game exiles you and reveals your cards.
  - If only bots would remain, the game ends instead.
  - Every screen shows "[name] left the game."
  - The host role passes on to the next human, and players who left are not seated in the
    rematch.
- **#4 Changeling.** In The Rival Court, the Masquerade can also trade with the Court: give one of
  your cards back and draw one at random.
- **#5 Reaching the modes.** Choose the mode from the home page, as above.
- **#6 Bluffing logic.** Bots now bluff more often and call each other's bluffs more often.
  - In bot-only simulations at 3–4 players:
    - Bluffs went from about 32% of claims to about 40%.
    - Bot-on-bot calls went from about 14% to about 22%.
- **#7 Bots too fast.** Each bot move now waits about 2.2–3 seconds, depending on the phase, plus
  some randomness.
- **#8 Shuffling.** Cards drawn from the Court (exchanges, replacements after a challenge) are now
  picked at random with a cryptographic random source. Repeated exchanges no longer offer the
  same cards.

### Other

- Fixed a hydration error in the Magnate, Castellan and Usurer portraits. Computed SVG coordinates
  are now rounded.
- `npm run sim` and `npm run smoke` take a mode argument (`variant=<id>` and the third argument
  respectively).
- Documentation: an updated README, the new [docs/modes.md](docs/modes.md), and the six new
  characters in the [portrait guide](components/cards/portraits/README.md).

## 2026-11-15: First release

Treason, a multiplayer bluffing card game: five characters, join codes, bots, Upstash Redis
storage, deployed on Vercel.

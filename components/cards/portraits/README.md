# Character portraits

One file per character, each exporting `<Name>Portrait`: an original inline-SVG illustration of a
**person**. `index.ts` maps roles to portraits; `CardFace` (the card) and `RoleAvatar` (the round
medallion) render them. To add a character, draw a portrait to this contract and register it.

## Technical contract

- `export function XPortrait()` returns exactly one
  `<svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">`.
  No `width`/`height` attributes (CSS sizes it). No required props.
- Paint the whole 200x250 canvas. No transparent areas.
- The same drawing is cropped three ways, so place things accordingly:

  | Use | What is visible |
  | --- | --- |
  | Card in hand (with rules text) | x 0-200, y 0-185. The name banner covers everything below y = 175. |
  | Compact card (small sizes) | x 13-187, y 0-250. The name banner covers everything below y = 215. |
  | Round avatar | the square x 50-150, y 20-120, shown as a circle. |

  So: the **head** (top of hair or hat down to the chin) sits inside x 55-145, y 22-122, centred on
  x = 100, with the **eyes near y = 72-80**. Tall hats may poke a little above the square. Everything
  that identifies the character (face, headwear, signature prop, hands) stays inside x 16-184,
  y 6-170. Below y = 170 the costume simply continues to the bottom edge; nothing important lives there.
- Self-contained: no external images or fonts, no `<text>`, `<image>` or `<foreignObject>`, and no
  reliance on outside CSS.
- **No SVG `<filter>`s.** A dozen cards are on screen and animating at once. Get softness from
  gradients and opacity.
- Ids must be unique per instance (the same portrait is rendered many times on a page):
  `const id = useId();` and prefix every gradient / clipPath id, e.g. `` id={`${id}-skin`} ``.
- Budget: roughly 120-260 elements, file under ~450 lines. Group with `<g>` and a comment per region
  (background, body, head, face, headwear, prop, lighting).
- **Round computed numbers.** Coordinates worked out in code (`Math.atan2`, `Math.cos`, points along
  a curve) can print differently on the server and in the browser, which breaks hydration. Round
  them before they reach an attribute: `const r = (v: number) => Math.round(v * 1000) / 1000;`.

## House style (every portrait must look like one set by one artist)

- **Stylised painterly-vector bust portrait**, the kind of character art a premium modern card game
  ships: confident simplified shapes, a strong silhouette, believable anatomy underneath, dramatic
  light. Not emoji, not cartoon mascots, not clip-art, not chibi, not photo-real.
- Forms are built from layered flat shapes plus a few linear / radial gradients. **No outlines.**
  Line work only for small accents (lash line, the parting of the lips, embroidery, stitching).
- **Three values everywhere**: base, shadow, highlight, with fairly crisp plane edges (cel-style),
  plus one soft gradient across each big form.
- **The face** carries the card. Head about 62-70 units wide and 85-95 tall.
  - Eyes: almond shapes; the white slightly tinted (never pure white); iris with a darker rim; pupil;
    one small specular highlight at upper-left; the upper lid a darker, thicker shape. Brows are
    tapered shapes and carry the expression.
  - Nose: a shadow plane down the side away from the light, a soft shadow under the tip, a small
    highlight on the bridge. No outlines, no nostril dots.
  - Mouth: darker upper lip, lighter lower lip with a small highlight, a thin dark shape for the
    parting. Give it an expression.
  - Planes: a shadow shape down the far side of the face and under the jaw onto the neck; a warm
    highlight on the forehead and near cheekbone.
- **Lighting is identical on every card**: warm key light from the **upper left**; a thin, bright
  **rim light on the right edge** of the head, hat and shoulder in the character's accent colour;
  the right side of the face is the shadow side. A soft radial glow in the accent colour sits behind
  the head to pop the silhouette off the background.
- **Palette**: dominated by the character's `color` (deep) and `accent` (bright) from `lib/roles.ts`,
  plus skin, one or two neutrals, and metallic gold where it suits. About 8-10 hues in total, each
  with its shadow and highlight. The background is darker and less saturated than the figure, and
  darkest in the corners.
- **Background**: a simple setting that says who they are, in 3-5 big shapes with a sense of depth.
  Nothing detailed enough to compete with the face.
- **Composition**: head-and-shoulders to mid-chest, body turned slightly, face toward the viewer with
  eye contact. Shoulders run off the left and right edges. One hand or prop in frame is welcome.
- **It must read at 64px wide.** Silhouette, colour and headwear do that work. Check the `sm` card and
  the 28px avatar, not just the large render.

## The cast

The five classic characters are in every mode. The Confessor replaces the Envoy in Rose & Thorn,
and the five rivals hold seats in The Rival Court (see [docs/modes.md](../../../docs/modes.md)).

| Character | Who they are |
| --- | --- |
| **Magnate**, Master of the Treasury (purple / gold) | A fabulously rich merchant-prince who taxes the realm. Man in his 50s, deep brown skin, heavy-lidded and self-satisfied, trimmed grey-white beard. Plum velvet robe with a broad gold-embroidered collar, a heavy gold chain of office, a soft velvet cap with a jewelled brooch. A ringed hand turning a gold coin, or coin stacks at his elbow. Behind him: a treasury vault arch, stacked coin and strongbox silhouettes, warm gold glow. |
| **Shade**, Knife in the Dark (charcoal / blood red) | An assassin. Woman in her late 20s, pale cool skin, sharp cheekbones, cold grey-green eyes and a level stare, a thin scar through one brow. Deep hood up, shadowing the brow; a dark cloth mask over nose and mouth is allowed and often reads best. A slim dagger held upright in a gloved hand beside her face, the blade catching a red glint. Behind her: night rooftops and spires, a large crescent or blood moon, drifting fog. Near-black blues and charcoals; red is the only saturated colour. |
| **Corsair**, Scourge of the Coast (navy / cyan) | A pirate captain. Man in his 40s, sun-weathered olive-tan skin, black beard with a braid or two, a roguish grin with a gold tooth, an eyepatch, a gold hoop earring. Navy tricorn hat with cyan trim and a feather; long coat with brass buttons, open white shirt, a sash. A cutlass hilt over the shoulder. Behind him: stormy sea and sky in navy and teal, rigging and a billowing sail. |
| **Envoy**, Voice of the Crown (green / lime-gold) | A diplomat. Woman in her 30s-40s, warm golden-tan skin, dark hair in an elegant high bun held by two gold pins and a small jade ornament, a composed knowing smile, one brow slightly raised. High-collared emerald silk robe with lime-gold embroidery. She holds a rolled parchment scroll with a red wax seal and ribbon at chest height. Behind her: a palace interior, a tall arched window or columns, soft lime-gold daylight, hanging banners. |
| **Warden**, Shield of the Court (crimson / ivory-steel) | The guard who stops assassins. Woman in her 40s, dark brown skin, stern and unblinking, strong jaw, a scar on the cheek, silver-streaked black hair in tight braids pulled back. Steel gorget and pauldrons with ivory highlights over a crimson surcoat; an open-faced helm or a steel circlet. The rim of a large crimson-and-ivory shield in the lower foreground. Behind her: fortress battlements or a portcullis, crimson banners, cold ivory sky. |
| **Confessor**, Keeper of Secrets (umber / amber) | Rose & Thorn's interrogator. A gaunt priest in his 60s, grey stubble, dark skullcap with the cowl pushed back. Umber habit with an amber-stitched stole and pendant; a lit taper held at his chest. Behind him: the lattice of a confessional screen, glowing. |
| **Usurer**, Profits from Ruin (deep teal / copper) | The Rival Court's Coin seat. A moneylender in her late 50s: teal headwrap, round copper spectacles, fur-trimmed coat and a chain of keys, weighing coins on a small balance. Behind her: shelves of pledges. |
| **Poisoner**, Slow Cup (plum / mint) | The Blade seat. The court's most charming cupbearer: a young man with glossy black curls and a too-sweet smile, offering a jewelled goblet that breathes a thread of mint vapour, one hand on his heart with a tiny vial between the fingers. Behind him: a candlelit banquet hall. |
| **Castellan**, Keeper of the Gate (slate / torch orange) | The Shield seat. A broad, grey-bearded fortress commander in a slate quilted gambeson and mail collar, a torch raised beside his face, a ring of iron keys at his shoulder. Behind him: the half-raised portcullis of his gatehouse. |
| **Brigand**, Terror of the King's Road (brown / ember) | The Hand seat. A highway robber in her 30s: wide-brimmed slouch hat with one long ember feather, wild auburn hair, freckles, a lopsided grin, kerchief round her neck, leather jerkin and a cloak thrown back. A fat stolen purse dangles from her raised gloved fist. Behind her: a forest road at dusk, a leaning signpost, an ember sunset. |
| **Changeling**, Face of Many (indigo / pink) | The Whisper seat. An androgynous impostor in indigo court dress, lifting a porcelain half-mask away from a calm face. Behind them: a hall of mirrors that reflect someone not quite the same. |

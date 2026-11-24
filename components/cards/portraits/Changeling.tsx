import { useId } from "react";

/**
 * Changeling, Face of Many: an androgynous impostor in indigo court dress, lifting a porcelain
 * half-mask away from a calm face, in a hall of mirrors that reflect someone not quite the same.
 * Contract and house style: ./README.md (200x250, key light upper left, pink rim light right).
 */

const C = {
  // character colours (lib/roles.ts)
  indigo: "#2a2f6b",
  indigoDk: "#161a42",
  indigoDeep: "#0d1030",
  indigoHi: "#454c9c",
  pink: "#ff8ad8",
  pinkDk: "#b8479c",
  pinkHi: "#ffc6ec",
  // skin: cool pale with a lilac cast
  skin: "#e4d5e3",
  skinHi: "#f7eef5",
  skinDk: "#ab96bd",
  skinDeep: "#76629a",
  lip: "#a76a92",
  lipLo: "#c98fb0",
  // silver-white hair
  hair: "#d7d9ea",
  hairHi: "#f6f7fd",
  hairDk: "#9c9fc6",
  hairDeep: "#5f6398",
  // porcelain
  china: "#ebe5f1",
  chinaHi: "#fdfbff",
  chinaDk: "#a9a2c6",
  // mirror frames: dull silver
  frame: "#47497a",
  frameHi: "#9a9cc8",
};

export function ChangelingPortrait() {
  const id = useId();
  const u = (n: string) => `${id}-${n}`;
  const url = (n: string) => `url(#${u(n)})`;
  const face =
    "M100 39 C82 39 70.5 51 69.5 66 C68.5 80 69.5 90 72 98.5 C74.5 106.5 83 113.5 91.5 116.6 C95 117.8 105 117.8 108.5 116.6 C117 113.5 125.5 106.5 128 98.5 C130.5 90 131.5 80 130.5 66 C129.5 51 118 39 100 39 Z";
  const eyeL = "M79.5 77 C83 73.4 90 73 94.5 76.6 C91 79.6 84 80 79.5 77 Z";
  const eyeR = "M120.5 77 C117 73.4 110 73 105.5 76.6 C109 79.6 116 80 120.5 77 Z";

  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#10122c" />
          <stop offset="0.55" stopColor="#1c1f48" />
          <stop offset="1" stopColor="#0c0d24" />
        </linearGradient>
        <linearGradient id={u("glass")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2c306e" />
          <stop offset="0.5" stopColor="#1f2254" />
          <stop offset="1" stopColor="#14163a" />
        </linearGradient>
        <linearGradient id={u("sheen")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c9c6ff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#c9c6ff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#c9c6ff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={u("glow")} cx="100" cy="72" r="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.pink} stopOpacity="0.5" />
          <stop offset="0.45" stopColor={C.pink} stopOpacity="0.1" />
          <stop offset="1" stopColor={C.pink} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("vig")} cx="100" cy="92" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.48" stopColor="#05051a" stopOpacity="0" />
          <stop offset="1" stopColor="#05051a" stopOpacity="0.85" />
        </radialGradient>
        <radialGradient id={u("ghost")} cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor="#8f8fd8" stopOpacity="0.38" />
          <stop offset="1" stopColor="#8f8fd8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("ghostPink")} cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor="#e07ac8" stopOpacity="0.3" />
          <stop offset="1" stopColor="#e07ac8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("skin")} cx="86" cy="62" r="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.skinHi} />
          <stop offset="0.5" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinDk} />
        </radialGradient>
        <linearGradient id={u("hair")} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={C.hairHi} />
          <stop offset="0.5" stopColor={C.hair} />
          <stop offset="1" stopColor={C.hairDk} />
        </linearGradient>
        <linearGradient id={u("coat")} x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0" stopColor={C.indigoHi} />
          <stop offset="0.5" stopColor={C.indigo} />
          <stop offset="1" stopColor={C.indigoDk} />
        </linearGradient>
        <linearGradient id={u("china")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.chinaHi} />
          <stop offset="0.55" stopColor={C.china} />
          <stop offset="1" stopColor={C.chinaDk} />
        </linearGradient>
        <radialGradient id={u("sock")}>
          <stop offset="0" stopColor={C.skinDeep} stopOpacity="0.55" />
          <stop offset="0.6" stopColor={C.skinDeep} stopOpacity="0.25" />
          <stop offset="1" stopColor={C.skinDeep} stopOpacity="0" />
        </radialGradient>
        <clipPath id={u("face")}>
          <path d={face} />
        </clipPath>
        <clipPath id={u("eyeL")}>
          <path d={eyeL} />
        </clipPath>
        <clipPath id={u("eyeR")}>
          <path d={eyeR} />
        </clipPath>
      </defs>

      {/* ---------- background: hall of mirrors, ghost reflections, pink glow ---------- */}
      <g>
        <rect width="200" height="250" fill={url("wall")} />
        {/* centre mirror, far back behind the head */}
        <path d="M60 250 V44 C60 18 78 4 100 4 C122 4 140 18 140 44 V250 Z" fill={C.frame} opacity="0.5" />
        <path d="M65 250 V46 C65 22 80 10 100 10 C120 10 135 22 135 46 V250 Z" fill="#232758" />
        {/* left mirror */}
        <path d="M2 250 V50 C2 24 14 10 30 10 C46 10 58 24 58 50 V250 Z" fill={C.frame} />
        <path d="M8 250 V52 C8 30 18 17 30 17 C42 17 52 30 52 52 V250 Z" fill={url("glass")} />
        <ellipse cx="30" cy="50" rx="22" ry="30" fill={url("ghost")} />
        {/* a reflection that is not quite them: head tilted, hair cropped short */}
        <g fill="#7476c6" opacity="0.32">
          <path d="M8 120 C10 98 20 88 30 86 C40 88 50 98 52 118 V160 H8 Z" />
          <ellipse cx="30" cy="54" rx="10.5" ry="13.5" transform="rotate(-12 30 54)" />
          <path d="M19 52 C18 40 24 33 31 33 C39 33 43 40 42 48 C38 42 30 40 22 46 Z" />
          <rect x="26" y="64" width="8" height="24" />
        </g>
        <g fill="#7476c6" opacity="0.14" transform="translate(3 1)">
          <ellipse cx="30" cy="54" rx="10.5" ry="13.5" transform="rotate(-12 30 54)" />
          <path d="M8 120 C10 98 20 88 30 86 C40 88 50 98 52 118 V160 H8 Z" />
        </g>
        <path d="M8 70 L40 17 H52 L14 100 Z" fill={url("sheen")} />
        <path d="M3 50 C3 26 14 12 30 11" stroke={C.frameHi} strokeWidth="1.4" fill="none" opacity="0.7" />
        {/* right mirror */}
        <path d="M142 250 V54 C142 28 154 14 170 14 C186 14 198 28 198 54 V250 Z" fill={C.frame} />
        <path d="M148 250 V56 C148 34 158 21 170 21 C182 21 192 34 192 56 V250 Z" fill={url("glass")} />
        <ellipse cx="170" cy="62" rx="22" ry="32" fill={url("ghostPink")} />
        {/* another not-quite-them: head tilted the other way, hair grown long */}
        <g fill="#8a5ea8" opacity="0.24">
          <path d="M148 132 C150 108 160 98 170 96 C180 98 190 108 192 130 V170 H148 Z" />
          <path d="M156 92 C154 70 156 46 170 42 C184 46 186 70 184 92 C180 96 160 96 156 92 Z" transform="rotate(10 170 62)" />
        </g>
        <g fill="#c792d6" opacity="0.2">
          <ellipse cx="170" cy="62" rx="10" ry="13" transform="rotate(10 170 62)" />
        </g>
        <g fill="#8a5ea8" opacity="0.1" transform="translate(-3 1)">
          <path d="M148 132 C150 108 160 98 170 96 C180 98 190 108 192 130 V170 H148 Z" />
          <ellipse cx="170" cy="62" rx="12" ry="15" transform="rotate(10 170 62)" />
        </g>
        <path d="M150 80 L178 21 H190 L154 104 Z" fill={url("sheen")} />
        <path d="M197 54 C197 30 188 16 172 15" stroke={C.pink} strokeWidth="1.4" fill="none" opacity="0.6" />
        <rect width="200" height="250" fill={url("glow")} />
        <rect width="200" height="250" fill={url("vig")} />
      </g>

      {/* ---------- hair, back mass ---------- */}
      <g>
        <path d="M63 113 C59 92 59 64 65 49 C71 35 85 27 100 27 C115 27 129 35 135 49 C141 64 141 92 137 113 Z" fill={C.hairDk} />
        <path d="M135 52 C140 66 140 92 137 112 L134.6 112 C137.6 92 137.6 68 133 54 Z" fill={C.pink} opacity="0.9" />
      </g>

      {/* ---------- body: coat, high collar with pink lining ---------- */}
      <g>
        <path d="M0 250 V176 C8 164 24 156 44 150 C58 146 70 142 80 136 H120 C130 142 146 146 160 150 C178 156 192 164 200 174 V250 Z" fill={url("coat")} />
        <path d="M160 150 C178 156 192 164 200 174 V179 C192 168 178 160 160 153 Z" fill={C.pink} opacity="0.9" />
        <path d="M0 196 C10 180 26 170 44 164 C30 174 18 186 10 206 Z" fill={C.indigoHi} opacity="0.5" />
        <path d="M170 166 C182 178 188 200 188 250 H200 V190 C194 178 184 170 170 166 Z" fill={C.indigoDeep} opacity="0.6" />
        {/* fold planes */}
        <path d="M58 168 C66 190 70 220 68 250 H58 C62 222 62 194 58 168 Z" fill={C.indigoHi} opacity="0.35" />
        <path d="M68 166 C76 190 80 222 80 250 H72 C73 222 72 194 68 166 Z" fill={C.indigoDeep} opacity="0.5" />
        <path d="M134 164 C140 190 142 222 140 250 H150 C152 220 148 190 140 166 Z" fill={C.indigoDeep} opacity="0.5" />
        {/* pink-piped front edges */}
        <path d="M96 150 C97 184 97 218 96 250 H99 C100 218 100 184 99 150 Z" fill={C.pinkDk} opacity="0.8" />
        {/* collar: pink lining behind the neck */}
        <path d="M74 104 C84 110 116 110 126 104 L128 146 H72 Z" fill={C.pinkDk} />
        <path d="M118 108 C122 107 124 105.6 126 104 L128 146 H118 Z" fill="#7a2c6c" />
        {/* neck */}
        <path d="M89 104 L88 140 H112 L111 104 Z" fill={C.skin} />
        <path d="M104 106 L111 104 L112 140 H102 C106 128 106 116 104 106 Z" fill={C.skinDk} />
        <path d="M88 104 C94 116 106 118 112 104 V122 C104 126 96 126 88 122 Z" fill={C.skinDeep} opacity="0.5" />
        {/* dark stock tight round the throat */}
        <path d="M87 126 C94 129 106 129 113 126 L116 146 H84 Z" fill={C.indigoDeep} />
        <path d="M87 126 C94 129 106 129 113 126 L113.4 128.4 C106 131 94 131 86.8 128.4 Z" fill={C.indigoHi} />
        {/* collar: front wings */}
        <path d="M70 102 C66 118 66 136 72 152 C82 154 92 152 100 146 C94 140 88 130 84 112 Z" fill={C.indigo} />
        <path d="M130 102 C134 118 134 136 128 152 C118 154 108 152 100 146 C106 140 112 130 116 112 Z" fill={C.indigoDk} />
        <path d="M70 102 C74 106 79 109 84 112 C88 130 94 140 100 146 L97.6 147.6 C91 141 85 131 81.6 114 C77 111.6 73 107 70 102 Z" fill={C.pink} />
        <path d="M130 102 C126 106 121 109 116 112 C112 130 106 140 100 146 L102.4 147.6 C109 141 115 131 118.4 114 C123 111.6 127 107 130 102 Z" fill={C.pinkDk} />
        <path d="M71 106 C69 120 70 134 74 146 C72 132 72 120 74 108 Z" fill="#5a62b8" opacity="0.6" />
        <path d="M70 102 C66 118 66 136 72 152 L74 151 C69 136 69 118 71.6 104 Z" fill={C.indigoHi} />
        <path d="M130 102 C134 118 134 136 128 152 L130.6 152.6 C136.4 136 136.4 118 131.6 104 Z" fill={C.pink} opacity="0.85" />
        {/* clasp and buttons */}
        <circle cx="100" cy="148" r="3.4" fill={C.frame} />
        <circle cx="100" cy="148" r="2.4" fill={C.pink} />
        <circle cx="99.2" cy="147.2" r="0.8" fill={C.pinkHi} />
        <path d="M100 150 C101 180 102 210 103 250" stroke={C.indigoDeep} strokeWidth="1.4" fill="none" />
        {[164, 178, 192].map((y) => (
          <g key={y}>
            <circle cx={104.4} cy={y} r="1.9" fill={C.indigoDeep} />
            <circle cx={104} cy={y - 0.4} r="1.4" fill={C.frameHi} />
          </g>
        ))}
      </g>

      {/* ---------- head: face and planes ---------- */}
      <g>
        <path d={face} fill={url("skin")} />
        <g clipPath={url("face")}>
          {/* shadow side */}
          <path d="M114 40 C124 46 132 60 132 72 C132 86 130 98 125 106 C119 114 109 120 100 121 C107 116 112 110 115 102 C117 96 116 90 119 84 C121 78 120 72 117 66 C115 58 117 50 114 40 Z" fill={C.skinDk} opacity="0.85" />
          {/* under-jaw shadow */}
          <path d="M72 102 C80 111 91 115.2 100 115.2 C109 115.2 120 111 128 102 L128 124 H72 Z" fill={C.skinDeep} opacity="0.3" />
          {/* sockets */}
          <ellipse cx="87" cy="75" rx="11" ry="6.6" fill={url("sock")} />
          <ellipse cx="113" cy="75" rx="11" ry="6.6" fill={url("sock")} />
          {/* lit temple-to-jaw plane, cheekbone, forehead */}
          <path d="M75 86 C79 82.6 85 82.4 89 85 C85 86.4 80 87 75 87.4 Z" fill={C.skinHi} opacity="0.55" />
          <path d="M80 60 C87 56.5 98 56 107 57.5 C100 60.5 89 61.5 80 62 Z" fill={C.skinHi} opacity="0.6" />
          {/* shadows cast by the fringe and the near fall of hair */}
          <path d="M84 56 L91 61.4 L97 61 L103 64.4 L109 62.6 L115 65.8 L119 63 L126 66 L126 58 H84 Z" fill={C.skinDeep} opacity="0.4" />
          <path d="M70 66 C73 70 74.4 76 74.6 84 C74.8 96 76 106 79 113 L70 113 Z" fill={C.skinDk} opacity="0.55" />
          {/* shadow under the lower lip, light on the chin */}
          <path d="M93 110.6 C97 112.4 103 112.4 107 110.6 C104 113.6 96 113.6 93 110.6 Z" fill={C.skinDk} opacity="0.55" />
          <ellipse cx="98.6" cy="114" rx="4" ry="1.4" fill={C.skinHi} opacity="0.6" />
        </g>
      </g>

      {/* ---------- face: brows, eyes (one dark, one pink), nose, smile ---------- */}
      <g>
        {/* brows: level, calm, pale */}
        <path d="M76.4 70.6 C82 67 90 66.2 96.6 68.8 L96.2 71 C90 69.4 83 69.6 76.4 70.6 Z" fill="#8a84aa" />
        <path d="M123.6 70.6 C118 67 110 66.2 103.4 68.8 L103.8 71 C110 69.4 117 69.6 123.6 70.6 Z" fill="#6c6690" />
        {/* left eye: dark */}
        <path d={eyeL} fill="#e2dbe6" />
        <g clipPath={url("eyeL")}>
          <circle cx="87.4" cy="76.8" r="3.4" fill="#140d1c" />
          <circle cx="87.4" cy="76.8" r="2.6" fill="#3a2a40" />
          <circle cx="87.4" cy="76.8" r="1.3" fill="#07040a" />
          <path d="M79 72 H95 V75.6 C90 74 84 74.4 79 77 Z" fill={C.skinDeep} opacity="0.45" />
        </g>
        <circle cx="86.3" cy="75.8" r="0.75" fill="#fbf6ff" />
        <path d="M79 77.2 C83 72.6 90 72.2 95 76.4 L94.4 77.2 C90 74 84 74.2 79.6 77.8 Z" fill="#2a1a30" />
        <path d="M81 78.6 C85 80.2 90 80 93.5 78" stroke={C.skinDeep} strokeWidth="0.6" fill="none" opacity="0.6" />
        {/* right eye: pink */}
        <path d={eyeR} fill="#c9bed2" />
        <g clipPath={url("eyeR")}>
          <circle cx="112.6" cy="76.8" r="3.4" fill="#8a2a74" />
          <circle cx="112.6" cy="76.8" r="2.6" fill="#ef78c8" />
          <circle cx="112.6" cy="76.8" r="1.2" fill="#1a0a18" />
          <path d="M121 72 H105 V75.6 C110 74 116 74.4 121 77 Z" fill={C.skinDeep} opacity="0.5" />
        </g>
        <circle cx="111.5" cy="75.8" r="0.75" fill="#fbf6ff" />
        <path d="M121 77.2 C117 72.6 110 72.2 105 76.4 L105.6 77.2 C110 74 116 74.2 120.4 77.8 Z" fill="#2a1a30" />
        <path d="M119 78.6 C115 80.2 110 80 106.5 78" stroke={C.skinDeep} strokeWidth="0.6" fill="none" opacity="0.6" />
        {/* nose */}
        <path d="M101.5 78 C102.4 85 104 89 106.4 92.6 C107.4 94.4 106.6 96.2 104.8 96.6 C103.4 96.9 101.8 96.8 100.4 96.6 C102.2 91.6 102.4 85 101.5 78 Z" fill={C.skinDk} />
        <path d="M95.6 96.4 C97.6 98.4 102.4 98.6 105.6 96.4 C103.4 99.4 98 99.6 95.6 96.4 Z" fill={C.skinDeep} opacity="0.55" />
        <path d="M98.6 79 C98.2 84 98.2 88 98.4 91" stroke={C.skinHi} strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
        <ellipse cx="98.4" cy="93.6" rx="1.6" ry="1.1" fill={C.skinHi} opacity="0.85" />
        {/* mouth: closed, a private smile lifting at one corner */}
        <path d="M90.5 105.6 C93.5 104.2 96.5 103.4 98.6 104 C99.4 103.7 100.6 103.7 101.4 103.9 C104 103.2 107 102.6 110.4 102.4 C107 105 103 106 99.6 106 C96 106.2 93 106.1 90.5 105.6 Z" fill={C.lip} />
        <path d="M91.6 106.2 C95 109.4 104 109.6 108.6 104.6 C104 106.6 96 107 91.6 106.2 Z" fill={C.lipLo} />
        <ellipse cx="99" cy="107.6" rx="2.4" ry="0.6" fill={C.skinHi} opacity="0.45" />
        <path d="M90.2 105.8 C95 106.8 104 106.8 110.8 102.6" stroke="#4a2444" strokeWidth="0.85" fill="none" strokeLinecap="round" />
        <path d="M110.8 101.8 C111.8 102.4 112.2 103.4 111.9 104.4" stroke={C.skinDeep} strokeWidth="0.6" fill="none" strokeLinecap="round" opacity="0.5" />
      </g>

      {/* ---------- hair, front: blunt jaw-length bob with a side-swept fringe ---------- */}
      <g>
        <path d="M64 113 C61 96 61 78 64 62 C67 46 78 34 92 30 C106 27 122 31 131 42 C137 50 139 62 138 76 C139 90 138 102 136 113 L126 112 C129 100 130 88 129 76 C129 70 127 66 124 63 L119 60.6 L115 63.4 L109 60.2 L103 62 L97 58.6 L91 59.2 L85.4 54.6 C80 60 75.4 66 72.8 74 C71.8 88 72.6 100 76 113 Z" fill={url("hair")} />
        {/* shadowed fall on the far side */}
        <path d="M124 63 C127 66 129 70 129 76 C130 88 129 100 126 112 L136 113 C138 102 139 90 138 76 C139 64 136 52 131 44 C130 52 127 58 124 63 Z" fill={C.hairDk} />
        <path d="M128 70 C131 84 131 100 129 112 L132 112.6 C134 100 134 84 131 70 Z" fill={C.hairDeep} opacity="0.5" />
        {/* parting, fringe shadow, crown sheen */}
        <path d="M85.4 54.6 C86 46 88 38 92.6 31 C90 39 88.6 47 88.6 56 Z" fill={C.hairDeep} opacity="0.7" />
        <path d="M90 58.6 C100 51 114 48 127 52 C115 51.6 103 55 94 61 Z" fill={C.hairDk} opacity="0.75" />
        <path d="M78 47 C87 38 104 33 121 37 C104 36.4 89 40.6 80 50 Z" fill={C.hairHi} />
        <path d="M96 44 C106 41 116 41 124 44 C116 43.4 106 44 98 46.4 Z" fill={C.hairHi} opacity="0.8" />
        {/* lit near fall: strands */}
        <path d="M66 70 C64.4 84 64.6 98 66.6 112 L68.6 112 C67 98 66.8 84 68.4 70 Z" fill={C.hairHi} />
        <path d="M71 64 C69 80 69.4 96 72 112 L73.4 112 C71.4 96 71 80 72.6 66 Z" fill={C.hairDk} opacity="0.6" />
        <path d="M70 56 C73 47 79 40 87 35.6 C81 42 76.6 49 73.4 58 Z" fill={C.hairHi} opacity="0.85" />
        {/* blunt cut ends */}
        <path d="M64 111.4 H76 V113 H64 Z" fill={C.hairDk} />
        <path d="M126 111.4 H136 V113 H126 Z" fill={C.hairDeep} />
        {/* pink rim down the far edge */}
        <path d="M131 42 C137 50 140 64 139 80 C139.6 94 138.6 104 137 113 L135 113 C136.6 102 137.2 92 136.8 80 C137.6 64 135.4 52 129.6 44 Z" fill={C.pink} />
      </g>

      {/* ---------- prop: porcelain half-mask with a sorrowing face, lifted away ---------- */}
      <g transform="translate(40 59) rotate(-12) scale(1.1)">
        <path d="M0 0 C-14 0 -24 10 -25 26 C-26 40 -22 52 -12 60 C-7 64 -3 66 0 66 L2 58 L-0.6 50 L2.2 41 L-0.4 32 L2 22 L0 12 Z" fill={url("china")} />
        {/* broken inner edge: the thickness of the porcelain */}
        <path d="M0 0 L0 12 L2 22 L-0.4 32 L2.2 41 L-0.6 50 L2 58 L0 66 L2.6 65 L4.4 58 L1.8 50 L4.6 41 L2 32 L4.4 22 L2.4 12 L2.2 1 Z" fill="#8c84b0" />
        <path d="M-25 26 C-26 40 -22 52 -12 60 C-7 64 -3 66 0 66 C-8 62 -16 54 -20 44 C-22 38 -22 32 -21 26 Z" fill={C.chinaDk} opacity="0.6" />
        <path d="M-14 26 C-12 34 -10 40 -4 44 C-8 44 -10 42 -12 40 Z" fill={C.chinaDk} opacity="0.35" />
        {/* eye hole, sorrowing slant, with a shadowed rim */}
        <path d="M-20 28 C-16 22.4 -8.6 21.4 -3.6 23.6 C-7 28.6 -14.6 30.6 -20 28 Z" fill={C.chinaDk} />
        <path d="M-19 27.6 C-15 23 -8.6 22.4 -4.4 24.4 C-7.6 28 -14 29.6 -19 27.6 Z" fill="#14123a" />
        {/* painted brow climbing at the inner end, painted tear */}
        <path d="M-21 21 C-15 19 -9 15 -3.4 12.6 L-3 14.8 C-9 17.6 -14.6 20.8 -20.4 22.8 Z" fill={C.pinkDk} />
        <path d="M-12.6 32 C-11.2 35 -10.8 38 -11.8 40.4 C-13.4 38.4 -14 35 -12.6 32 Z" fill={C.pink} />
        {/* half mouth, drooping */}
        <path d="M0 51 C-4 50.6 -8 51.6 -12 55.6 C-8 53.6 -4 53.2 0 53.6 Z" fill={C.pinkDk} />
        <path d="M0 53.8 C-3 54 -6 55 -9 56.8 C-6 56.4 -3 56.4 0 56.6 Z" fill="#d68ac0" opacity="0.7" />
        <path d="M-1.6 38 C-1.2 42 -0.6 45 0 47" stroke={C.chinaDk} strokeWidth="1.2" fill="none" />
        <path d="M-22 18 C-18 8 -10 3 -2 2" stroke={C.chinaHi} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M-23.6 30 C-23.6 38 -21 46 -16 52" stroke="#ffffff" strokeWidth="0.8" fill="none" opacity="0.6" />
      </g>

      {/* ---------- hand rising from the sleeve, holding the mask ---------- */}
      <g>
        <path d="M-2 250 V200 C6 186 14 172 20 160 L50 164 C46 186 42 216 42 250 Z" fill={url("coat")} />
        <path d="M42 250 C42 216 46 186 50 164 L45 163 C41 186 37 216 36 250 Z" fill={C.indigoDk} />
        <path d="M4 210 C10 196 16 184 22 172 C20 186 16 200 12 220 Z" fill="#5a62b8" opacity="0.45" />
        {/* back of the hand */}
        <path d="M22 141 C27 135 36 137 47 141.6 C50.4 146 49.6 153 46 160 L24 160 C20.6 154 20.4 147 22 141 Z" fill={C.skin} />
        <path d="M40 140 C45 141 47.6 142 48.6 144 C50 150 48.4 155 46 160 L40 160 C43.4 154 43.6 146 40 140 Z" fill={C.skinDk} />
        <path d="M23 143 C22.6 148 23 153 25 158 L27 158 C25.4 153 25 148 25.6 143 Z" fill={C.skinHi} />
        {/* fingers over the mask's lower rim */}
        {[
          [26.4, 138, C.skinHi, 15],
          [31.2, 139, C.skin, 17],
          [36, 140.2, C.skin, 16],
          [40.8, 141.6, C.skinDk, 12.5],
        ].map(([x, y, f, l]) => (
          <g key={x as number} transform={`rotate(30 ${x} ${y})`}>
            <rect x={(x as number) - 2.4} y={(y as number) - (l as number)} width="4.6" height={(l as number) + 2} rx="2.3" fill={f as string} />
            <path d={`M${(x as number) - 1.6} ${(y as number) - (l as number) + 2} V${(y as number) - 2}`} stroke={C.skinHi} strokeWidth="0.7" opacity="0.5" />
            <path d={`M${(x as number) + 2.4} ${(y as number) - (l as number) + 3} V${(y as number) + 1}`} stroke={C.skinDeep} strokeWidth="0.6" opacity="0.55" />
          </g>
        ))}
        <path d="M47.6 131 C49 133 49.4 136 48.4 139" stroke={C.pink} strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.8" />
        {/* cuff with pink lining turned back */}
        <path d="M16 162 C24 154 40 153 52 158 L50 168 C38 163 26 164 14 171 Z" fill={C.pink} />
        <path d="M16 162 C24 154 40 153 52 158 L51.6 160 C40 156 26 156 17 163.6 Z" fill={C.pinkHi} />
        <path d="M14 171 C26 164 38 163 50 168 L48 174 C36 170 26 170 13 178 Z" fill={C.indigoDk} />
      </g>
    </svg>
  );
}

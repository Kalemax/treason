import { useId } from "react";

// Usurer, Profits from Ruin. A moneylender in her late 50s: teal headwrap, round copper spectacles,
// fur-trimmed coat and a chain of keys, weighing coins on a small balance before shelves of pledges.
// Drawn to the contract in ./README.md (200x250 canvas, key light upper left, copper rim right).

const C = {
  // character colours (lib/roles.ts)
  teal: "#1f3d3a",
  tealDk: "#10221f",
  tealMid: "#2c5651",
  tealHi: "#4f8e83",
  copper: "#e0915a",
  copperDk: "#8a4a26",
  copperHi: "#f7c79c",
  // fur trim
  fur: "#625950",
  furDk: "#2e2924",
  furHi: "#a39684",
  // skin (pale, cool shadows)
  skin: "#dfc0ac",
  skinDk: "#a57d76",
  skinDeep: "#74514e",
  skinHi: "#f3dac8",
  skinWarm: "#ecb9a0",
  lip: "#8e5652",
  lipLo: "#ad7570",
  // iron-grey hair and brows
  hair: "#8d8c8a",
  hairDk: "#55575a",
  hairHi: "#c4c3bf",
  ink: "#1d2a3a",
};

/** Points along the chain of keys (a quadratic curve), with the tangent angle for each link. */
function chainLinks(n: number) {
  const [p0, c, p2] = [[85, 126], [100, 172], [115, 126]];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const s = 1 - t;
    const x = s * s * p0[0] + 2 * s * t * c[0] + t * t * p2[0];
    const y = s * s * p0[1] + 2 * s * t * c[1] + t * t * p2[1];
    const dx = 2 * s * (c[0] - p0[0]) + 2 * t * (p2[0] - c[0]);
    const dy = 2 * s * (c[1] - p0[1]) + 2 * t * (p2[1] - c[1]);
    // Rounded so the server and the browser print the same numbers (no hydration mismatch).
    const r = (v: number) => Math.round(v * 1000) / 1000;
    return { x: r(x), y: r(y), a: r((Math.atan2(dy, dx) * 180) / Math.PI), i };
  });
}
const LINKS = chainLinks(16);

// coins heaped in the heavy pan: [x, y]
const COINS = [
  [20.4, 150.4], [27.6, 150.6], [24, 149.6], [21.8, 147.8], [26.4, 147.6], [24.2, 145.8],
];

export function UsurerPortrait() {
  const id = useId();
  const u = (n: string) => `${id}-${n}`;
  const url = (n: string) => `url(#${u(n)})`;
  const face =
    "M100 40 C83 40 71 51 70 66 C69 80 70.5 89 74.6 97.6 C78 105.6 86 112.6 93 116 C96 117.4 104 117.4 107 116 C114 112.6 122 105.6 125.4 97.6 C129.5 89 131 80 130 66 C129 51 117 40 100 40 Z";
  const wrap =
    "M64.5 66 C59.5 44 73 22.5 100 22 C127 22.5 140.5 44 135.5 66 C131 60.5 125 56.5 118 54.6 L100 58.4 L82 54.6 C75 56.5 69 60.5 64.5 66 Z";
  const eyeL = "M79.5 77.2 C83 73.6 90 73.2 94.5 76.8 C91 79.6 84 80 79.5 77.2 Z";
  const eyeR = "M120.5 77.2 C117 73.6 110 73.2 105.5 76.8 C109 79.6 116 80 120.5 77.2 Z";

  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2c2a" />
          <stop offset="1" stopColor="#0c1716" />
        </linearGradient>
        <radialGradient id={u("glow")} cx="100" cy="76" r="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.copper} stopOpacity="0.55" />
          <stop offset="0.55" stopColor={C.copper} stopOpacity="0.18" />
          <stop offset="1" stopColor={C.copper} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("lampGlow")} cx="34" cy="23" r="36" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f4b27a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f4b27a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("flame")} cx="34" cy="23" r="8" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff2d8" />
          <stop offset="0.5" stopColor="#f2b27c" />
          <stop offset="1" stopColor={C.copper} />
        </radialGradient>
        <radialGradient id={u("vig")} cx="100" cy="95" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.5" stopColor="#050b0a" stopOpacity="0" />
          <stop offset="1" stopColor="#050b0a" stopOpacity="0.82" />
        </radialGradient>
        <linearGradient id={u("coat")} x1="0" y1="120" x2="200" y2="220" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.tealHi} />
          <stop offset="0.45" stopColor={C.teal} />
          <stop offset="1" stopColor={C.tealDk} />
        </linearGradient>
        <linearGradient id={u("wrap")} x1="64" y1="24" x2="138" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3f776e" />
          <stop offset="0.5" stopColor="#265049" />
          <stop offset="1" stopColor="#10292a" />
        </linearGradient>
        <linearGradient id={u("fur")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.furHi} />
          <stop offset="0.5" stopColor={C.fur} />
          <stop offset="1" stopColor={C.furDk} />
        </linearGradient>
        <linearGradient id={u("skin")} x1="68" y1="0" x2="132" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f4dac6" />
          <stop offset="0.55" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinDk} />
        </linearGradient>
        <linearGradient id={u("copper")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.copperHi} />
          <stop offset="0.5" stopColor={C.copper} />
          <stop offset="1" stopColor={C.copperDk} />
        </linearGradient>
        <radialGradient id={u("sock")}>
          <stop offset="0" stopColor={C.skinDeep} stopOpacity="0.75" />
          <stop offset="0.6" stopColor={C.skinDeep} stopOpacity="0.3" />
          <stop offset="1" stopColor={C.skinDeep} stopOpacity="0" />
        </radialGradient>
        <clipPath id={u("face")}>
          <path d={face} transform="translate(-1.4 0)" />
        </clipPath>
        <clipPath id={u("rimSide")}>
          <path d="M118 0 H210 V250 H131 V52 Z" />
        </clipPath>
        <clipPath id={u("rimFace")}>
          <path d="M126 60 H210 V130 L122 104 Z" />
        </clipPath>
        <clipPath id={u("wrapClip")}>
          <path d={wrap} transform="translate(-1.8 0)" />
        </clipPath>
        <clipPath id={u("eyeL")}>
          <path d={eyeL} />
        </clipPath>
        <clipPath id={u("eyeR")}>
          <path d={eyeR} />
        </clipPath>
      </defs>

      {/* ---------- background: counting-house wall, shelves of pledges, hanging lamp ---------- */}
      <g>
        <rect width="200" height="250" fill={url("wall")} />
        {/* left cabinet, nearer the lamp */}
        <path d="M-2 40 H50 V250 H-2 Z" fill="#172725" />
        <path d="M46 40 H50 V250 H46 Z" fill="#22362f" />
        <rect x="-2" y="78" width="52" height="4" fill="#294540" />
        <rect x="-2" y="82" width="52" height="3" fill="#0a1413" opacity="0.7" />
        <rect x="-2" y="124" width="52" height="4" fill="#294540" />
        {/* strongbox on the top shelf */}
        <rect x="4" y="54" width="32" height="24" rx="1.5" fill="#24383a" />
        <rect x="4" y="54" width="32" height="6" rx="1.5" fill="#2e4746" />
        <path d="M4 54 H8 V78 H4 Z M32 54 H36 V78 H32 Z" fill="#6a4630" opacity="0.6" />
        <rect x="17.5" y="64" width="5" height="6" rx="1" fill="#9a6440" />
        {/* a pawned ewer */}
        <path d="M10 124 C7 112 11 104 15 100 C13 96 14 92 17 90 H23 C25 92 26 96 24 100 C28 104 32 112 30 124 Z" fill="#2b3e3b" />
        <path d="M30 104 C35 104 36 110 31 116" stroke="#2b3e3b" strokeWidth="2.2" fill="none" />
        <path d="M11 116 C10 110 12 105 15 102" stroke="#8a5a3a" strokeWidth="1.4" fill="none" opacity="0.7" />
        {/* right cabinet, in shade */}
        <path d="M150 30 H202 V250 H150 Z" fill="#122120" />
        <path d="M150 30 H154 V250 H150 Z" fill="#0b1615" />
        <rect x="150" y="70" width="52" height="4" fill="#1d322e" />
        <rect x="150" y="116" width="52" height="4" fill="#1d322e" />
        <rect x="160" y="46" width="34" height="24" rx="1.5" fill="#1b2c2b" />
        <rect x="160" y="46" width="34" height="6" rx="1.5" fill="#223635" />
        <rect x="174" y="56" width="5" height="6" rx="1" fill="#6a4630" />
        {/* ledgers standing on the lower shelf */}
        <path d="M158 116 V92 H165 V116 Z M166 116 V96 H172 V116 Z M173 116 V90 H181 V116 Z" fill="#1a2b29" />
        <path d="M182 116 L186 94 L192 95 L188 116 Z" fill="#162624" />
        <path d="M158 100 H165 M173 98 H181" stroke="#5a3e2c" strokeWidth="1.2" />
        {/* hanging lamp */}
        <circle cx="34" cy="23" r="36" fill={url("lampGlow")} />
        <path d="M34 0 V11" stroke="#3a2a20" strokeWidth="1.2" />
        <path d="M27 16 L34 10 L41 16 Z" fill="#4a3020" />
        <rect x="28" y="16" width="12" height="14" rx="2" fill={url("flame")} />
        <path d="M32 16 V30 M36 16 V30" stroke="#5a3a24" strokeWidth="0.9" />
        <path d="M27 30 H41 L38 34 H30 Z" fill="#4a3020" />
        {/* copper glow behind the head */}
        <circle cx="100" cy="76" r="80" fill={url("glow")} />
      </g>

      {/* ---------- neck ---------- */}
      <g>
        <path d="M85 100 L83 136 C92 140 108 140 117 136 L115 100 Z" fill={C.skin} />
        <path d="M106 102 L115 100 L117 136 C112 138 108 139 104 139 C107 126 108 114 106 102 Z" fill={C.skinDk} />
        <path d="M84 104 C92 116 108 118 116 104 V122 C108 126 92 126 84 120 Z" fill={C.skinDeep} opacity="0.5" />
        <path d="M90 120 C91 126 92 131 93 136" stroke={C.skinDk} strokeWidth="0.8" fill="none" opacity="0.7" />
      </g>

      {/* ---------- body: coat, bodice, fur collar ---------- */}
      <g>
        <path d="M-4 250 V158 C14 142 42 130 68 125 C78 123 84 121 88 119 H112 C116 121 122 123 132 125 C158 130 186 142 204 158 V250 Z" fill={url("coat")} />
        {/* shoulder planes and folds */}
        <path d="M-4 158 C14 142 42 130 68 125 C50 132 30 142 16 156 C8 164 2 172 -4 180 Z" fill={C.tealHi} opacity="0.55" />
        <path d="M30 186 C34 208 36 230 34 250 H24 C26 230 26 208 30 186 Z" fill={C.tealHi} opacity="0.35" />
        <path d="M38 184 C44 206 46 230 45 250 H38 C39 228 39 206 38 184 Z" fill={C.tealDk} opacity="0.7" />
        <path d="M150 176 C156 202 158 228 156 250 H170 C170 226 166 202 150 176 Z" fill={C.tealDk} opacity="0.7" />
        <path d="M204 158 C186 142 160 131 136 126 C156 134 176 146 190 160 C196 166 200 172 204 178 Z" fill={C.tealDk} opacity="0.6" />
        {/* dark bodice in the opening */}
        <path d="M88 126 C94 131 106 131 112 126 L106 250 H94 Z" fill="#0c1a18" />
        <path d="M97 136 V250 M103 136 V250" stroke="#1f3533" strokeWidth="0.7" />
        {/* fur shawl collar, lit side */}
        <path d="M91 116 C80 116 68 120 58 128 C50 134 46 142 47 150 C56 160 66 172 72 192 C76 208 78 228 78 250 H95 C95 210 95 166 94 124 Z" fill={url("fur")} />
        <path d="M58 129 C66 122 78 118 90 117.6 C80 121 70 126 63 134 Z" fill={C.furHi} opacity="0.7" />
        <path d="M47 150 C56 160 66 172 72 192 C76 208 78 228 78 250 H82 C82 226 80 206 76 190 C70 172 60 160 50 152 Z" fill={C.furDk} opacity="0.7" />
        <path d="M91 128 C93 166 93 210 92 250 H95 C95 210 95 166 94 124 Z" fill={C.furDk} />
        <path d="M49 143 q2 -5 6 -5 q1 -5 6 -6 q2 -4 7 -4" stroke={C.furHi} strokeWidth="1.2" fill="none" opacity="0.6" />
        {/* fur shawl collar, shadow side */}
        <path d="M109 116 C120 116 132 120 142 128 C150 134 154 142 153 150 C144 160 134 172 128 192 C124 208 122 228 122 250 H105 C105 210 105 166 106 124 Z" fill="#463f38" />
        <path d="M153 150 C144 160 134 172 128 192 C124 208 122 228 122 250 H118 C118 226 120 206 124 190 C130 172 140 160 150 152 Z" fill={C.furDk} opacity="0.8" />
        <path d="M109 128 C107 166 107 210 108 250 H105 C105 210 105 166 106 124 Z" fill="#221e1a" />
        <path d="M142 128 C150 134 154 142 153 150" stroke={C.copper} strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.8" />
      </g>

      {/* ---------- copper chain of keys ---------- */}
      <g>
        <path d="M85 126 Q100 172 115 126" stroke="#5a2e14" strokeWidth="1.2" fill="none" />
        {LINKS.map((l) => (
          <ellipse
            key={l.i}
            transform={`translate(${l.x} ${l.y}) rotate(${l.a + (l.i % 2 ? 90 : 0)})`}
            rx={l.i % 2 ? 1.3 : 1.9}
            ry={l.i % 2 ? 0.75 : 1.1}
            fill={l.x < 100 ? C.copper : "#b06a3a"}
            stroke="#3a1e0e"
            strokeWidth="0.5"
          />
        ))}
        <circle cx="100" cy="151.4" r="3" fill="none" stroke={C.copper} strokeWidth="1.2" />
        {[-22, 2, 24].map((a, k) => (
          <g key={a} transform={`translate(100 153.8) rotate(${a})`}>
            <circle cy="1.8" r="2.3" fill={k === 0 ? C.copperHi : C.copper} />
            <circle cy="1.8" r="0.9" fill="#0c1a18" />
            <rect x="-0.65" y="3.8" width="1.3" height={k === 1 ? 8 : 6.4} fill={k === 2 ? C.copperDk : C.copper} />
            <path d={`M0.6 ${k === 1 ? 9 : 7.6} h2.4 v1.2 h-1 v1 h1.2 v1.2 h-2.6 Z`} fill={k === 2 ? C.copperDk : C.copper} />
          </g>
        ))}
      </g>

      {/* ---------- hair at the temples and ears ---------- */}
      <g>
        <ellipse cx="69.5" cy="84" rx="4.6" ry="8.4" fill={C.skin} />
        <path d="M68 78 C70.6 81 70.6 87 68.6 90.6" stroke={C.skinDk} strokeWidth="1.3" fill="none" />
        <ellipse cx="130.5" cy="84" rx="4.6" ry="8.4" fill={C.skinDk} />
        <path d="M134.4 77.6 C135.8 83 135.4 88.4 132.6 92.4" stroke={C.copper} strokeWidth="1" fill="none" opacity="0.85" />
        <path d="M65.6 60 C63.6 68 64.6 76 67.6 82 L74 79.6 C72 73 72 66 74 60 Z" fill={C.hair} />
        <path d="M67 64 C66.4 69 66.8 74 68.4 78 M69.6 62 C69 67 69.2 72 70.6 77" stroke={C.hairHi} strokeWidth="0.7" fill="none" opacity="0.8" />
        <path d="M134.4 60 C136.4 68 135.4 76 132.4 82 L126 79.6 C128 73 128 66 126 60 Z" fill={C.hairDk} />
        <path d="M135.4 64 C136 70 135 76 132.6 81" stroke={C.copper} strokeWidth="0.9" fill="none" opacity="0.8" />
      </g>

      {/* ---------- head: face shape and planes ---------- */}
      <g>
        {/* copper rim: face silhouette in copper, skin laid over it nudged left */}
        <path d={face} fill={C.copper} clipPath={url("rimFace")} />
        <path d={face} transform="translate(-1.4 0)" fill={url("skin")} />
        <g clipPath={url("face")}>
          {/* shadow side */}
          <path d="M114 42 C124 48 131 60 131 72 C131 86 129 98 124.5 106 C119 113.6 109 119 100 120 C107 115 111.6 109 114.4 101.6 C116.4 96 116 90 118.6 84 C120.6 78 119.6 72 116.8 66 C114.8 58 116.6 50 114 42 Z" fill={C.skinDk} />
          {/* under-jaw shadow */}
          <path d="M73 101 C81 111 91 115 100 115 C109 115 119 111 127 101 L127 124 H73 Z" fill={C.skinDeep} opacity="0.4" />
          {/* eye sockets */}
          <ellipse cx="87" cy="75" rx="11" ry="7.4" fill={url("sock")} />
          <ellipse cx="113" cy="75" rx="11" ry="7.4" fill={url("sock")} />
          {/* lean cheek: hollow under the near cheekbone */}
          {/* forehead and cheekbone highlights */}
          <ellipse cx="90" cy="62" rx="12" ry="2.6" fill={C.skinHi} opacity="0.55" />
          <path d="M75 86 C78 83.4 84.5 83.4 88.5 86.4 C84.5 88 79.5 88 75 87.4 Z" fill={C.skinHi} opacity="0.8" />
          {/* age: soft folds from nose to mouth, bags under the eyes */}
          <path d="M92.6 97.4 C89 100 87.6 103.6 88.4 107.6 C89.6 103.6 91 100.6 93.6 98.4 Z" fill={C.skinDk} opacity="0.45" />
          <path d="M107.4 97.4 C111 100 112.4 103.6 111.6 107.6 C110.4 103.6 109 100.6 106.4 98.4 Z" fill={C.skinDeep} opacity="0.35" />
          <path d="M80.4 81.4 C84 83.8 90 83.8 93.6 81.6" stroke={C.skinDk} strokeWidth="0.7" fill="none" opacity="0.6" />
          <path d="M106.4 81.6 C110 83.8 116 83.8 119.6 81.4" stroke={C.skinDeep} strokeWidth="0.7" fill="none" opacity="0.6" />
          {/* cast shadow of the headwrap on the brow */}
          <path d="M66 58 C80 53 120 53 134 58 L134 64 C120 59 80 59 66 64 Z" fill={C.skinDeep} opacity="0.35" />
        </g>
      </g>

      {/* ---------- face features ---------- */}
      <g>
        {/* brows: thin and grey, the near one lifted in appraisal */}
        <path d="M77.4 70.2 C82 65.6 89.6 64.6 96.4 67.8 L95.8 69.8 C89.6 67.6 83 67.8 77.4 70.2 Z" fill="#6f6b69" />
        <path d="M122.8 70.8 C118 67.4 111 66.8 103.8 68.8 L104.2 70.6 C110.6 69 117 69.4 122.8 70.8 Z" fill="#47494b" />
        {/* left eye */}
        <path d="M80 73.2 C84 71 90 71 94 73.4" stroke={C.skinDk} strokeWidth="0.7" fill="none" />
        <path d={eyeL} fill="#dcd6d0" />
        <g clipPath={url("eyeL")}>
          <circle cx="87.4" cy="76.8" r="3.3" fill="#3d4a50" />
          <circle cx="87.4" cy="76.8" r="2.5" fill="#8fa1a8" />
          <circle cx="87.4" cy="76.8" r="1.25" fill="#141a1c" />
          <path d="M79 72 H95 V76.4 C90 74.8 84 75 79 77.4 Z" fill={C.skinDeep} opacity="0.5" />
        </g>
        <circle cx="86.3" cy="75.9" r="0.7" fill="#fbf6ee" />
        <path d="M79 77.4 C83 72.8 90 72.4 95 76.6 C90 74.3 84 74.6 79 77.4 Z" fill="#3a2a28" />
        <path d="M78.4 77 L75.4 75.8 M78.6 78.2 L75.6 78.8" stroke={C.skinDk} strokeWidth="0.5" />
        {/* right eye */}
        <path d="M120 73.2 C116 71 110 71 106 73.4" stroke={C.skinDeep} strokeWidth="0.7" fill="none" />
        <path d={eyeR} fill="#b9b0ac" />
        <g clipPath={url("eyeR")}>
          <circle cx="112.6" cy="76.8" r="3.3" fill="#36434a" />
          <circle cx="112.6" cy="76.8" r="2.5" fill="#76878e" />
          <circle cx="112.6" cy="76.8" r="1.25" fill="#141a1c" />
          <path d="M121 72 H105 V76.4 C110 74.8 116 75 121 77.4 Z" fill={C.skinDeep} opacity="0.55" />
        </g>
        <circle cx="111.5" cy="75.9" r="0.65" fill="#ede6dc" />
        <path d="M121 77.4 C117 72.8 110 72.4 105 76.6 C110 74.3 116 74.6 121 77.4 Z" fill="#33231f" />
        {/* nose: long and narrow */}
        <path d="M101.5 77 C102.5 84 104 89 106.6 93 C107.8 95 107 97 105 97.4 C103.4 97.8 101.6 97.6 100.2 97.3 C102.2 92 102.4 85 101.5 77 Z" fill={C.skinDk} />
        <path d="M95 97 C97 98.6 103 98.6 105.6 97 C103.6 99.4 97 99.6 95 97 Z" fill={C.skinDeep} opacity="0.5" />
        <path d="M98.6 79 C98.2 84 98.2 88 98.4 91" stroke={C.skinHi} strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
        <ellipse cx="98.6" cy="94" rx="1.8" ry="1.2" fill={C.skinHi} opacity="0.8" />
        {/* mouth: thin, pressed, curling up at her left corner */}
        <path d="M92 106 C94.6 105.2 97 104.6 98.8 105 C99.4 105.2 100.6 105.2 101.2 105 C103.4 104.6 105.8 104.8 108.6 104.2 C104.6 106 96 106.4 92 106 Z" fill={C.lip} />
        <path d="M93 106.4 C97 107 103 106.8 107.6 105.4 C106 107.6 103.4 108.4 100 108.4 C96.6 108.4 94.2 107.6 93 106.4 Z" fill={C.lipLo} />
        <ellipse cx="98.6" cy="107.3" rx="2.2" ry="0.5" fill={C.skinHi} opacity="0.6" />
        <path d="M91.6 106 C95 106.6 103 106.6 109 104" stroke="#4a2a2a" strokeWidth="0.8" fill="none" strokeLinecap="round" />
        <path d="M109.2 103.4 C110.2 103.8 110.6 104.8 110.2 105.8" stroke={C.skinDeep} strokeWidth="0.6" fill="none" />
        <path d="M91.6 105.4 C91 106 91.2 106.8 91.8 107.2" stroke={C.skinDk} strokeWidth="0.6" fill="none" />
        <path d="M95.4 110.4 C98 111.4 102 111.4 104.6 110.4 C103 112.2 97 112.2 95.4 110.4 Z" fill={C.skinDk} opacity="0.4" />
      </g>

      {/* ---------- spectacles ---------- */}
      <g fill="none">
        <circle cx="87" cy="77.4" r="7.6" fill="#e6f2ee" fillOpacity="0.07" stroke="#d89c6a" strokeWidth="1.1" />
        <circle cx="113" cy="77.4" r="7.6" fill="#e6f2ee" fillOpacity="0.05" stroke="#9a6038" strokeWidth="1.1" />
        <path d="M94.6 76.2 Q100 73.2 105.4 76.2" stroke="#c88a58" strokeWidth="1" />
        <path d="M79.4 76.4 L70.6 78" stroke="#c88a58" strokeWidth="0.9" />
        <path d="M120.6 76.4 L129.4 78" stroke="#7a4a2c" strokeWidth="0.9" />
        <path d="M81.4 73.4 A6.6 6.6 0 0 1 85.4 70.6" stroke="#fff3e2" strokeWidth="1" opacity="0.85" strokeLinecap="round" />
        <path d="M107.6 73.6 A6.6 6.6 0 0 1 110.6 71.2" stroke="#fff3e2" strokeWidth="0.8" opacity="0.4" strokeLinecap="round" />
      </g>

      {/* ---------- headwrap ---------- */}
      <g>
        {/* copper rim: the silhouette in copper, the wrap laid over it nudged left */}
        <path d={wrap} fill={C.copper} clipPath={url("rimSide")} />
        <path d={wrap} transform="translate(-1.8 0)" fill={url("wrap")} />
        <g clipPath={url("wrapClip")}>
          {/* band sweeping up from the left temple to the back of the head, lit */}
          <path d="M56 66 C60 50 74 38 94 33 C110 29 128 29 146 33 L146 41 C128 37 110 38 96 42 C80 46.6 68 56 62 70 Z" fill="#2f655c" />
          <path d="M58 56 C64 46 78 37 94 33 C110 29 126 28.6 140 30.6 C124 31 108 33 94 37 C80 41 68 48 58 56 Z" fill="#5c968b" opacity="0.7" />
          {/* band crossing back from the right temple, in shadow, lapping over at the brow */}
          <path d="M146 70 C140 56 128 48 112 45 C96 42.4 80 44 60 52 L58 46 C78 38 96 36.6 112 39 C128 41.6 142 50 148 60 Z" fill="#1b433d" />
          <path d="M58 46 C78 38 96 36.6 112 39 C96 39.6 78 42 60 49 Z" fill="#3e776d" opacity="0.8" />
          <path d="M60 52 C80 44 96 42.4 112 45 C96 46 80 48.6 64 55 Z" fill="#0c2220" opacity="0.55" />
          {/* lit crown */}
          <path d="M68 42 C75 31 88 24.6 103 24.2 C92 27.4 82 32 74 42 Z" fill="#6aa398" opacity="0.6" />
          {/* shadowed lower edge over the brow */}
          <path d="M60 70 C70 60 84 54 100 54.4 C116 54 130 60 140 70 L140 62 C130 55 116 51 100 51.2 C84 51 70 55 60 62 Z" fill="#0f2826" opacity="0.7" />
        </g>
        {/* copper pin where the bands cross */}
        <circle cx="80" cy="44" r="2.7" fill={C.copperDk} />
        <circle cx="80" cy="44" r="2" fill={C.copper} />
        <circle cx="79.4" cy="43.4" r="0.7" fill={C.copperHi} />
      </g>

      {/* ---------- prop: a small balance, the heavy pan full of coin ---------- */}
      <g>
        {/* strings */}
        <path d="M24 126 L17 151 M24 126 L31 151 M76 116 L69 141 M76 116 L83 141" stroke="#b8743f" strokeWidth="0.6" />
        {/* beam, pivot and pointer */}
        <path d="M49.2 121 L50 112.6 L50.8 121 Z" fill={C.copper} />
        <path d="M24 125 L76 115 L76.4 117.4 L24.4 127.4 Z" fill={url("copper")} />
        <circle cx="24.2" cy="126.2" r="1.5" fill={C.copper} />
        <circle cx="76.2" cy="116.2" r="1.5" fill="#c07a46" />
        <rect x="48.8" y="121" width="2.4" height="44" fill={url("copper")} />
        <circle cx="50" cy="121" r="2.7" fill={C.copperDk} />
        <circle cx="50" cy="121" r="1.7" fill={C.copper} />
        <circle cx="49.5" cy="120.5" r="0.6" fill={C.copperHi} />
        {/* light pan */}
        <path d="M68 141 C69 146.4 73 148.2 76 148.2 C79 148.2 83 146.4 84 141 Z" fill={url("copper")} />
        <ellipse cx="76" cy="141" rx="8" ry="1.7" fill={C.copperDk} />
        {/* heavy pan with coins */}
        <path d="M16 151 C17 156.4 21 158.2 24 158.2 C27 158.2 31 156.4 32 151 Z" fill={url("copper")} />
        <ellipse cx="24" cy="151" rx="8" ry="1.7" fill={C.copperDk} />
        {COINS.map(([x, y]) => (
          <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="3.2" ry="1.1" fill={C.copper} stroke={C.copperDk} strokeWidth="0.6" />
        ))}
        <path d="M18.4 150.2 h2.6 M25.6 150.4 h2.6 M22 149.4 h2.6 M19.8 147.6 h2.6 M24.4 147.4 h2.6 M22.2 145.6 h2.6" stroke={C.copperHi} strokeWidth="0.6" />
        <path d="M17.6 152.6 C18.6 155.4 20.6 157 22.6 157.4" stroke={C.copperHi} strokeWidth="0.8" fill="none" />
      </g>

      {/* ---------- hand gripping the balance, rising from a fur-cuffed sleeve ---------- */}
      <g>
        <path d="M-4 250 V212 C6 196 18 182 30 170 L58 170 C58 192 54 222 52 250 Z" fill={url("coat")} />
        <path d="M-4 212 C6 196 18 182 30 170 L36 170 C24 184 12 200 4 216 Z" fill={C.tealHi} opacity="0.5" />
        <path d="M58 170 C58 192 54 222 52 250 H44 C47 222 50 194 50 170 Z" fill={C.tealDk} opacity="0.7" />
        {/* back of the hand, turned toward the light */}
        <path d="M33 168 C31 160 32 151 37 145 C40 142 44 140.4 48 140.4 L49 168 Z" fill={C.skin} />
        <path d="M35 160 C35 153 37 148 41 145 C39 150 38 155 38.6 162 Z" fill={C.skinHi} opacity="0.7" />
        {/* fingers curled round the rod, lit tops, rounded knuckles */}
        <path d="M44 141.4 H54 C57 141.4 58.6 143 58.6 144.8 C58.6 146.6 57 147.6 54 147.6 H44 Z" fill="#e8ccb9" />
        <path d="M44 147.2 H54.8 C57.8 147.2 59.2 148.8 59.2 150.6 C59.2 152.4 57.8 153.4 54.8 153.4 H44 Z" fill={C.skin} />
        <path d="M44 153 H54 C56.8 153 58.2 154.6 58.2 156.4 C58.2 158.2 56.8 159.2 54 159.2 H44 Z" fill="#cfae9d" />
        <path d="M44 158.8 H52.4 C55 158.8 56.2 160.2 56.2 161.8 C56.2 163.4 55 164.2 52.4 164.2 H44 Z" fill={C.skinDk} />
        <path d="M46 142.4 H54 C56 142.4 57.2 143.2 57.6 144 C55 143.4 50 143.4 46 143.6 Z M46 148.2 H55 C57 148.2 58 149 58.4 149.8 C56 149.2 50 149.2 46 149.4 Z M46 154 H54 C56 154 57 154.8 57.4 155.6 C55 155 50 155 46 155.2 Z" fill={C.skinHi} opacity="0.8" />
        <path d="M44.4 147.4 H54 M44.4 153.2 H54 M44.4 159 H52" stroke={C.skinDeep} strokeWidth="0.6" opacity="0.7" />
        {/* thumb across the front, ink worked into its tip */}
        <path d="M36 150 C40 144.4 46 142 51 142.6 C53.6 143 54 145.4 52 146.2 C47.6 146.4 43 147.6 39 152 Z" fill="#ecd2bf" />
        <path d="M46.4 144.2 C48.6 143.4 51.6 143.6 52.8 144.6 C51.4 145.6 48.4 145.8 46.4 145.2 Z M47 150 C49 149.4 51.4 149.6 52.4 150.4 C50.8 151.2 48.6 151.2 47 150.8 Z" fill={C.ink} opacity="0.4" />
        <path d="M56.6 152.4 C57.6 153 58 154.4 57.6 155.4" stroke={C.ink} strokeWidth="1" opacity="0.5" fill="none" />
        <path d="M58.4 142.4 C59.6 143.6 59.6 145.6 58.6 146.8 M59 148.4 C60.2 149.6 60.2 151.6 59.2 152.8 M58 154.2 C59.2 155.4 59.2 157.4 58.2 158.6" stroke={C.copper} strokeWidth="0.8" fill="none" strokeLinecap="round" />
        {/* fur cuff */}
        <path d="M27 168 C30 164 36 162 44 162 C52 162 58 163 61 165 C62 169 62 173 60 176 C50 173 38 174 26 179 C25 175 25 171 27 168 Z" fill={url("fur")} />
        <path d="M28 168 C32 165 38 163.6 44 163.6 C40 165 34 167 30 170 Z" fill={C.furHi} opacity="0.8" />
        <path d="M61 165 C62 169 62 173 60 176" stroke={C.copper} strokeWidth="0.9" fill="none" opacity="0.7" />
      </g>

      {/* ---------- rim light on the far shoulder, then vignette ---------- */}
      <path d="M150 131 C170 137 188 146 204 157" stroke={C.copper} strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.85" />
      <rect width="200" height="250" fill={url("vig")} />
    </svg>
  );
}

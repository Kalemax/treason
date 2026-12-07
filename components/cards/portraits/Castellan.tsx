import { useId } from "react";

// Castellan, Keeper of the Gate. A broad, grey-bearded fortress commander in a slate quilted
// gambeson and mail collar, a torch raised beside his face, a ring of iron keys at his shoulder,
// the half-raised portcullis of his gatehouse behind him.
// Drawn to the contract in ./README.md (200x250 canvas, key light upper left, torch-orange rim right).

const C = {
  // character colours (lib/roles.ts)
  slate: "#3b4654",
  slateDk: "#222932",
  slateDeep: "#161b22",
  slateHi: "#5f6d7e",
  slateLt: "#8291a3",
  torch: "#ffb347",
  torchDk: "#e07a2c",
  torchHot: "#fff0c8",
  // skin (weathered light brown)
  skin: "#a8744f",
  skinDk: "#7a4f34",
  skinDeep: "#553423",
  skinHi: "#c48e64",
  skinWarm: "#dba476",
  lip: "#6e3f2e",
  lipLo: "#93604a",
  // grey hair and beard
  grey: "#a7a29b",
  greyDk: "#6c6862",
  greyDeep: "#45423f",
  greyHi: "#d8d3ca",
  // metals
  steel: "#80868f",
  steelDk: "#3a3f47",
  steelHi: "#c3c8cf",
  iron: "#4b4e54",
  ironDk: "#25272b",
  ironHi: "#8d9198",
  brass: "#c09a52",
  brassDk: "#6e5426",
  leather: "#3a2a20",
};

/** Points along the chain of office (a quadratic curve), with the tangent angle for each link. */
function chainLinks(n: number) {
  const p0 = [60, 136];
  const c = [100, 178];
  const p2 = [140, 136];
  const out: { x: number; y: number; a: number; i: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s = 1 - t;
    const x = s * s * p0[0] + 2 * s * t * c[0] + t * t * p2[0];
    const y = s * s * p0[1] + 2 * s * t * c[1] + t * t * p2[1];
    const dx = 2 * s * (c[0] - p0[0]) + 2 * t * (p2[0] - c[0]);
    const dy = 2 * s * (c[1] - p0[1]) + 2 * t * (p2[1] - c[1]);
    // Rounded so the server and the browser print the same numbers (no hydration mismatch).
    const r = (v: number) => Math.round(v * 1000) / 1000;
    out.push({ x: r(x), y: r(y), a: r((Math.atan2(dy, dx) * 180) / Math.PI), i });
  }
  return out;
}

const LINKS = chainLinks(14);

export function CastellanPortrait() {
  const id = useId();
  const u = (n: string) => `${id}-${n}`;
  const url = (n: string) => `url(#${u(n)})`;
  const face =
    "M100 34 C82 34 69 46 68 63 C67 77 68 90 71 100 C74 110 84 118 100 119 C116 118 126 110 129 100 C132 90 133 77 132 63 C131 46 118 34 100 34 Z";
  const eyeL = "M79.5 77.6 C83 74.2 90 73.8 94.5 77.2 C91 80.2 84 80.6 79.5 77.6 Z";
  const eyeR = "M120.5 77.6 C117 74.2 110 73.8 105.5 77.2 C109 80.2 116 80.6 120.5 77.6 Z";

  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c323b" />
          <stop offset="0.5" stopColor="#363d47" />
          <stop offset="1" stopColor="#1a1e24" />
        </linearGradient>
        <radialGradient id={u("tunnel")} cx="100" cy="130" r="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1e232b" />
          <stop offset="1" stopColor="#0b0d11" />
        </radialGradient>
        <radialGradient id={u("halo")} cx="100" cy="76" r="74" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.torch} stopOpacity="0.42" />
          <stop offset="0.5" stopColor={C.torch} stopOpacity="0.13" />
          <stop offset="1" stopColor={C.torch} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("torchGlow")} cx="41" cy="58" r="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.torch} stopOpacity="0.7" />
          <stop offset="0.35" stopColor={C.torchDk} stopOpacity="0.25" />
          <stop offset="1" stopColor={C.torchDk} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("vig")} cx="100" cy="95" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.5" stopColor="#07090c" stopOpacity="0" />
          <stop offset="1" stopColor="#07090c" stopOpacity="0.8" />
        </radialGradient>
        <radialGradient id={u("skin")} cx="84" cy="62" r="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.skinHi} />
          <stop offset="0.5" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinDk} />
        </radialGradient>
        <radialGradient id={u("sock")}>
          <stop offset="0" stopColor={C.skinDeep} stopOpacity="0.7" />
          <stop offset="0.6" stopColor={C.skinDeep} stopOpacity="0.35" />
          <stop offset="1" stopColor={C.skinDeep} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={u("beard")} x1="68" y1="0" x2="132" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c9c4bb" />
          <stop offset="0.45" stopColor={C.grey} />
          <stop offset="1" stopColor={C.greyDk} />
        </linearGradient>
        <linearGradient id={u("hair")} x1="68" y1="30" x2="132" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#9a958e" />
          <stop offset="0.5" stopColor="#77736d" />
          <stop offset="1" stopColor="#4a4744" />
        </linearGradient>
        <linearGradient id={u("coat")} x1="0" y1="130" x2="200" y2="220" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.slateHi} />
          <stop offset="0.45" stopColor={C.slate} />
          <stop offset="1" stopColor={C.slateDeep} />
        </linearGradient>
        <linearGradient id={u("mail")} x1="54" y1="0" x2="146" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.steelHi} />
          <stop offset="0.45" stopColor={C.steel} />
          <stop offset="1" stopColor={C.steelDk} />
        </linearGradient>
        <linearGradient id={u("iron")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.ironHi} />
          <stop offset="0.5" stopColor={C.iron} />
          <stop offset="1" stopColor={C.ironDk} />
        </linearGradient>
        <linearGradient id={u("brass")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ecd08e" />
          <stop offset="0.5" stopColor={C.brass} />
          <stop offset="1" stopColor={C.brassDk} />
        </linearGradient>
        <linearGradient id={u("flame")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.torchDk} stopOpacity="0.2" />
          <stop offset="0.35" stopColor={C.torchDk} />
          <stop offset="1" stopColor={C.torch} />
        </linearGradient>
        <linearGradient id={u("shaft")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7a5634" />
          <stop offset="0.5" stopColor="#4e3420" />
          <stop offset="1" stopColor="#2a1c12" />
        </linearGradient>
        <clipPath id={u("arch")}>
          <path d="M44 250 V88 A56 56 0 0 1 156 88 V250 Z" />
        </clipPath>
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

      {/* ---------- background: gatehouse wall, arch, half-raised portcullis ---------- */}
      <g>
        <rect width="200" height="250" fill={url("wall")} />
        {/* stone courses on the flanking walls */}
        <g stroke="#1a1e24" strokeWidth="1.1" fill="none" opacity="0.6">
          <path d="M0 30 H40 M0 62 H36 M0 94 H34 M0 126 H34 M160 30 H200 M164 62 H200 M166 94 H200 M166 126 H200" />
          <path d="M18 30 V62 M8 62 V94 M22 94 V126 M180 30 V62 M190 62 V94 M178 94 V126" />
        </g>
        <path d="M0 31.2 H40 M0 63.2 H36 M0 95.2 H34 M0 127.2 H34" stroke="#4b535e" strokeWidth="0.8" opacity="0.7" />
        {/* arch ring and tunnel */}
        <path d="M32 250 V86 A68 68 0 0 1 168 86 V250 Z" fill="#323943" />
        <path d="M32 86 A68 68 0 0 1 100 18" stroke="#4b535e" strokeWidth="1.4" fill="none" opacity="0.8" />
        <g stroke="#1a1e24" strokeWidth="1.2" opacity="0.9">
          <path d="M32 92 H44 M36 58 L47 64 M52 32 L60 41 M78 21 L82 32 M100 18 V30 M122 21 L118 32 M148 32 L140 41 M164 58 L153 64 M168 92 H156" />
        </g>
        <path d="M44 250 V88 A56 56 0 0 1 156 88 V250 Z" fill={url("tunnel")} />
        {/* portcullis, raised to just above the shoulders */}
        <g clipPath={url("arch")}>
          {[50, 63, 76, 89, 102, 115, 128, 141].map((x) => (
            <g key={x}>
              <path d={`M${x} 20 V104 L${x + 2} 111 L${x + 4} 104 V20 Z`} fill="#38404a" />
              <path d={`M${x} 20 V104 L${x + 1} 107 V20 Z`} fill="#56606c" opacity="0.8" />
            </g>
          ))}
          <path d="M40 46 H160 V50.5 H40 Z M40 78 H160 V82.5 H40 Z" fill="#323943" />
          <path d="M40 46 H160 V47.2 H40 Z M40 78 H160 V79.2 H40 Z" fill="#5d6772" opacity="0.8" />
        </g>
        <rect width="200" height="250" fill={url("vig")} />
        <rect width="200" height="250" fill={url("torchGlow")} />
        <circle cx="100" cy="76" r="74" fill={url("halo")} />
      </g>

      {/* ---------- body: quilted gambeson ---------- */}
      <g>
        <path d="M-5 250 V158 C6 146 26 138 54 134 L68 126 H132 L146 134 C174 138 194 146 205 158 V250 Z" fill={url("coat")} />
        {/* quilted channels: lit puffs on the left, troughs between */}
        <g fill="none" strokeLinecap="round">
          <path d="M14 150 C18 180 18 214 16 250 M34 142 C38 176 38 214 36 250 M56 138 C60 170 60 214 58 250" stroke={C.slateDeep} strokeWidth="2" opacity="0.7" />
          <path d="M19 152 C23 182 23 214 21 250 M39 144 C43 176 43 214 41 250" stroke={C.slateLt} strokeWidth="3" opacity="0.35" />
          <path d="M146 138 C142 170 142 214 144 250 M166 142 C162 176 162 214 164 250 M186 150 C182 180 182 214 184 250" stroke={C.slateDeep} strokeWidth="2" opacity="0.8" />
          <path d="M14 150 C18 180 18 214 16 250 M34 142 C38 176 38 214 36 250 M56 138 C60 170 60 214 58 250 M146 138 C142 170 142 214 144 250 M166 142 C162 176 162 214 164 250" stroke={C.slateLt} strokeWidth="0.6" strokeDasharray="1.4 2.2" opacity="0.55" />
          <path d="M60 186 C86 183 114 183 142 186 M58 212 C86 209 114 209 144 212 M57 238 C86 235 114 235 145 238" stroke={C.slateDeep} strokeWidth="1.4" opacity="0.6" />
          <path d="M60 187.6 C80 185 96 184.6 110 184.8 M58 213.6 C80 211 96 210.6 110 210.8" stroke={C.slateLt} strokeWidth="1.4" opacity="0.3" />
          {/* shoulder seam rows */}
          <path d="M2 162 C16 150 34 144 56 140 M150 140 C170 144 186 150 198 162" stroke={C.slateDeep} strokeWidth="1.6" opacity="0.7" />
        </g>
        {/* shadow side of the torso */}
        <path d="M150 134 C176 138 194 146 205 158 V250 H170 C172 210 168 170 150 134 Z" fill={C.slateDeep} opacity="0.5" />
        {/* lit top of the near shoulder */}
        <path d="M-5 156 C6 146 26 138 52 134 C34 140 14 148 -5 164 Z" fill={C.slateLt} opacity="0.5" />
        {/* torch-orange rim on the far shoulder */}
        <path d="M146 134 C174 138 194 146 205 158 V161 C192 150 172 141 146 136.5 Z" fill={C.torch} opacity="0.9" />
      </g>

      {/* ---------- leather strap and the ring of keys ---------- */}
      <g>
        <path d="M128 126 L138 128 L162 147 L157 152 Z" fill={C.leather} />
        <path d="M138 128 L162 147 L160.5 148.6 L136.5 130 Z" fill={C.torch} opacity="0.55" />
        {/* keys hanging from the ring */}
        {[-24, 6, 32].map((a, i) => (
          <g key={a} transform={`rotate(${a} 160 154)`}>
            <path d="M158.6 160 H161.4 V184 H158.6 Z" fill={i === 1 ? C.ironHi : C.iron} />
            <path d="M161.4 176 H166 V178.4 H163.4 V181 H166 V184 H161.4 Z" fill={C.iron} />
            <ellipse cx="160" cy="160" rx="3.6" ry="3" fill="none" stroke={C.iron} strokeWidth="1.6" />
            <path d="M161.4 162 V184" stroke={C.torch} strokeWidth="0.6" opacity="0.7" />
          </g>
        ))}
        <circle cx="160" cy="153" r="7" fill="none" stroke={C.ironDk} strokeWidth="3.2" />
        <circle cx="160" cy="153" r="7" fill="none" stroke={url("iron")} strokeWidth="2.2" />
        <path d="M154 150 A7 7 0 0 1 159 146.1" stroke={C.ironHi} strokeWidth="0.9" fill="none" />
        <path d="M166.4 150 A7 7 0 0 1 166.4 156.4" stroke={C.torch} strokeWidth="1" fill="none" />
      </g>

      {/* ---------- neck and mail collar ---------- */}
      <g>
        <path d="M82 104 L80 128 H120 L118 104 Z" fill={C.skinDk} />
        <path d="M64 124 C76 116 88 113 100 113 C112 113 124 116 136 124 L148 146 C130 156 70 156 52 146 Z" fill={url("mail")} />
        {/* rows of rings */}
        <g fill="none" strokeLinecap="round">
          <path d="M63 126 C78 119 122 119 137 126 M61 130 C77 123 123 123 139 130 M59 134 C76 127 124 127 141 134 M57 138 C75 131 125 131 143 138 M55 142 C74 136 126 136 145 142 M53 146 C72 141 128 141 147 146" stroke={C.steelDk} strokeWidth="1.3" strokeDasharray="1.3 0.9" opacity="0.85" />
          <path d="M63 125.2 C76 119 92 118 106 118.4 M61 129.2 C76 123 92 122 106 122.4 M59 133.2 C75 127 92 126 104 126.4 M57 137.2 C74 131 90 130 102 130.4 M55 141.2 C72 135 88 134.6 98 135" stroke={C.steelHi} strokeWidth="0.7" strokeDasharray="1 1.2" opacity="0.8" />
        </g>
        {/* shadow under the beard and on the far side */}
        <path d="M78 122 C88 128 112 128 122 122 L124 132 C112 138 88 138 76 132 Z" fill={C.slateDeep} opacity="0.45" />
        <path d="M122 118 C130 120 134 122 136 124 L148 146 C142 149 136 151 128 152 C132 140 130 128 122 118 Z" fill={C.steelDk} opacity="0.55" />
        <path d="M136 124 L148 146 L146.4 147 L134.6 125.4 Z" fill={C.torch} opacity="0.9" />
        <path d="M52 146 C70 156 130 156 148 146 L148 148.4 C130 158 70 158 52 148.4 Z" fill={C.slateDeep} opacity="0.8" />
      </g>

      {/* ---------- chain of office with the gate badge ---------- */}
      <g>
        {LINKS.map((l) => (
          <g key={l.i} transform={`translate(${l.x} ${l.y}) rotate(${l.a})`}>
            <rect x={l.i % 2 ? -2 : -3.2} y={l.i % 2 ? -1.2 : -2} width={l.i % 2 ? 4 : 6.4} height={l.i % 2 ? 2.4 : 4} rx="0.8" fill={C.brassDk} />
            <rect x={l.i % 2 ? -1.6 : -2.6} y={l.i % 2 ? -0.8 : -1.5} width={l.i % 2 ? 3.2 : 5.2} height={l.i % 2 ? 1.4 : 2.6} rx="0.6" fill={l.x < 104 ? "#e2bd6c" : "#a07c3c"} />
          </g>
        ))}
        <path d="M92 160 H108 V170 C108 175 104 178 100 179.6 C96 178 92 175 92 170 Z" fill={C.brassDk} />
        <path d="M93.2 161.2 H106.8 V170 C106.8 174.2 103.4 176.8 100 178.2 C96.6 176.8 93.2 174.2 93.2 170 Z" fill={url("brass")} />
        <path d="M96 164 V174 M100 164 V176 M104 164 V174 M95.4 167.4 H104.6 M95.4 171 H104.6" stroke="#4a3818" strokeWidth="1" />
        <path d="M94 162 H103" stroke="#fff1c4" strokeWidth="0.9" opacity="0.8" />
      </g>

      {/* ---------- head: ears, face planes ---------- */}
      <g>
        <ellipse cx="68" cy="83" rx="5" ry="9" fill={C.skin} />
        <path d="M66.6 77 C69.6 80 69.6 86 67.6 90" stroke={C.skinDeep} strokeWidth="1.4" fill="none" />
        <ellipse cx="132" cy="83" rx="5" ry="9" fill={C.skinDk} />
        <path d="M136 76 C137.6 82 137 88 134 92" stroke={C.torch} strokeWidth="1.1" fill="none" />
        <path d={face} fill={url("skin")} />
        <g clipPath={url("face")}>
          {/* shadow side */}
          <path d="M114 36 C125 42 133 56 133 72 C133 88 130 100 124 108 C118 115 108 120 100 121 C108 114 113 106 115 98 C117 92 116 86 118 80 C121 72 120 66 117 60 C115 52 117 44 114 36 Z" fill={C.skinDk} />
          {/* eye sockets under the heavy brow */}
          <ellipse cx="87" cy="75" rx="12" ry="7" fill={url("sock")} />
          <ellipse cx="113" cy="75" rx="12" ry="7" fill={url("sock")} />
          {/* lit temple and near cheek, warm from the torch */}
          <path d="M69 60 C73 66 75 74 75 82 C76 88 78 92 81 96 C76 94 72 90 70.5 84 C68.5 76 68.5 68 69 60 Z" fill={C.skinWarm} opacity="0.5" />
          <path d="M80 54 C88 50.5 99 50 108 51.5 C100 54.5 89 55.5 80 56 Z" fill={C.skinWarm} opacity="0.55" />
          <path d="M76 86 C79.5 83.5 85.5 83.5 89 86.5 C85 88 80.5 88 76 87.5 Z" fill={C.skinWarm} opacity="0.6" />
          {/* weathering: forehead furrows, crow's feet, under-eye bags */}
          <path d="M82 59.6 Q94 57.4 108 59 Q94 58.6 82 60.8 Z M85 63.6 Q95 62 106 63.2 Q95 63 85 64.6 Z" fill={C.skinDeep} opacity="0.5" />
          <path d="M76.5 77.5 L73 76 M76.8 79.4 L73.4 80.2 M123.5 77.5 L127 76 M123.2 79.4 L126.6 80.2" stroke={C.skinDeep} strokeWidth="0.6" opacity="0.6" />
          <path d="M81 82 C85 84 90 84 94 82.4 C90 85.6 85 85.8 81 82 Z" fill={C.skinDk} opacity="0.55" />
          <path d="M106 82.4 C110 84 115 84 119 82 C115 85.8 110 85.6 106 82.4 Z" fill={C.skinDeep} opacity="0.5" />
        </g>
        {/* rim light on the face */}
        <path d="M131 58 C133.6 74 132.6 90 128 101 C130 90 131 74 129.4 58 Z" fill={C.torch} opacity="0.9" />
      </g>

      {/* ---------- eyes and brows: calm, level, unimpressed ---------- */}
      <g>
        <path d={eyeL} fill="#d7cbbd" />
        <g clipPath={url("eyeL")}>
          <circle cx="87.2" cy="77.6" r="3.3" fill="#2a3440" />
          <circle cx="87.2" cy="77.6" r="2.5" fill="#62778a" />
          <circle cx="87.2" cy="77.6" r="1.3" fill="#0c0f12" />
          <path d="M78 72 H96 V76.6 C90 75.4 84 75.6 78 77.8 Z" fill={C.skinDeep} opacity="0.6" />
        </g>
        <circle cx="86.1" cy="76.9" r="0.7" fill="#fbf6ee" />
        <path d="M79 77.8 C83 73.8 90 73.4 95 77 C90 75.2 84 75.4 79 77.8 Z" fill="#1c100a" />
        <path d="M78.6 75.4 C83 72.4 90 72 95.4 75 C90 73.6 84 73.8 78.6 75.4 Z" fill={C.skinDk} />
        <path d="M120.5 77.6 C117 74.2 110 73.8 105.5 77.2 C109 80.2 116 80.6 120.5 77.6 Z" fill="#b8ab9d" />
        <g clipPath={url("eyeR")}>
          <circle cx="112.8" cy="77.6" r="3.3" fill="#26303b" />
          <circle cx="112.8" cy="77.6" r="2.5" fill="#556879" />
          <circle cx="112.8" cy="77.6" r="1.3" fill="#0c0f12" />
          <path d="M122 72 H104 V76.6 C110 75.4 116 75.6 122 77.8 Z" fill={C.skinDeep} opacity="0.65" />
        </g>
        <circle cx="111.7" cy="76.9" r="0.65" fill="#efe6da" />
        <path d="M121 77.8 C117 73.8 110 73.4 105 77 C110 75.2 116 75.4 121 77.8 Z" fill="#1c100a" />
        <path d="M121.4 75.4 C117 72.4 110 72 104.6 75 C110 73.6 116 73.8 121.4 75.4 Z" fill={C.skinDeep} />
        {/* heavy, straight brows */}
        <path d="M74.5 70.6 C81 66.2 90 65.8 97.6 69 L97 72.6 C90 70.2 82.6 70.2 75.6 73 Z" fill={C.greyDk} />
        <path d="M76 70 C82 67 89 66.6 95 68.4" stroke={C.greyHi} strokeWidth="0.9" fill="none" opacity="0.8" />
        <path d="M125.5 70.6 C119 66.2 110 65.8 102.4 69 L103 72.6 C110 70.2 117.4 70.2 124.4 73 Z" fill={C.greyDeep} />
        <path d="M124 70 C118 67 111 66.6 105 68.4" stroke={C.grey} strokeWidth="0.8" fill="none" opacity="0.6" />
        <path d="M98.8 70.4 L99.2 75 M101.2 70.4 L100.8 75" stroke={C.skinDeep} strokeWidth="0.7" opacity="0.6" />
      </g>

      {/* ---------- nose ---------- */}
      <g>
        <path d="M102 77 C103 85 105.6 90 108.6 94 C109.8 96 108.8 98 106 98.6 C104 99 102 98.8 100.4 98.4 C102.6 92 102.8 85 102 77 Z" fill={C.skinDk} />
        <path d="M91.2 96 C92.2 92.8 95.4 92.2 97 94.4 C95.6 97 93.4 97.6 91.2 96 Z" fill={C.skin} />
        <path d="M98.4 79 C98 84 98 88 98.2 91" stroke={C.skinWarm} strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
        <ellipse cx="98.6" cy="94.4" rx="2" ry="1.4" fill={C.skinWarm} opacity="0.8" />
      </g>

      {/* ---------- hair: close-cropped grey, sideburns into the beard ---------- */}
      <g>
        <path d="M68 66 C66 45 80 30 100 30 C120 30 134 45 132 66 C131 59 129.5 53 126 49.6 C122 47.4 118 47 114 46.4 C108 45.6 103 45.4 100 47.4 C97 45.4 92 45.6 86 46.4 C82 47 78 47.4 74 49.6 C70.5 53 69 59 68 66 Z" fill={url("hair")} />
        <path d="M74 47 C78 39 87 33.6 99 32.6 C89 36 82 41 78 47.4 Z" fill={C.greyHi} opacity="0.5" />
        <path d="M127 50.5 C129.5 54 131 59 132 66 C134 48 125 36 113 32 C121 37 126 44 127 50.5 Z" fill={C.greyDeep} opacity="0.6" />
        <path d="M114 31.4 C125 35 131.6 45 131.8 58" stroke={C.torch} strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <g stroke="#5c5955" strokeWidth="0.6" opacity="0.6">
          <path d="M82 40 l2 3 M90 37 l1.6 3 M98 35.6 l1 3 M106 36 l0 3 M114 38 l-1 3 M121 41.6 l-1.6 3 M78 46 l1.4 2.4 M86 42.6 l1.2 2.6 M95 41 l0.8 2.8 M104 41 l0 2.8 M112 42.4 l-0.8 2.6 M120 45.6 l-1.2 2.4 " />
        </g>
        <path d="M67.8 60 C67.2 67 67.4 74 68.6 80 L72.6 86 C71.4 78 70.8 70 71.2 63 C70.4 61.6 69.2 60.6 67.8 60 Z" fill={C.grey} />
        <path d="M132.2 60 C132.8 67 132.6 74 131.4 80 L127.4 86 C128.6 78 129.2 70 128.8 63 C129.6 61.6 130.8 60.6 132.2 60 Z" fill={C.greyDk} />
      </g>

      {/* ---------- beard, mustache, mouth ---------- */}
      <g>
        <path
          d="M68.6 74 C67.6 86 68.6 96 70.6 105 C71.6 113 73.6 119 76.4 122.6 C78 124.6 81 125 85 125 H115 C119 125 122 124.6 123.6 122.6 C126.4 119 128.4 113 129.4 105 C131.4 96 132.4 86 131.4 74 C129.6 82 127.6 88 124.6 91 L123.4 89.6 L121.6 94.4 L119.4 93.4 C117 97.6 112 99.6 100 100.4 C88 99.6 83 97.6 80.6 93.4 L78.4 94.4 L76.6 89.6 L75.4 91 C72.4 88 70.4 82 68.6 74 Z"
          fill={url("beard")}
        />
        {/* shadow plane on the far side and under the mouth */}
        <path d="M118 100 C124 94 128.6 86 131 76 C132 88 131 98 129.4 105 C128.4 113 126.4 119 123.6 122.6 C122 124.6 119 125 115 125 H108 C116 116 119 108 118 100 Z" fill={C.greyDk} opacity="0.8" />
        <path d="M86 114 C92 117 108 117 114 114 C112 120 106 122 100 122 C94 122 88 120 86 114 Z" fill={C.greyDk} opacity="0.45" />
        <path d="M78 124.6 H122 V125 H78 Z" fill={C.greyDeep} />
        {/* lit plane down the near jaw */}
        <path d="M70.6 86 C71.4 96 73 106 76 114 C78 119 80 122 83 124 C79.4 116 78 106 77.6 98 C76 94 73 90 70.6 86 Z" fill="#f1ece2" opacity="0.35" />
        {/* soft edge where beard meets cheek */}
        <path d="M80.6 93.4 C83 97.6 88 99.6 100 100.4 C112 99.6 117 97.6 119.4 93.4 C117 99 112 101.6 100 102.2 C88 101.6 83 99 80.6 93.4 Z" fill={C.greyDk} opacity="0.5" />
        <path d="M92 111 C96 113 104 113 108 111 C105 115 95 115 92 111 Z" fill={C.greyDk} opacity="0.6" />
        {/* hair texture */}
        <g stroke={C.greyDk} strokeWidth="0.6" fill="none" opacity="0.6">
          <path d="M75 100 q1 8 3 14 M80 104 q1 8 3 14 M88 112 q0 6 1 10 M112 112 q0 6 -1 10 M120 104 q-1 8 -3 14 M125 100 q-1 8 -3 14" />
        </g>
        <path d="M73.4 96 q1.6 10 4.4 18 M84 108 q1 7 2 13" stroke={C.greyHi} strokeWidth="0.7" fill="none" opacity="0.7" />
        {/* lower lip and parting: flat, unmoved */}
        <path d="M91 107 C95 106.4 105 106.4 109 107 C107.6 110 104 111 100 111 C96 111 92.4 110 91 107 Z" fill={C.lipLo} />
        <ellipse cx="97.4" cy="108.8" rx="2.8" ry="0.8" fill="#bd876c" opacity="0.8" />
        <path d="M104 107.4 C106 107.2 107.8 107.1 109 107 C107.6 110 104 111 101 111 C104 109.8 104.6 108.6 104 107.4 Z" fill={C.lip} opacity="0.5" />
        <path d="M89 106.8 C93 106.4 107 106.4 111 106.8" stroke="#2a150c" strokeWidth="1" fill="none" strokeLinecap="round" />
        {/* cropped mustache */}
        <path
          d="M100 98.6 C94 98 88 99.8 84.4 104.6 C83.8 106.8 85.8 107.2 87.8 106.2 C91.6 104.6 96 104 100 104.4 C104 104 108.4 104.6 112.2 106.2 C114.2 107.2 116.2 106.8 115.6 104.6 C112 99.8 106 98 100 98.6 Z"
          fill={C.grey}
        />
        <path d="M105.6 99 C110 100.2 113.6 102 115.6 104.6 C116.2 106.8 114.2 107.2 112.2 106.2 C110 105.2 107.6 104.6 105.2 104.2 C106.4 102.6 106.6 100.6 105.6 99 Z" fill={C.greyDk} />
        <path d="M87.6 102.6 C91 100.2 95 99.4 99 99.6" stroke="#f3eee6" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        {/* rim light down the beard */}
        <path d="M131 78 C131.8 88 131 97 129.2 105 C128.2 112.6 126.2 118.6 123.6 122.4" stroke={C.torch} strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </g>

      {/* ---------- prop: torch raised in his fist ---------- */}
      <g>
        {/* sleeve rising from the lower left, quilted, with a dark cuff */}
        <path d="M-5 250 V202 C2 186 14 170 26 158 L58 156 C58 182 56 214 54 250 Z" fill={C.slate} />
        <path d="M-5 202 C2 186 14 170 26 158 L34 158 C24 172 14 190 6 212 Z" fill={C.slateHi} opacity="0.8" />
        <path d="M58 156 C58 182 56 214 54 250 H44 C48 214 50 184 50 156 Z" fill={C.slateDeep} opacity="0.7" />
        <path d="M14 182 C26 178 40 177 56 178 M6 204 C22 199 38 198 55 199 M0 228 C18 222 36 221 54 222" stroke={C.slateDeep} strokeWidth="1.6" fill="none" opacity="0.7" />
        <path d="M24 150 C34 148 46 148 58 150 L58 160 C46 158 34 158 22 160 Z" fill={C.leather} />
        <path d="M24 150 C34 148 46 148 58 150" stroke="#7a5a40" strokeWidth="0.9" fill="none" />
        {/* shaft */}
        <path d="M37 98 H46 L45 178 H38 Z" fill={url("shaft")} />
        <path d="M37.6 100 L38.4 176" stroke="#a87c4c" strokeWidth="0.9" opacity="0.7" />
        {/* fist around the shaft: back of the hand, stacked fingers, thumb */}
        <path d="M33 120 C28 120 25 124 25 130 V144 C25 150 28 153 33 153 H40 V120 Z" fill={C.skinDk} />
        <path d="M27 128 C27 124 29 122 32 121 C30 124 29.4 127 29.4 131 V143 C29.4 146 30 149 32 151 C29 150 27 147 27 143 Z" fill={C.skinHi} opacity="0.7" />
        <path d="M33 121.6 H50 C53.6 121.6 55.6 123.6 55.6 126 C55.6 128.4 53.6 130.4 50 130.4 H33 Z" fill={C.skin} />
        <path d="M33 129.6 H51 C54.6 129.6 56.4 131.8 56.4 134.2 C56.4 136.6 54.6 138.6 51 138.6 H33 Z" fill="#9b6a47" />
        <path d="M33 137.8 H50.4 C54 137.8 55.8 140 55.8 142.2 C55.8 144.6 54 146.6 50.4 146.6 H33 Z" fill="#8e603f" />
        <path d="M33.4 145.8 H48.6 C51.8 145.8 53.4 147.8 53.4 149.8 C53.4 151.8 51.8 153.6 48.6 153.6 H33.4 Z" fill={C.skinDk} />
        <path d="M33 129.4 H51 C53 129.4 54.4 130 55 131 M33 137.6 H50.6 C52.6 137.6 54 138.2 54.6 139.2 M33.4 145.6 H49 C51 145.6 52.4 146.2 53 147" stroke={C.skinDeep} strokeWidth="0.9" fill="none" />
        <path d="M35 123 H49 C51.6 123 53.4 124 54 125.2 M35 131 H50 C52.6 131 54.4 132 55 133.2 M35 139.2 H49.6 C52 139.2 53.8 140.2 54.4 141.4" stroke={C.skinWarm} strokeWidth="1" fill="none" opacity="0.85" />
        <path d="M26 126 C29 120.6 37 118.4 45 119 C48.6 119.2 49.6 121.6 47.8 123.4 C41.6 124 35.6 125.4 30.4 128.4 Z" fill={C.skinHi} />
        <path d="M30 121.6 C35 119.6 41 119 46 119.4" stroke={C.skinWarm} strokeWidth="0.9" fill="none" />
        <path d="M55 123.4 C56.4 125 56.4 127.2 55.8 129 M56.2 131.6 C57.6 133.2 57.4 135.6 56.6 137.2 M55.8 140 C57 141.6 56.8 143.8 56 145.2" stroke={C.torch} strokeWidth="1" fill="none" strokeLinecap="round" />
        {/* torch head: pitch-soaked wrap bound with iron */}
        <path d="M33.4 86 H49.6 L47 102 H36 Z" fill="#2a1a12" />
        <path d="M33.4 86 H49.6 L49.2 88.6 H33.8 Z M34.6 94 H48.4 L48 96.4 H35 Z" fill={C.iron} />
        <path d="M33.4 86 H38 L38.4 88.6 H33.8 Z" fill={C.ironHi} />
        <path d="M37 90 h3 M42 91.4 h3 M38 99 h3 M43 98.6 h2" stroke={C.torch} strokeWidth="1" opacity="0.9" />
        {/* flame */}
        <path d="M41 14 C44 26 50 32 54 42 C58 52 56 64 53 74 C51.6 80 50.4 84 49.6 88 H33.4 C31 82 28.4 74 28.6 64 C28.8 54 33 48 35.6 40 C36.6 46 38.6 48 39.6 50 C38.6 38 39.4 26 41 14 Z" fill={url("flame")} />
        <path d="M44 34 C48 42 52.6 52 51.6 64 C51 74 49 82 47.6 88 H35.4 C33.4 80 32.4 72 33.4 64 C34.4 56 38 52 40.4 46 C41.4 52 42.6 54 43.6 56 C43 48 43 42 44 34 Z" fill={C.torch} />
        <path d="M42.6 56 C46.6 62 48.4 70 47.6 77 C47 82 45.6 86 44.4 88 H38.4 C37 84 36.4 79 37 74 C37.6 68 40.4 64 42.6 56 Z" fill={C.torchHot} />
        <path d="M52 28 C53.4 32 53.4 36 52.4 39 C51 36 51 32 52 28 Z" fill={C.torchDk} opacity="0.7" />
        <circle cx="32" cy="30" r="0.9" fill={C.torch} opacity="0.8" />
        <circle cx="49" cy="20" r="0.7" fill={C.torch} opacity="0.7" />
      </g>
    </svg>
  );
}

import { useId } from "react";

// Poisoner, "Slow Cup". The court's most charming cupbearer: a young man with glossy black curls
// and a too-sweet smile, offering a jewelled goblet that breathes a thread of mint vapour, one hand
// on his heart with a tiny vial tucked between the fingers. A candlelit banquet hall behind him.
// Drawn to the contract in ./README.md (200x250 canvas, key light upper left, mint rim right).

const C = {
  // character colours
  plum: "#4a1040",
  plumDk: "#2a0824",
  plumDeep: "#1a0517",
  plumHi: "#7a2a68",
  plumSheen: "#9a4486",
  mint: "#7dffb0",
  mintDk: "#3fae78",
  // skin (warm brown)
  skin: "#8a5638",
  skinDk: "#5f3624",
  skinDeep: "#43231a",
  skinHi: "#aa7048",
  skinWarm: "#c88a5e",
  lip: "#5e2a26",
  lipLo: "#83443a",
  // hair
  hair: "#1c1320",
  hairDk: "#050307",
  hairHi: "#55486a",
  // gold
  gold: "#c49a44",
  goldDk: "#6e4c1c",
  goldHi: "#f2d98c",
  ruby: "#a0164e",
  // background
  wall: "#2c0f28",
  drape: "#3a1034",
  flame: "#ffd690",
};

export function PoisonerPortrait() {
  const id = useId();
  const u = (n: string) => `${id}-${n}`;
  const url = (n: string) => `url(#${u(n)})`;
  // a crescent hugging a curl between angles a0 and a1 (degrees): gloss or shadow on one curl
  const cres = (x: number, y: number, r: number, a0: number, a1: number) => {
    const rad = (a: number) => (a * Math.PI) / 180;
    const p = (a: number) => `${(x + r * Math.cos(rad(a))).toFixed(1)} ${(y + r * Math.sin(rad(a))).toFixed(1)}`;
    return `M${p(a0)} A${r} ${r} 0 0 1 ${p(a1)} A${(r * 1.5).toFixed(1)} ${(r * 1.5).toFixed(1)} 0 0 0 ${p(a0)} Z`;
  };
  const face =
    "M100 40 C82 40 70 52 69 67 C68 81 69 92 72 100 C75 108 84 115 92 117.5 C96 118.6 104 118.6 108 117.5 C116 115 125 108 128 100 C131 92 132 81 131 67 C130 52 118 40 100 40 Z";
  const eyeL = "M79.4 77.6 C83 73.4 90 73 94.6 76.8 C91 79.4 84 79.8 79.4 77.6 Z";
  const eyeR = "M120.6 77.6 C117 73.4 110 73 105.4 76.8 C109 79.4 116 79.8 120.6 77.6 Z";
  // curls: [cx, cy, r]; back mass first, fringe second
  const backCurls = [
    [70, 47, 8], [79, 36, 9], [92, 29.5, 9.5], [107, 29, 9.5], [121, 34, 9], [131, 45, 8.5],
    [65, 59, 7], [135, 58, 7],
  ];
  const fringe = [
    [72, 55, 6.5], [81, 48, 7.5], [94, 45, 8], [108, 45, 8], [120, 49, 7.5], [128, 57, 6.5],
  ];

  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c0819" />
          <stop offset="0.5" stopColor={C.wall} />
          <stop offset="1" stopColor="#160614" />
        </linearGradient>
        <radialGradient id={u("glow")} cx="100" cy="74" r="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.mint} stopOpacity="0.32" />
          <stop offset="0.55" stopColor={C.mint} stopOpacity="0.1" />
          <stop offset="1" stopColor={C.mint} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("candle")} cx="160" cy="58" r="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e0a060" stopOpacity="0.22" />
          <stop offset="1" stopColor={C.flame} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("vig")} cx="100" cy="90" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.45" stopColor="#08020a" stopOpacity="0" />
          <stop offset="1" stopColor="#08020a" stopOpacity="0.85" />
        </radialGradient>
        <radialGradient id={u("haze")}>
          <stop offset="0" stopColor={C.mint} stopOpacity="0.16" />
          <stop offset="1" stopColor={C.mint} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("cheek")}>
          <stop offset="0" stopColor={C.skinWarm} stopOpacity="0.55" />
          <stop offset="1" stopColor={C.skinWarm} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={u("drapeL")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#14050f" />
          <stop offset="0.6" stopColor={C.drape} />
          <stop offset="1" stopColor="#240920" />
        </linearGradient>
        <linearGradient id={u("drapeR")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#240920" />
          <stop offset="0.4" stopColor="#30102b" />
          <stop offset="1" stopColor="#10040d" />
        </linearGradient>
        <linearGradient id={u("coat")} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor={C.plumHi} />
          <stop offset="0.45" stopColor={C.plum} />
          <stop offset="1" stopColor={C.plumDeep} />
        </linearGradient>
        <linearGradient id={u("sleeveL")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={C.plumSheen} />
          <stop offset="0.5" stopColor={C.plum} />
          <stop offset="1" stopColor={C.plumDk} />
        </linearGradient>
        <radialGradient id={u("skin")} cx="88" cy="62" r="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.skinHi} />
          <stop offset="0.5" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinDk} />
        </radialGradient>
        <linearGradient id={u("hand")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.skinWarm} />
          <stop offset="0.5" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinDk} />
        </linearGradient>
        <linearGradient id={u("gold")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={C.goldHi} />
          <stop offset="0.35" stopColor={C.gold} />
          <stop offset="1" stopColor={C.goldDk} />
        </linearGradient>
        <linearGradient id={u("vapour")} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={C.mint} stopOpacity="0.85" />
          <stop offset="1" stopColor={C.mint} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={u("sock")}>
          <stop offset="0" stopColor={C.skinDeep} stopOpacity="0.7" />
          <stop offset="0.6" stopColor={C.skinDeep} stopOpacity="0.35" />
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

      {/* ---------- background: hall wall, drapes, candelabrum, banquet table, mint haze ---------- */}
      <g>
        <rect width="200" height="250" fill={url("wall")} />
        {/* a tall dim archway far behind */}
        <path d="M62 130 V60 C62 34 80 20 100 20 C120 20 138 34 138 60 V130 Z" fill="#3a1435" />
        <rect width="200" height="250" fill={url("glow")} />
        <rect width="200" height="250" fill={url("candle")} />
        {/* left drape, gathered by a tieback */}
        <path d="M0 0 H40 C36 30 30 60 26 92 C34 110 36 140 30 180 H0 Z" fill={url("drapeL")} />
        <path d="M14 0 C16 30 18 60 22 92 C26 116 24 150 18 180 H12 C18 150 18 118 16 94 C12 60 10 30 8 0 Z" fill="#521747" opacity="0.6" />
        <path d="M30 0 C28 30 24 60 22 92 C28 112 30 140 26 180 H22 C26 140 24 112 18 94 C22 60 24 30 24 0 Z" fill="#12040e" opacity="0.5" />
        <path d="M14 90 C20 92 26 92 30 90 L30 96 C26 98 20 98 14 96 Z" fill={C.goldDk} />
        {/* right drape */}
        <path d="M200 0 H164 C168 30 172 60 176 92 C168 110 166 140 172 180 H200 Z" fill={url("drapeR")} />
        <path d="M186 0 C184 30 182 60 180 92 C176 116 178 150 184 180 H190 C184 150 184 118 186 94 C190 60 192 30 194 0 Z" fill="#12040e" opacity="0.55" />
        {/* valance swag along the top */}
        <path d="M0 0 H200 V8 C170 20 130 20 100 12 C70 20 30 20 0 8 Z" fill="#2c0b28" />
        <path d="M0 8 C30 20 70 20 100 12 C130 20 170 20 200 8 V10 C170 22 130 22 100 14 C70 22 30 22 0 10 Z" fill={C.goldDk} opacity="0.8" />
        {/* candelabrum: three candles behind his shoulder */}
        <path d="M158.6 70 H161.4 V130 H158.6 Z" fill="#5a3e1c" />
        <path d="M146 70 C146 78 152 82 160 82 C168 82 174 78 174 70 L172 70 C172 76 167 80 160 80 C153 80 148 76 148 70 Z" fill="#6e4c1c" />
        <path d="M144 66 H150 V71 H144 Z M157 58 H163 V63 H157 Z M170 66 H176 V71 H170 Z" fill="#7a5a26" />
        <path d="M145 52 H149 V66 H145 Z M158 44 H162 V58 H158 Z M171 52 H175 V66 H171 Z" fill="#b8a088" />
        <path d="M147.6 52 H149 V66 H147.6 Z M160.6 44 H162 V58 H160.6 Z M173.6 52 H175 V66 H173.6 Z" fill="#8f7a66" />
        <path d="M147 44 C149 47 149.4 50 147 52 C144.6 50 145 47 147 44 Z M160 36 C162 39 162.4 42 160 44 C157.6 42 158 39 160 36 Z M173 44 C175 47 175.4 50 173 52 C170.6 50 171 47 173 44 Z" fill={C.flame} />
        {/* banquet table edge */}
        <path d="M0 126 H200 V250 H0 Z" fill="#1c0919" />
        <path d="M0 126 H200 V128.5 H0 Z" fill="#4a1d42" />
        <ellipse cx="56" cy="118" rx="70" ry="22" fill={url("haze")} />
        <rect width="200" height="250" fill={url("vig")} />
      </g>

      {/* ---------- body: velvet doublet, embroidery, buttons ---------- */}
      <g>
        <path d="M-5 250 V168 C10 152 40 140 72 133 L128 133 C160 140 190 152 205 168 V250 Z" fill={url("coat")} />
        {/* lit shoulder plane and shadowed far side */}
        <path d="M-5 168 C10 152 40 140 66 135 C46 144 24 156 8 172 C4 178 -2 186 -5 190 Z" fill={C.plumSheen} opacity="0.5" />
        <path d="M150 142 C172 150 192 160 205 170 V250 H160 C164 220 162 180 150 142 Z" fill={C.plumDeep} opacity="0.55" />
        <path d="M130 134 C160 140 190 152 205 167 V168.6 C190 154 160 141.6 130 135.4 Z" fill={C.mint} opacity="0.85" />
        {/* front closure: shadow line, gold buttons, mint embroidery */}
        <path d="M102 140 C103 170 104 210 104 250 H108 C108 210 106 170 104 140 Z" fill={C.plumDeep} opacity="0.8" />
        {[148, 158, 168].map((y) => (
          <g key={y}>
            <circle cx={102.6} cy={y} r="2" fill={C.goldDk} />
            <circle cx={102.2} cy={y - 0.4} r="1.4" fill={C.gold} />
            <circle cx={101.8} cy={y - 0.8} r="0.5" fill={C.goldHi} />
          </g>
        ))}
        <g fill="none" stroke={C.mint} strokeWidth="0.8" strokeLinecap="round" opacity="0.8">
          <path d="M97 142 C93 150 93 158 97 166 C93 172 92 180 95 188" />
          <path d="M95 150 C91 150 89 153 90 156 M95 166 C91 165 88 168 89 171" />
          <path d="M108 142 C111 150 111 158 108 166 C111 172 112 180 110 188" opacity="0.55" />
        </g>
      </g>

      {/* ---------- back of the collar and neck ---------- */}
      <g>
        <path d="M74 108 C84 104 116 104 126 108 L128 134 H72 Z" fill={C.plumDeep} />
        <path d="M86 100 L83 134 H117 L114 100 Z" fill={C.skin} />
        <path d="M106 102 L114 100 L117 134 H104 C108 122 108 112 106 102 Z" fill={C.skinDk} />
        <path d="M84 106 C92 116 108 118 116 106 V124 C108 128 92 128 84 124 Z" fill={C.skinDeep} opacity="0.7" />
      </g>

      {/* ---------- high collar, flared, mint-edged ---------- */}
      <g>
        <path d="M73 106 C78 105 84 109 86.5 114 C86 124 90 134 97 141 L70 142 C68 130 69 116 73 106 Z" fill={C.plumHi} />
        <path d="M73 106 C71 116 70 130 72 141 L78 141 C75 130 75 116 76 108 Z" fill={C.plumSheen} opacity="0.6" />
        <path d="M127 106 C122 105 116 109 113.5 114 C114 124 110 134 103 141 L130 142 C132 130 131 116 127 106 Z" fill={C.plumDk} />
        <path d="M74 107 C79 106.5 84 110 86 114.5 C85.6 124 89.6 133.6 96.4 140.4" stroke={C.mint} strokeWidth="1" fill="none" opacity="0.85" />
        <path d="M126 107 C121 106.5 116 110 114 114.5 C114.4 124 110.4 133.6 103.6 140.4" stroke={C.mintDk} strokeWidth="0.9" fill="none" opacity="0.8" />
        <path d="M127 106 C131 116 132 130 130 142 L129 142 C130.4 130 129.8 116 126.2 107 Z" fill={C.mint} opacity="0.7" />
        {/* doublet front buttoned up to the throat */}
        <path d="M86 128 C93 125 107 125 114 128 L104 142 H96 Z" fill={C.plum} />
        <path d="M104 126 C108 126 112 127 114 128 L104 142 H100 Z" fill={C.plumDk} />
        <path d="M86.6 128.4 L97 141 M113.4 128.4 L103 141" stroke={C.mint} strokeWidth="0.7" opacity="0.7" />
      </g>

      {/* ---------- hair (behind head): curl mass ---------- */}
      <g>
        <path d="M63 84 C58 62 64 32 100 25 C136 32 142 62 137 84 C135 88 131 88 129 84 L71 84 C69 88 65 88 63 84 Z" fill={C.hair} />
        {backCurls.map(([x, y, r]) => (
          <g key={`b${x}`}>
            <circle cx={x} cy={y} r={r} fill={C.hair} />
            <path d={cres(x, y, r * 0.86, 10, 120)} fill={C.hairDk} opacity="0.6" />
            <path d={cres(x, y, r * 0.8, 190, 290)} fill={x > 114 ? C.mint : C.hairHi} opacity={x > 114 ? 0.6 : 0.75} />
          </g>
        ))}
      </g>

      {/* ---------- head ---------- */}
      <g>
        {/* ears, earring on the lit side */}
        <ellipse cx="68.5" cy="84" rx="4.6" ry="8.6" fill={C.skin} />
        <path d="M67 78 C70 81 70 87 68 91" stroke={C.skinDeep} strokeWidth="1.3" fill="none" />
        <ellipse cx="131.5" cy="84" rx="4.6" ry="8.6" fill={C.skinDk} />
        <path d="M135.4 77 C137 83 136.4 89 133.4 93" stroke={C.mint} strokeWidth="1" fill="none" opacity="0.85" />
        <circle cx="67.6" cy="95.4" r="2.2" fill="none" stroke={C.gold} strokeWidth="0.9" />
        <circle cx="67.6" cy="98" r="1.3" fill={C.mint} />
        <circle cx="67.2" cy="97.6" r="0.45" fill="#eafff2" />
        {/* face base */}
        <path d={face} fill={url("skin")} />
        <g clipPath={url("face")}>
          {/* shadow side */}
          <path d="M114 40 C124 46 132 60 132 72 C132 86 130 98 125 106 C119 114 109 120 100 121 C107 116 112 110 115 102 C117 96 116 90 119 84 C121 78 120 72 117 66 C115 58 117 50 114 40 Z" fill={C.skinDk} />
          {/* under-jaw shadow */}
          <path d="M72 103 C80 112 91 116 100 116 C109 116 120 112 128 103 L128 124 H72 Z" fill={C.skinDeep} opacity="0.4" />
          {/* eye sockets */}
          <ellipse cx="87" cy="75" rx="11" ry="6.5" fill={url("sock")} />
          <ellipse cx="113" cy="75" rx="11" ry="6.5" fill={url("sock")} />
          {/* lit temple-to-jaw plane, cheek apple raised by the smile */}
          <path d="M70 62 C74 66 76 74 76 82 C78 90 80 96 84 101 C79 99 74 94 72 88 C69 80 69 70 70 62 Z" fill={C.skinHi} opacity="0.45" />
          <ellipse cx="83" cy="88" rx="9" ry="5.5" fill={url("cheek")} />
          {/* forehead highlight */}
          <path d="M80 62 C87 58.5 98 58 107 59.5 C100 62.5 89 63.5 80 64 Z" fill={C.skinWarm} opacity="0.5" />
          {/* smile folds */}
          <path d="M92.4 95.4 C89.4 97.8 87.8 100.4 88 103.4 C89 100.8 91 98.4 94 96.8 Z" fill={C.skinDk} opacity="0.5" />
          <path d="M107.6 95.4 C110.6 97.8 112.2 100.4 112 103.4 C111 100.8 109 98.4 106 96.8 Z" fill={C.skinDeep} opacity="0.55" />
          {/* chin */}
          <ellipse cx="97.6" cy="113.2" rx="3" ry="1.2" fill={C.skinWarm} opacity="0.3" />
        </g>
        {/* mint rim light on the face */}
        <path d="M130.6 76 C131.6 88 130.4 97 127 104 C128.8 96 129.6 87 129 76 Z" fill={C.mint} opacity="0.85" />
      </g>

      {/* ---------- face features ---------- */}
      <g>
        {/* brows: gently arched, the near one lifted a touch */}
        <path d="M76.4 69.6 C82 65 90 64.6 96.6 68.6 L96 71 C90 68.4 83 68.6 77.2 71.4 Z" fill={C.hair} />
        <path d="M123.6 70.6 C118 66.6 110 66.4 103.4 69.4 L104 71.8 C110 69.6 117 70 122.8 72.4 Z" fill={C.hair} />
        {/* left eye (lit) */}
        <path d={eyeL} fill="#dccbbd" />
        <g clipPath={url("eyeL")}>
          <circle cx="87.6" cy="76.6" r="3.4" fill="#1e0f0a" />
          <circle cx="87.6" cy="76.6" r="2.6" fill="#3e2214" />
          <circle cx="87.6" cy="76.6" r="1.4" fill="#0a0504" />
          <path d="M79 72 H95 V76 C90 74.4 84 74.6 79 77.2 Z" fill={C.skinDeep} opacity="0.5" />
        </g>
        <circle cx="86.4" cy="75.5" r="0.85" fill="#fbf6ee" />
        <path d="M79 77.8 C83 72.6 90 72.2 95 76.6 C90 74 84 74.3 79 77.8 Z" fill="#140906" />
        <path d="M81 78.8 C85 80.4 90.4 80.2 93.6 78.4" stroke={C.skinDeep} strokeWidth="0.6" fill="none" opacity="0.5" />
        {/* right eye (shadow side) */}
        <path d={eyeR} fill="#b6a294" />
        <g clipPath={url("eyeR")}>
          <circle cx="112.4" cy="76.6" r="3.4" fill="#1e0f0a" />
          <circle cx="112.4" cy="76.6" r="2.6" fill="#3a2014" />
          <circle cx="112.4" cy="76.6" r="1.4" fill="#0a0504" />
          <path d="M121 72 H105 V76 C110 74.4 116 74.6 121 77.2 Z" fill={C.skinDeep} opacity="0.55" />
        </g>
        <circle cx="111.2" cy="75.5" r="0.8" fill="#f4ede4" />
        <path d="M121 77.8 C117 72.6 110 72.2 105 76.6 C110 74 116 74.3 121 77.8 Z" fill="#140906" />
        <path d="M119 78.8 C115 80.4 109.6 80.2 106.4 78.4" stroke={C.skinDeep} strokeWidth="0.6" fill="none" opacity="0.55" />
        {/* nose */}
        <path d="M101.5 78 C102.5 85 104.5 89 107.4 93.4 C108.8 95.4 108 97.4 105.8 97.9 C104 98.3 102 98.1 100.4 97.8 C102.4 92 102.4 85 101.5 78 Z" fill={C.skinDk} />
        <path d="M92 95.2 C93 92.7 96 92.2 97.5 94.2 C96 96.7 94 97.7 92 95.2 Z" fill={C.skin} />
        <ellipse cx="100" cy="99.2" rx="5.4" ry="1.4" fill={C.skinDeep} opacity="0.55" />
        <path d="M98.6 79 C98.2 84 98.2 88 98.4 91" stroke={C.skinWarm} strokeWidth="2" strokeLinecap="round" opacity="0.45" />
        <ellipse cx="98.4" cy="94.2" rx="1.8" ry="1.2" fill={C.skinWarm} opacity="0.8" />
        {/* mouth: a closed, too-sweet smile, one corner lifted higher */}
        <path d="M89.5 103.2 C93 102.2 96.4 101.4 98.8 102.2 C99.5 102.5 100.5 102.5 101.2 102.2 C103.6 101.4 107 101.6 111 101.6 C108 104.4 104 105.4 100 105.4 C96 105.4 92.6 104.8 89.5 103.2 Z" fill={C.lip} />
        <path d="M91.4 104.8 C95.6 106 104.6 106 109.4 103.8 C107.8 107.8 104 109.4 100 109.4 C96.2 109.4 92.8 108 91.4 104.8 Z" fill={C.lipLo} />
        <path d="M103 105.6 C105.6 105.4 107.8 104.8 109.4 103.8 C107.8 107.8 104 109.4 101 109.4 C103.8 108.4 104.4 107 103 105.6 Z" fill={C.lip} opacity="0.4" />
        <ellipse cx="97.4" cy="107.2" rx="2.8" ry="0.8" fill={C.skinWarm} opacity="0.6" />
        <path d="M89 102.9 C93 105.3 107 105.3 111.6 101.2" stroke="#2e130d" strokeWidth="0.75" fill="none" strokeLinecap="round" />
        <path d="M88.2 101.8 C88.6 102.8 89.4 103.4 90.4 103.6 C89.4 103 88.8 102.4 88.2 101.8 Z M112.4 100.6 C112.2 101.8 111.4 102.6 110.4 102.8 C111.2 102.2 111.8 101.4 112.4 100.6 Z" fill={C.skinDeep} />
      </g>

      {/* ---------- hair on top: glossy fringe of curls ---------- */}
      <g>
        {/* sideburns */}
        <path d="M68.4 58 L74.4 60 C73.6 66 72.6 72 71 78 C70 72 69 66 68.4 58 Z" fill={C.hair} />
        <path d="M131.6 58 L125.6 60 C126.4 66 127.4 72 129 78 C130 72 131 66 131.6 58 Z" fill={C.hair} />
        {fringe.map(([x, y, r]) => (
          <g key={`f${x}`}>
            <circle cx={x} cy={y} r={r} fill={C.hair} />
            <path d={cres(x, y, r * 0.86, 10, 125)} fill={C.hairDk} opacity="0.6" />
            <path d={cres(x, y, r * 0.78, 195, 295)} fill={x > 114 ? C.mint : C.hairHi} opacity={x > 114 ? 0.7 : 0.9} />
            <ellipse cx={x - r * 0.35} cy={y - r * 0.45} rx={r * 0.22} ry={r * 0.12} transform={`rotate(-35 ${x - r * 0.35} ${y - r * 0.45})`} fill={x > 114 ? C.mint : "#a89cc0"} opacity="0.8" />
          </g>
        ))}
      </g>

      {/* ---------- right hand on his heart, a vial between the fingers ---------- */}
      <g>
        <path d="M146 250 C150 214 150 186 144 166 L170 156 C178 186 182 218 182 250 Z" fill={C.plumDk} />
        <path d="M142 166 C150 160 161 155.6 170 156 L172.6 162 C163 161.6 152 166 146.4 172 Z" fill={C.plum} />
        <path d="M143 167.4 C151 161.6 161 157.6 170.6 158" stroke={C.mint} strokeWidth="0.8" fill="none" opacity="0.8" />
        <g transform="rotate(-22 140 156)">
          {/* vial, stoppered, tucked behind the index finger */}
          <rect x="125.2" y="134" width="5" height="16" rx="2.2" fill="#3a6a58" opacity="0.85" />
          <rect x="125.8" y="141" width="3.8" height="8.4" rx="1.8" fill={C.mint} />
          <rect x="126" y="135.4" width="1" height="12" rx="0.5" fill="#eafff2" opacity="0.7" />
          <rect x="125.4" y="130.6" width="4.6" height="4" rx="1" fill={C.gold} />
          {/* back of the hand */}
          <path d="M134 145.4 C139 144.4 145 144.8 149 147 C151 152 151 160 149.6 164.4 C145 166 139 166.4 135 165 Z" fill={url("hand")} />
          {/* fingers pointing across the chest */}
          <path d="M136 146 H120 C117.6 146 116.4 147.6 116.4 149.4 C116.4 151.2 117.6 152.6 120 152.6 H136 Z" fill={C.skinHi} />
          <path d="M136 151.4 H118 C115.4 151.4 114.2 153 114.2 154.8 C114.2 156.6 115.4 158 118 158 H136 Z" fill={C.skin} />
          <path d="M136 156.8 H119.4 C117 156.8 115.8 158.4 115.8 160.2 C115.8 162 117 163.4 119.4 163.4 H136 Z" fill={C.skin} />
          <path d="M136 162 H122.6 C120.4 162 119.4 163.4 119.4 165 C119.4 166.6 120.4 167.6 122.6 167.6 H136 Z" fill={C.skinDk} />
          <path d="M136 151.8 H120 M136 157.2 H121 M136 162.4 H124" stroke={C.skinDeep} strokeWidth="0.8" opacity="0.8" />
          <path d="M120 147.4 H134 M118.4 152.8 H134" stroke={C.skinWarm} strokeWidth="0.8" opacity="0.7" />
          <path d="M137 146 C139 152 139 158 137 164" stroke={C.skinDeep} strokeWidth="0.8" fill="none" opacity="0.5" />
          {/* gold ring */}
          <rect x="131" y="151.4" width="2.4" height="6.6" fill={C.gold} />
          <rect x="131" y="151.4" width="0.8" height="6.6" fill={C.goldHi} />
        </g>
      </g>

      {/* ---------- left hand offering the goblet ---------- */}
      <g>
        {/* sleeve rising out of frame */}
        <path d="M26 250 C28 214 34 188 38 172 L64 170 C68 190 72 220 74 250 Z" fill={url("sleeveL")} />
        <path d="M38 172 C34 190 30 214 28 250 H34 C36 218 38 192 42 174 Z" fill={C.plumSheen} opacity="0.6" />
        <path d="M36 166 H66 L65 174 H37 Z" fill={C.plumHi} />
        <path d="M36.6 167.6 H65.6 M37 172.4 H65" stroke={C.mint} strokeWidth="0.7" opacity="0.8" />
        {/* goblet: bowl, liquid, gem band, knop */}
        <path d="M33 127 C33 139 39 147.6 50 149 C61 147.6 67 139 67 127 Z" fill={url("gold")} />
        <path d="M60 129 C60 138 57 145 50 149 C61 147.6 67 139 67 127 Z" fill={C.goldDk} opacity="0.7" />
        <path d="M36 130 C36.6 136 38.6 141 42 144" stroke={C.goldHi} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M34 135.4 C44 138.4 56 138.4 66 135.4 V138.4 C56 141.4 44 141.4 34.6 138.4 Z" fill={C.goldDk} />
        <circle cx="42" cy="138.6" r="1.6" fill={C.ruby} />
        <circle cx="50" cy="139.4" r="2" fill={C.mint} />
        <circle cx="49.4" cy="138.8" r="0.6" fill="#eafff2" />
        <circle cx="58" cy="138.6" r="1.6" fill={C.ruby} />
        <circle cx="41.6" cy="138.2" r="0.5" fill="#ff9ac0" />
        <ellipse cx="50" cy="127" rx="17" ry="4.4" fill={C.goldHi} />
        <ellipse cx="50" cy="127.2" rx="15.4" ry="3.4" fill="#2a3a30" />
        <ellipse cx="51" cy="127.6" rx="10" ry="1.8" fill={C.mintDk} opacity="0.8" />
        <path d="M46 149 H54 L53 153 H47 Z" fill={url("gold")} />
        <ellipse cx="50" cy="153" rx="5" ry="2.2" fill={C.gold} />
        <ellipse cx="50" cy="171" rx="10" ry="2.6" fill={url("gold")} />
        {/* hand: knuckles to the right, thumb over the top */}
        <path d="M44 154 C40 154 38 157 38 161 V165 C38 168 40 170 44 170 H50 V154 Z" fill={C.skinDk} />
        <path d="M43 155 H55.4 C58.4 155 59.8 156.6 59.8 158.4 C59.8 160.2 58.4 161.6 55.4 161.6 H43 Z" fill={url("hand")} />
        <path d="M43 160.6 H56 C59 160.6 60.4 162.2 60.4 164 C60.4 165.8 59 167.2 56 167.2 H43 Z" fill={url("hand")} />
        <path d="M43.6 166 H54.4 C57 166 58.2 167.4 58.2 168.8 C58.2 170.4 57 171.4 54.4 171.4 H43.6 Z" fill={C.skinDk} />
        <path d="M43 161 H56 M43.6 166.4 H55" stroke={C.skinDeep} strokeWidth="0.8" />
        <path d="M45 156.2 H55 M45 161.8 H55.6" stroke={C.skinWarm} strokeWidth="0.8" opacity="0.8" />
        <path d="M37.6 158 C40 153.6 46 151.6 52 152.6 C54.4 153 55 155 53.4 156.2 C48 156 43 157.4 40 160 Z" fill={C.skin} />
        <path d="M40 155.6 C43.6 153.4 48 152.8 52 153.2" stroke={C.skinWarm} strokeWidth="0.9" fill="none" strokeLinecap="round" />
        <path d="M59.6 156.6 C61 158 61.2 160 60.4 161.6 C61.6 163 61.6 165 60.6 166.4" stroke={C.mint} strokeWidth="0.8" fill="none" opacity="0.6" />
        {/* rim on the goblet's far side */}
        <path d="M66.6 128 C66.6 137 63 144 56 148" stroke={C.mint} strokeWidth="0.9" fill="none" opacity="0.8" />
      </g>

      {/* ---------- vapour: a thin curl of mint rising from the cup ---------- */}
      <g fill="none" strokeLinecap="round">
        <path d="M50 124 C44 116 56 110 50 102 C45 95 52 88 48 80 C45 74 40 72 38 66" stroke={url("vapour")} strokeWidth="2.6" opacity="0.7" />
        <path d="M54 124 C58 118 52 112 56 106 C60 100 58 94 61 90" stroke={url("vapour")} strokeWidth="1.4" opacity="0.6" />
        <path d="M47 125 C43 120 46 114 43 110" stroke={C.mint} strokeWidth="3.4" opacity="0.18" />
      </g>
    </svg>
  );
}

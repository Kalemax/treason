import { useId } from "react";

/**
 * Corsair, Scourge of the Coast: a pirate captain in his 40s.
 * Navy tricorn with cyan trim and a feather, eyepatch, gold hoop, braided black beard,
 * a crooked grin with one gold tooth, cutlass hilt over his shoulder, storm and sail behind.
 * Key light upper left, cyan rim light on the right.
 */
export function CorsairPortrait() {
  const id = useId();
  const u = (k: string) => `${id}-${k}`;
  const url = (k: string) => `url(#${u(k)})`;

  // palette
  const navy = "#173f6b";
  const navyD = "#0c2440";
  const navyL = "#2a5f93";
  const cyan = "#5fd0e6";
  const skin = "#c08a5e";
  const skinD = "#8a5a3a";
  const skinL = "#ddae80";
  const hair = "#17171c";
  const hairL = "#3a3a46";
  const gold = "#e2b44c";
  const goldD = "#9a6e22";
  const goldL = "#fff0b0";

  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1828" />
          <stop offset="0.55" stopColor="#17384c" />
          <stop offset="0.62" stopColor="#24556a" />
          <stop offset="1" stopColor="#081521" />
        </linearGradient>
        <radialGradient id={u("glow")} cx="100" cy="82" r="86" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={cyan} stopOpacity="0.5" />
          <stop offset="0.5" stopColor={cyan} stopOpacity="0.16" />
          <stop offset="1" stopColor={cyan} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("vig")} cx="100" cy="110" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </radialGradient>
        <linearGradient id={u("sail")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7d98a6" />
          <stop offset="1" stopColor="#2c4a5c" />
        </linearGradient>
        <linearGradient id={u("skin")} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor={skinL} />
          <stop offset="0.55" stopColor={skin} />
          <stop offset="1" stopColor={skinD} />
        </linearGradient>
        <radialGradient id={u("cheek")} cx="82" cy="88" r="16" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c56a48" stopOpacity="0.45" />
          <stop offset="1" stopColor="#c56a48" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={u("hat")} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={navyL} />
          <stop offset="0.6" stopColor={navy} />
          <stop offset="1" stopColor={navyD} />
        </linearGradient>
        <linearGradient id={u("coat")} x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0" stopColor={navyL} />
          <stop offset="0.5" stopColor={navy} />
          <stop offset="1" stopColor={navyD} />
        </linearGradient>
        <linearGradient id={u("shirt")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f1eadb" />
          <stop offset="1" stopColor="#a9a596" />
        </linearGradient>
        <linearGradient id={u("gold")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={goldL} />
          <stop offset="0.45" stopColor={gold} />
          <stop offset="1" stopColor={goldD} />
        </linearGradient>
        <linearGradient id={u("hair")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2c2a33" />
          <stop offset="0.45" stopColor={hair} />
          <stop offset="1" stopColor="#0b0b0f" />
        </linearGradient>
        <linearGradient id={u("patch")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a3530" />
          <stop offset="1" stopColor="#0e0d0d" />
        </linearGradient>
      </defs>

      {/* ---------- background: storm sky, sea, sail, rigging ---------- */}
      <g>
        <rect width="200" height="250" fill={url("sky")} />
        {/* storm clouds */}
        <path d="M0 20 C30 8 60 26 90 14 C120 2 160 22 200 10 L200 0 L0 0Z" fill="#06101b" opacity="0.8" />
        <path d="M110 60 C130 44 160 56 175 46 C190 38 200 46 200 46 L200 90 C180 84 160 92 140 84 C125 80 112 74 110 60Z" fill="#0d2233" opacity="0.7" />
        <path d="M0 40 C20 30 40 44 70 34 C50 46 24 44 0 52Z" fill="#2c5b70" opacity="0.35" />
        <path d="M120 66 C140 56 160 64 180 56 C164 66 140 70 120 66Z" fill="#3f7f92" opacity="0.3" />
        {/* far sea */}
        <path d="M0 146 L200 140 L200 250 L0 250Z" fill="#0b2332" />
        <path d="M0 146 L200 140 L200 146 C160 150 120 146 80 150 C50 152 20 150 0 152Z" fill="#3d7f8c" opacity="0.55" />
        <path d="M150 156 C160 152 172 152 182 156 C172 155 162 156 150 156Z M14 162 C24 158 36 158 46 162 C36 161 26 162 14 162Z" fill="#7fc5cf" opacity="0.4" />
        {/* mast and sail, left */}
        <rect x="18" y="0" width="5" height="170" fill="#140f0c" opacity="0.85" />
        <path d="M23 18 C52 30 62 70 54 112 L23 120Z" fill={url("sail")} opacity="0.75" />
        <path d="M23 18 C40 34 44 70 38 116 L23 120Z" fill="#a9bec6" opacity="0.25" />
        <path d="M14 18 L58 16" stroke="#140f0c" strokeWidth="2.5" opacity="0.8" />
        {/* rigging, right */}
        <g stroke="#08131e" strokeWidth="1.1" opacity="0.75" fill="none">
          <path d="M200 30 L150 170" />
          <path d="M200 58 L162 170" />
          <path d="M176 96 L196 100 M170 114 L194 118 M164 132 L190 138" />
        </g>
        <rect width="200" height="250" fill={url("glow")} />
      </g>

      {/* ---------- cutlass hilt over his left shoulder (viewer right) ---------- */}
      <g>
        {/* grip, leather wrapped */}
        <path d="M152 98 L160 96 L168 134 L160 136Z" fill="#3b2418" />
        <path d="M152 98 L156 97 L163 135 L160 136Z" fill="#6a4630" />
        {[102, 108, 114, 120, 126].map((y) => (
          <path key={y} d={`M${153 + (y - 98) * 0.2} ${y} l8.4 -2.4`} stroke="#22140c" strokeWidth="1" />
        ))}
        {/* knuckle bow */}
        <path d="M159 92 C176 96 184 116 178 138" stroke={goldD} strokeWidth="3.4" fill="none" />
        <path d="M159 92 C175 96 182 116 177 137" stroke={gold} strokeWidth="1.8" fill="none" />
        {/* pommel */}
        <ellipse cx="156" cy="93" rx="5" ry="4.4" fill={url("gold")} />
        <circle cx="154.4" cy="91.6" r="1.2" fill={goldL} />
        {/* shell guard */}
        <ellipse cx="166" cy="139" rx="17" ry="6.5" transform="rotate(-10 166 139)" fill={goldD} />
        <ellipse cx="165" cy="137.6" rx="15" ry="4.8" transform="rotate(-10 165 137.6)" fill={url("gold")} />
        <path d="M152 138 C160 134 172 132 180 134" stroke={goldL} strokeWidth="0.9" fill="none" opacity="0.8" />
        <path d="M180 118 C182 126 181 132 179 137" stroke={cyan} strokeWidth="1.2" fill="none" />
      </g>

      {/* ---------- hair behind head ---------- */}
      <path d="M64 56 C58 74 60 92 56 108 C54 120 58 132 54 144 C60 140 64 146 70 142 C72 146 78 146 80 140 L120 140 C122 146 128 146 130 142 C136 146 140 140 146 144 C142 132 146 120 144 108 C140 92 142 74 136 56Z" fill={url("hair")} />
      <path d="M63 92 C60 106 62 122 58 138 M60 112 C58 122 59 130 56 140 M66 104 C66 116 68 128 66 142" stroke="#4a4856" strokeWidth="1.1" fill="none" opacity="0.9" />
      <path d="M62 60 C58 76 60 92 57 108 C55 120 59 130 55 142 C58 136 61 128 60 118 C62 104 62 90 66 72Z" fill="#4a4858" opacity="0.55" />
      <path d="M140 96 C142 110 138 124 142 138" stroke={hairL} strokeWidth="1" fill="none" opacity="0.6" />
      <path d="M140 70 C144 90 141 110 145 132" stroke={cyan} strokeWidth="1" fill="none" opacity="0.7" />

      {/* ---------- body: shirt, coat, baldric ---------- */}
      <g>
        {/* shirt */}
        <path d="M62 140 C80 132 120 132 138 140 L132 250 L68 250Z" fill={url("shirt")} />
        {/* open neck: chest skin */}
        <path d="M86 132 L114 132 L106 176 L100 186 L94 176Z" fill={skin} />
        <path d="M104 134 L114 132 L106 176 L100 186Z" fill={skinD} opacity="0.7" />
        <path d="M92 150 C96 156 104 156 108 150" stroke={skinD} strokeWidth="1" fill="none" opacity="0.6" />
        {/* shirt collar wings */}
        <path d="M86 132 L94 176 L78 160 L74 138Z" fill="#efe7d6" />
        <path d="M114 132 L106 176 L122 160 L126 138Z" fill="#b8b2a2" />
        {/* coat */}
        <path d="M0 176 C6 156 36 144 66 138 L82 190 L90 250 L0 250Z" fill={url("coat")} />
        <path d="M200 176 C194 156 164 144 134 138 L118 190 L110 250 L200 250Z" fill={url("coat")} />
        <path d="M200 176 C194 156 164 144 134 138 L130 150 C160 154 186 166 200 188Z" fill={navyD} opacity="0.55" />
        {/* lapels with cyan trim */}
        <path d="M66 138 L76 136 L90 196 L80 210 L70 168Z" fill={navyL} />
        <path d="M134 138 L124 136 L110 196 L120 210 L130 168Z" fill={navyD} />
        <path d="M76 136 L90 196 L88 199 L73 137Z" fill={cyan} />
        <path d="M124 136 L110 196 L112 199 L127 137Z" fill={cyan} opacity="0.85" />
        {/* brass buttons */}
        {[178, 198, 218, 238].map((y) => (
          <g key={y}>
            <circle cx="76" cy={y} r="3.4" fill={url("gold")} />
            <circle cx="124" cy={y} r="3.4" fill={url("gold")} />
            <circle cx="75" cy={y - 1.2} r="1" fill={goldL} />
          </g>
        ))}
        {/* sash at waist */}
        <path d="M66 226 C90 232 110 232 134 226 L136 250 L64 250Z" fill="#8c2b2b" />
        <path d="M66 226 C90 232 110 232 134 226 L134 232 C110 238 90 238 66 232Z" fill="#b8463c" />
        {/* baldric */}
        <path d="M146 144 L156 148 L80 250 L64 250Z" fill="#4a2c1c" />
        <path d="M146 144 L150 146 L72 250 L64 250Z" fill="#6e4630" />
        <path d="M149 147.6 L70 250 M154 149 L77.6 250" stroke="#2a180e" strokeWidth="0.5" strokeDasharray="1.6 1.4" opacity="0.8" />
        <rect x="106" y="190" width="14" height="11" rx="2" transform="rotate(-52 113 195)" fill={url("gold")} />
        {/* coat folds */}
        <path d="M6 250 C14 214 28 186 50 168 C34 190 24 218 22 250Z" fill={navyD} opacity="0.45" />
        <path d="M4 172 C20 156 42 147 64 141 C44 152 26 162 10 180Z" fill="#4a82b8" opacity="0.3" />
        <path d="M150 250 C156 220 168 196 186 182 C176 200 170 224 168 250Z" fill={navyD} opacity="0.5" />
        {/* shoulder rim light */}
        <path d="M200 176 C194 160 172 148 150 142 C172 146 192 158 200 170Z" fill={cyan} opacity="0.85" />
      </g>

      {/* ---------- neck ---------- */}
      <path d="M86 108 L84 138 Q100 144 116 138 L114 108Z" fill={skin} />
      <path d="M104 108 L114 108 L116 138 Q110 141 104 141Z" fill={skinD} opacity="0.8" />

      {/* ---------- head ---------- */}
      <g>
        {/* ears */}
        <ellipse cx="67" cy="82" rx="5.5" ry="9.5" fill={skin} />
        <path d="M66 76 C69 78 69 86 67 90" stroke={skinD} strokeWidth="1.4" fill="none" />
        <ellipse cx="133.5" cy="82" rx="5" ry="9.5" fill={skinD} />
        {/* face */}
        <path d="M68 62 C66 80 70 100 82 112 C90 119 110 119 118 112 C130 100 134 80 132 62 C130 44 116 36 100 36 C84 36 70 44 68 62Z" fill={url("skin")} />
        {/* shadow plane, far side */}
        <path d="M116 40 C128 44 133 56 132 66 C133 84 130 100 118 112 C112 117 108 118 106 118 C114 104 120 88 118 70 C117 56 116 48 116 40Z" fill={skinD} opacity="0.75" />
        {/* forehead + cheekbone highlights */}
        <ellipse cx="88" cy="56" rx="14" ry="6" fill={skinL} opacity="0.55" />
        <path d="M73 85 C78 81 87 81 93 85 C86 86.5 80 87.5 73 85Z" fill={skinL} opacity="0.5" />
        <path d="M72 90 C76 96 82 99 88 99 C82 96 77 93 72 90Z" fill={skinD} opacity="0.35" />
        <path d="M92 92 C88 96 86 99 84.6 102" stroke={skinD} strokeWidth="0.9" fill="none" opacity="0.4" />
        <path d="M110 92 C113 96 115 100 116 103" stroke="#5c3a24" strokeWidth="0.9" fill="none" opacity="0.35" />
        <rect x="64" y="70" width="40" height="40" fill={url("cheek")} opacity="0.7" />
        {/* eye socket shadows */}
        <path d="M74 72 C80 68 90 68 96 73 C90 71 80 71 74 72Z" fill={skinD} opacity="0.25" />
        {/* weathering: crow's feet */}
        <path d="M71 78 l-4 -2 M71 80 l-4 1" stroke={skinD} strokeWidth="0.7" opacity="0.6" />
        {/* rim light right edge of face */}
        <path d="M130 56 C134 70 133 92 122 108 C129 92 131 74 128 58Z" fill={cyan} opacity="0.9" />
      </g>

      {/* ---------- face ---------- */}
      <g>
        {/* lit eye (his right) */}
        <path d="M74 77 Q84 70 94 77 Q84 82 74 77Z" fill="#e6dccb" />
        <circle cx="85" cy="76.8" r="3.8" fill="#2a1a0c" />
        <circle cx="85" cy="76.8" r="3" fill="#6a4524" />
        <circle cx="85" cy="76.8" r="1.5" fill="#0c0806" />
        <circle cx="83.7" cy="75.6" r="0.9" fill="#fff" />
        <path d="M73 77.2 Q84 68.6 95 76.6 Q84 72.4 73 77.2Z" fill="#241510" />
        <path d="M76 79.6 Q84 82.4 92 79.4" stroke={skinD} strokeWidth="0.8" fill="none" opacity="0.7" />
        {/* brow, cocked */}
        <path d="M71 69 Q80 61 96 65 Q84 64.6 72 71Z" fill={hair} />
        {/* far brow, furrowed over the patch */}
        <path d="M106 66 Q118 63 128 67 Q118 65.6 107 68.5Z" fill={hair} />
        {/* eyepatch strap */}
        <path d="M108 72 L72 52 L72 49 L110 70Z" fill="#1a1512" />
        <path d="M125 71 L134 66 L135 69 L126 74Z" fill="#1a1512" />
        {/* eyepatch */}
        <path d="M106 71 Q116 66.5 127 70.5 Q128.5 80 119 84.5 Q109 83 106 71Z" fill={url("patch")} />
        <path d="M108 71.6 Q115 69 121 70" stroke="#6a625a" strokeWidth="0.9" fill="none" />
        <path d="M107.5 72.5 Q116 68.5 126 71.5 Q127 79 119 83.5 Q110 82 107.5 72.5Z" stroke="#4a4540" strokeWidth="0.5" strokeDasharray="1 1" fill="none" />
        {/* nose */}
        <path d="M102 74 C104 82 106 88 108 94 Q104 97 100 97 Q104 90 102 74Z" fill={skinD} opacity="0.8" />
        <path d="M93 96 C96 99 104 99 107.5 95.5 C105 98.6 96 99.6 93 96Z" fill="#6e4228" opacity="0.8" />
        <path d="M93.4 95.6 C93.4 93.4 95 92.4 96.6 93.2 C95 93.8 94 94.6 93.4 95.6Z" fill={skinD} opacity="0.45" />
        <path d="M98.4 74 C97.4 80 97 86 97.4 90.4 C98.4 86 98.8 80 98.4 74Z" fill={skinL} opacity="0.75" />
        <ellipse cx="98.2" cy="93" rx="2.4" ry="1.6" fill={skinL} opacity="0.6" />
        <path d="M104 92.4 C107 91.8 108.8 94 107.6 96.2 C106.4 94.8 105.4 93.6 104 92.4Z" fill="#6e4228" opacity="0.7" />
      </g>

      {/* ---------- beard, braids, mouth ---------- */}
      <g>
        <path d="M65 60 C67.5 60 69.5 63 70 68 C71.5 86 76 98 84 104 C90 100 110 100 116 104 C124 98 128.5 86 130 68 C130.5 63 132.5 60 135 60 C136 96 130 114 118 126 C112 134 106 138 100 138 C94 138 88 134 82 126 C70 114 64 96 65 60Z" fill={hair} />
        <path d="M70 70 C71.5 86 76 98 84 104 L86 102.6 C79 97 74 86 72.6 72Z M130 70 C128.5 86 124 98 116 104 L114 102.6 C121 97 126 86 127.4 72Z" fill="#3a2a22" opacity="0.35" />
        <path d="M76 104 C80 116 88 126 96 132 C88 130 80 120 76 104Z" fill={hairL} opacity="0.7" />
        {/* braids */}
        {[94, 106].map((x, i) => (
          <g key={x}>
            {[0, 1, 2, 3].map((k) => (
              <path
                key={k}
                d={`M${x - 3.4 + k * 0.4} ${134 + k * 6} Q${x} ${131 + k * 6} ${x + 3.4 - k * 0.4} ${134 + k * 6} Q${x + 2.6 - k * 0.4} ${139.5 + k * 6} ${x} ${140.5 + k * 6} Q${x - 2.6 + k * 0.4} ${139.5 + k * 6} ${x - 3.4 + k * 0.4} ${134 + k * 6}Z`}
                fill={i ? "#101014" : hair}
              />
            ))}
            {[0, 1, 2, 3].map((k) => (
              <path key={k} d={`M${x - 2} ${134.5 + k * 6} q2 -1.6 3.4 0`} stroke={hairL} strokeWidth="0.8" fill="none" />
            ))}
            <rect x={x - 2.8} y="157" width="5.6" height="3.6" rx="1.2" fill={url("gold")} />
            <path d={`M${x - 1.6} 160.6 L${x} 166 L${x + 1.6} 160.6Z`} fill={hair} />
          </g>
        ))}
        {/* mouth: crooked grin, his right corner hitched up */}
        <path d="M85.6 103.2 C93 107.4 105 109.6 115 108.6 C107 112.4 93 111.6 85.6 103.2Z" fill="#3a1612" />
        <path d="M88 104.8 C95 107.8 103 109 110 108.8 C103 110.4 95 109.6 88 104.8Z" fill="#e3d6be" />
        <path d="M100.6 107.8 L104.4 108.2 L104.1 110.9 L100.9 110.6Z" fill={gold} />
        <path d="M101.1 108.1 L102.4 108.2 L102.3 109.6 L101.1 109.5Z" fill={goldL} />
        <path d="M89 109 C96 114.6 108 114.6 114 109.8 C107 111.6 97 111.2 89 109Z" fill="#a8604a" />
        <ellipse cx="99" cy="112.6" rx="3.5" ry="0.8" fill="#d8977c" opacity="0.8" />
        {/* mustache */}
        <path d="M100 98.6 C92 97.6 84 100.6 80 108.4 C78.6 110.4 78 112 78.4 113 C80.6 108.4 86 104.6 92 104 C96 103.6 98.6 104 100 104.6 C102 104 105 103.8 109 104.4 C115 105.4 119 108.4 121 112 C121.6 109 120.4 105 117 102 C112 98.6 106 98 100 98.6Z" fill="#2e2d36" />
        <path d="M78.4 113 C80.6 108.4 86 104.6 92 104 C96 103.6 98.6 104 100 104.6 C102 104 105 103.8 109 104.4 C115 105.4 119 108.4 121 112 C118 109.6 114 107.4 109 106.6 C105 106 102 106.2 100 106.8 C98 106.2 95 105.8 92 106.2 C86 107 81 110 78.4 113Z" fill="#000" opacity="0.35" />
        <path d="M83 105 C87 101.4 93 100 98.6 100.4 M80.6 109.6 C83 105.6 87 103 91 102.4" stroke="#4c4b58" strokeWidth="0.5" fill="none" />
        <path d="M118 104.6 C120 106.6 121 109 121 111" stroke={cyan} strokeWidth="0.6" fill="none" opacity="0.6" />
      </g>

      {/* ---------- gold hoop earring ---------- */}
      <ellipse cx="66" cy="96" rx="4.4" ry="5.4" stroke={url("gold")} strokeWidth="1.8" fill="none" />

      {/* ---------- tricorn hat ---------- */}
      <g>
        {/* hair at temples under the brim */}
        <path d="M63 52 L73 52 C70.4 56 69.6 60 70 64 L65 62Z M137 52 L127 52 C129.6 56 130.4 60 130 64 L135 62Z" fill={hair} />
        {/* crown */}
        <path d="M68 50 C66 28 82 12 100 12 C118 12 134 28 132 50Z" fill={url("hat")} />
        <path d="M74 40 C74 28 84 18 96 15 C86 22 80 32 80 44Z" fill="#3d76ad" opacity="0.7" />
        <path d="M100 13 C97 20 97 28 100 34" stroke="#0c2440" strokeWidth="1.2" fill="none" opacity="0.6" />
        <path d="M118 15 C128 22 134 34 132 50 L124 50 C126 36 124 24 118 15Z" fill={navyD} />
        <path d="M122 17 C130 24 134 34 133.6 44" stroke={cyan} strokeWidth="1.6" fill="none" />
        {/* feather, from behind the right horn sweeping up and back */}
        <path d="M126 40 C130 30 138 22 146 18 L144 22 C150 16 156 13 162 11 L159 15 C166 11 174 8 184 6 C178 12 172 16 164 19 L168 19 C160 24 152 28 146 30 L149 31 C142 35 136 39 132 44Z" fill="#dff3f6" />
        <path d="M131 42 C140 32 152 24 164 18 L168 19 C160 24 152 28 146 30 L149 31 C142 35 136 39 132 44Z M164 18 C172 14 178 10 184 6 C178 12 172 16 164 19Z" fill={cyan} opacity="0.75" />
        <path d="M128 42 C142 26 160 14 182 7" stroke="#7f9aa8" strokeWidth="0.8" fill="none" />
        {/* brim: three-cornered, front corner over the brow, side wings turned up */}
        <path d="M18 26 C34 36 50 40 64 36 C78 32 90 26 100 24 C110 26 122 32 136 36 C150 40 166 36 182 26 C176 42 156 52 136 54 C122 56 108 58 100 62 C92 58 78 56 64 54 C44 52 24 42 18 26Z" fill={url("hat")} />
        {/* shadow half of the front corner and the far wing */}
        <path d="M100 24 C110 26 122 32 136 36 C150 40 166 36 182 26 C176 42 156 52 136 54 C122 56 108 58 100 62Z" fill={navyD} opacity="0.5" />
        <path d="M100 26 L100 62 C99 50 98.6 38 100 26Z" fill="#081a30" opacity="0.7" />
        {/* lit plane on near wing */}
        <path d="M24 32 C38 40 52 44 66 40 C80 36 90 30 98 28 C92 36 80 44 64 46 C46 48 32 42 24 32Z" fill="#3d76ad" opacity="0.8" />
        {/* cyan trim along the upturned edge */}
        <path d="M18 26 C34 36 50 40 64 36 C78 32 90 26 100 24 C110 26 122 32 136 36 C150 40 166 36 182 26 C166 40 150 44 136 40 C122 36 110 30 100 28 C90 30 78 36 64 40 C50 44 34 40 18 26Z" fill={cyan} />
        <path d="M18 26 C34 36 50 40 64 36 C78 32 90 26 100 24 C90 27 78 33 64 37.6 C50 41 34 38 18 26Z" fill="#c8f2fa" opacity="0.8" />
        {/* lower edge shadow where the brim meets the brow */}
        <path d="M62 54 C78 56 92 58 100 62 C108 58 122 56 138 54 C122 60 108 63 100 67 C92 63 78 60 62 54Z" fill="#3a1e10" opacity="0.4" />
        {/* cockade */}
        <circle cx="100" cy="30" r="3" fill={url("gold")} />
      </g>

      {/* vignette */}
      <rect width="200" height="250" fill={url("vig")} />
    </svg>
  );
}

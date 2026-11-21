import { useId } from "react";

// Warden, Shield of the Court. Woman in her 40s, steel circlet, gorget and pauldrons over a
// crimson surcoat, the rim of her shield in the lower right foreground, fortress walls behind.
// Drawn to the contract in ./README.md (200x250 canvas, key light upper left, ivory rim right).

const C = {
  // character colours (lib/roles.ts)
  crimson: "#7a1730",
  crimsonDk: "#4a0c1c",
  crimsonHi: "#a8304a",
  ivory: "#e9e3d6",
  // steel
  steel: "#8b8d96",
  steelDk: "#3b3c46",
  steelMid: "#62646f",
  steelHi: "#c9c8c8",
  steelReflect: "#93404f",
  // skin (dark brown)
  skin: "#6e4330",
  skinDk: "#46281c",
  skinDeep: "#331b13",
  skinHi: "#93603f",
  skinWarm: "#b07a52",
  lip: "#4e2620",
  lipLo: "#6c3a31",
  // hair
  hair: "#1d1a22",
  hairHi: "#4a4652",
  silver: "#b9b7bf",
  // background
  stone: "#2b272c",
  stoneHi: "#4a4448",
  banner: "#4d1622",
  bannerDk: "#2e0c15",
};

export function WardenPortrait() {
  const id = useId();
  const u = (n: string) => `${id}-${n}`;
  const url = (n: string) => `url(#${u(n)})`;

  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2629" />
          <stop offset="0.45" stopColor="#6d6763" />
          <stop offset="0.62" stopColor="#7d776f" />
          <stop offset="1" stopColor="#3a3436" />
        </linearGradient>
        <radialGradient id={u("glow")} cx="100" cy="74" r="78" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.ivory} stopOpacity="0.55" />
          <stop offset="0.55" stopColor={C.ivory} stopOpacity="0.16" />
          <stop offset="1" stopColor={C.ivory} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("vig")} cx="100" cy="95" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.5" stopColor="#0d0a0c" stopOpacity="0" />
          <stop offset="1" stopColor="#0d0a0c" stopOpacity="0.8" />
        </radialGradient>
        <linearGradient id={u("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3539" />
          <stop offset="1" stopColor="#1c191c" />
        </linearGradient>
        <linearGradient id={u("banner")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={C.bannerDk} />
          <stop offset="0.4" stopColor={C.banner} />
          <stop offset="1" stopColor={C.bannerDk} />
        </linearGradient>
        <radialGradient id={u("skin")} cx="88" cy="62" r="62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.skinHi} />
          <stop offset="0.5" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinDk} />
        </radialGradient>
        <linearGradient id={u("steel")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.steelHi} />
          <stop offset="0.45" stopColor={C.steel} />
          <stop offset="1" stopColor={C.steelDk} />
        </linearGradient>
        <linearGradient id={u("steelV")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.steel} />
          <stop offset="0.55" stopColor={C.steelMid} />
          <stop offset="1" stopColor={C.steelDk} />
        </linearGradient>
        <linearGradient id={u("coat")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.crimsonHi} />
          <stop offset="0.5" stopColor={C.crimson} />
          <stop offset="1" stopColor={C.crimsonDk} />
        </linearGradient>
        <radialGradient id={u("shield")} cx="140" cy="170" r="90" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.crimsonHi} />
          <stop offset="0.5" stopColor={C.crimson} />
          <stop offset="1" stopColor={C.crimsonDk} />
        </radialGradient>
        <radialGradient id={u("sock")}>
          <stop offset="0" stopColor={C.skinDeep} stopOpacity="0.75" />
          <stop offset="0.6" stopColor={C.skinDeep} stopOpacity="0.4" />
          <stop offset="1" stopColor={C.skinDeep} stopOpacity="0" />
        </radialGradient>
        <clipPath id={u("hairTop")}>
          <path d="M100 40 C82 40 70 52 69 64 L65 64 C61 44 78 26 100 26 C122 26 139 44 135 64 L131 64 C130 52 118 40 100 40 Z" />
        </clipPath>
        <clipPath id={u("eyeL")}>
          <path d="M79.5 77 C83 73.2 90 72.8 94.5 76.6 C91 79.8 84 80.2 79.5 77 Z" />
        </clipPath>
        <clipPath id={u("eyeR")}>
          <path d="M120.5 77 C117 73.2 110 72.8 105.5 76.6 C109 79.8 116 80.2 120.5 77 Z" />
        </clipPath>
        <clipPath id={u("face")}>
          <path d="M100 38 C82 38 70 50 69 66 C68 80 69 91 71.5 99 C74 107 83 114 91.5 116.6 C95 117.6 105 117.6 108.5 116.6 C117 114 126 107 128.5 99 C131 91 132 80 131 66 C130 50 118 38 100 38 Z" />
        </clipPath>
      </defs>

      {/* ---------- background: sky, towers, banners, battlements ---------- */}
      <g>
        <rect width="200" height="250" fill={url("sky")} />
        <rect width="200" height="250" fill={url("glow")} />
        {/* distant towers */}
        <path d="M24 120 V58 h5 v-6 h5 v6 h5 v-6 h5 v6 h5 v-6 h5 v6 V120 Z" fill="#4a4448" opacity="0.8" />
        <path d="M148 120 V64 h5 v-6 h5 v6 h5 v-6 h5 v6 h5 v-6 h5 v6 V120 Z" fill="#4a4448" opacity="0.8" />
        {/* banners */}
        <path d="M4 0 H38 V100 L21 88 L4 100 Z" fill={url("banner")} />
        <path d="M4 0 H38 V4 H4 Z" fill="#1a1416" />
        <path d="M19 0 V92" stroke={C.ivory} strokeOpacity="0.28" strokeWidth="2" />
        <path d="M162 0 H196 V100 L179 88 L162 100 Z" fill={url("banner")} />
        <path d="M162 0 H196 V4 H162 Z" fill="#1a1416" />
        <path d="M181 0 V92" stroke={C.ivory} strokeOpacity="0.28" strokeWidth="2" />
        {/* battlement wall */}
        <path
          d="M0 250 V108 H14 V96 H34 V108 H48 V96 H68 V108 H132 V96 H152 V108 H166 V96 H186 V108 H200 V250 Z"
          fill={url("wall")}
        />
        <path d="M14 96 H34 V98 H14 Z M48 96 H68 V98 H48 Z M132 96 H152 V98 H132 Z M166 96 H186 V98 H166 Z" fill={C.stoneHi} />
        <path d="M0 108 H200 V110 H0 Z" fill={C.stoneHi} opacity="0.6" />
        <rect width="200" height="250" fill={url("vig")} />
      </g>

      {/* ---------- body: surcoat with folds, trim, device, cloak clasp ---------- */}
      <g>
        <path d="M-5 250 V172 C20 160 60 150 100 150 C140 150 180 160 205 172 V250 Z" fill={url("coat")} />
        {/* fold planes: lit faces and shadowed troughs */}
        <path d="M30 186 C40 200 44 224 40 250 H20 C26 228 26 204 30 186 Z" fill={C.crimsonHi} opacity="0.55" />
        <path d="M40 184 C50 200 54 226 52 250 H44 C46 226 44 204 40 184 Z" fill={C.crimsonDk} opacity="0.75" />
        <path d="M62 170 C68 190 72 220 70 250 H60 C62 222 62 194 62 170 Z" fill={C.crimsonHi} opacity="0.45" />
        <path d="M70 168 C76 190 80 222 80 250 H72 C73 222 72 194 70 168 Z" fill={C.crimsonDk} opacity="0.7" />
        <path d="M0 200 C8 214 10 234 8 250 H-5 V200 Z" fill={C.crimsonDk} opacity="0.6" />
        {/* ivory-trimmed front edge */}
        <path d="M84 164 C86 190 87 220 86 250 H92 C93 220 92 190 90 164 Z" fill={C.ivory} />
        <path d="M89 164 C91 190 92 220 91 250 H92.5 C93.5 220 92.5 190 90.4 164 Z" fill="#b9b1a1" />
        <path d="M86.8 172 V245" stroke={C.crimson} strokeWidth="0.6" strokeDasharray="1.6 2.6" opacity="0.5" />
        <path d="M92 164 C94 190 95 220 94 250 H100 V164 Z" fill={C.crimsonDk} opacity="0.8" />
        {/* embroidered device: an ivory shield with a crimson pale */}
        <path d="M38 196 H58 V208 C58 216 52 221 48 223 C44 221 38 216 38 208 Z" fill={C.ivory} opacity="0.92" />
        <path d="M45.5 197.5 H50.5 V221 C49.6 221.7 48.8 222.2 48 222.6 C47.2 222.2 46.4 221.7 45.5 221 Z" fill={C.crimson} />
        <path d="M38 196 H58 V198 H38 Z" fill="#b9b1a1" />
        {/* cloak clasp at the collarbone */}
        <circle cx="73" cy="168" r="5.4" fill={C.steelDk} />
        <circle cx="73" cy="168" r="4.4" fill={url("steel")} />
        <circle cx="73" cy="168" r="2" fill={C.crimson} />
        <circle cx="72.3" cy="167.3" r="0.7" fill={C.ivory} />
        <path d="M69.4 165 A4.4 4.4 0 0 1 74 163.7" stroke={C.ivory} strokeWidth="0.9" fill="none" />
      </g>

      {/* ---------- hair (behind head): pulled tight to the skull ---------- */}
      <g>
        <path d="M65.5 76 C61 46 78 26 100 26 C122 26 139 46 134.5 76 C133 82 130 84 128 84 L72 84 C70 84 67 82 65.5 76 Z" fill={C.hair} />
        <path d="M70 82 C68.5 96 70.5 108 77 124" stroke={C.hair} strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M130 82 C131.5 96 129.5 108 123 124" stroke={C.hair} strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M67.2 87.8 Q70.2 86.0 73.2 90.2" stroke={C.hairHi} strokeWidth="1" fill="none" />
        <path d="M67.4 94.8 Q70.4 93.0 73.4 97.2" stroke={C.hairHi} strokeWidth="1" fill="none" />
        <path d="M68.4 101.8 Q71.4 100.0 74.4 104.2" stroke={C.hairHi} strokeWidth="1" fill="none" />
        <path d="M70.2 108.8 Q73.2 107.0 76.2 111.2" stroke={C.hairHi} strokeWidth="1" fill="none" />
        <path d="M72.6 115.8 Q75.6 114.0 78.6 118.2" stroke={C.hairHi} strokeWidth="1" fill="none" />
        <path d="M126.8 90.2 Q129.8 86.0 132.8 87.8" stroke="#33303a" strokeWidth="1" fill="none" />
        <path d="M126.6 97.2 Q129.6 93.0 132.6 94.8" stroke="#33303a" strokeWidth="1" fill="none" />
        <path d="M125.6 104.2 Q128.6 100.0 131.6 101.8" stroke="#33303a" strokeWidth="1" fill="none" />
        <path d="M123.8 111.2 Q126.8 107.0 129.8 108.8" stroke="#33303a" strokeWidth="1" fill="none" />
        <path d="M121.4 118.2 Q124.4 114.0 127.4 115.8" stroke="#33303a" strokeWidth="1" fill="none" />
        <path d="M67.5 92 C67 100 68 108 71.5 116" stroke={C.silver} strokeWidth="0.9" fill="none" opacity="0.8" />
        <path d="M134 90 C134.5 100 132.5 110 128 120" stroke={C.ivory} strokeWidth="1" fill="none" opacity="0.7" />
        <path d="M70 52 C74 38 86 30 98 29" stroke={C.hairHi} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
        <path d="M134 50 C137 60 137 70 134.5 78" stroke={C.ivory} strokeWidth="1.2" fill="none" opacity="0.85" />
      </g>

      {/* ---------- neck and back of the gorget ---------- */}
      <g>
        <path d="M78 116 H122 L124 124 C114 132 86 132 76 124 Z" fill={C.steelDk} />
        <path d="M84 98 L81 130 H119 L116 98 Z" fill={C.skin} />
        <path d="M106 100 L116 98 L119 130 H104 C108 120 108 110 106 100 Z" fill={C.skinDk} />
        <path d="M82 104 C90 116 110 119 118 104 V122 C108 126 92 126 82 122 Z" fill={C.skinDeep} opacity="0.75" />
      </g>

      {/* ---------- pauldrons ---------- */}
      <g>
        {/* left (lit) */}
        <path d="M-6 184 C30 164 54 160 66 162 C66 166 64 169 60 171 C50 170 30 176 -6 196 Z" fill={url("steelV")} />
        <path d="M-6 172 C30 152 56 150 70 152 C70 156 69 159 66 162 C54 160 30 164 -6 184 Z" fill={url("steelV")} />
        <path d="M-6 162 C0 144 22 132 46 132 C62 133 70 142 72 152 C60 150 30 152 -6 172 Z" fill={url("steel")} />
        <path d="M14 148 C28 138 46 136 60 140" stroke={C.ivory} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M-2 166 C26 152 52 148 70 150 C62 146 40 146 30 148 C16 152 4 158 -2 166 Z" fill={C.steelDk} opacity="0.5" />
        <path d="M-6 172 C30 152 56 150 70 152 L70 154 C56 152 30 155 -6 175 Z" fill={C.steelReflect} />
        <path d="M-6 184 C30 164 54 160 66 162 L65 164 C54 162 30 167 -6 187 Z" fill={C.steelReflect} />
        <path d="M4 168 C24 158 46 154 64 155" stroke={C.ivory} strokeWidth="1.2" fill="none" opacity="0.8" />
        <path d="M-6 196 C30 176 50 170 60 171 L61 167.6 C50 167 30 172 -6 192 Z" fill={C.steelDk} opacity="0.75" />
        <path d="M-6 184 C30 164 54 160 66 162 L66.4 159.6 C54 158 30 161 -6 180.5 Z" fill={C.steelDk} opacity="0.55" />
        {[[8, 160.5], [21, 154.6], [34, 150.8], [47, 148.7], [60, 148.4]].map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="1.5" fill={C.steelDk} />
            <circle cx={x - 0.4} cy={y - 0.4} r="0.7" fill={C.ivory} />
          </g>
        ))}
        {/* right (shadow side, ivory rim) */}
        <path d="M206 172 C170 152 144 150 130 152 C130 156 131 159 134 162 C146 160 170 164 206 184 Z" fill={url("steelV")} />
        <path d="M206 162 C200 144 178 132 154 132 C138 133 130 142 128 152 C140 150 170 152 206 172 Z" fill={C.steelMid} />
        <path d="M206 162 C200 144 178 132 154 132 C150 133 145 134 142 136 C164 134 186 142 196 156 Z" fill={C.steelDk} opacity="0.45" />
        <path d="M150 134 C170 132 190 140 200 154" stroke={C.ivory} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M206 172 C170 152 140 150 128 152 L128 154 C140 152 170 155 206 175 Z" fill={C.steelReflect} />
      </g>

      {/* ---------- gorget ---------- */}
      <g>
        <path d="M78 121 C86 130 114 130 122 121 L129 134 C116 142 84 142 71 134 Z" fill={url("steel")} />
        <path d="M71 134 C84 142 116 142 129 134 L136 146 C120 155 80 155 64 146 Z" fill={url("steel")} />
        <path d="M64 146 C80 155 120 155 136 146 L142 158 C122 168 78 168 58 158 Z" fill={url("steel")} />
        {/* core shadow on each lame */}
        <path d="M105 128 C114 128 119 125 122 121 L129 134 C122 138 114 140 106 141 Z" fill={C.steelDk} opacity="0.55" />
        <path d="M108 141 C118 140 124 138 129 134 L136 146 C128 150 118 153 109 154 Z" fill={C.steelDk} opacity="0.55" />
        <path d="M110 154 C122 153 130 150 136 146 L142 158 C132 163 122 166 112 167 Z" fill={C.steelDk} opacity="0.55" />
        {/* ivory highlight bands */}
        <path d="M76 130 C84 137 96 139 100 139" stroke={C.ivory} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M69 142 C80 150 92 152 100 152" stroke={C.ivory} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M62 155 C76 163 90 165 100 165" stroke={C.ivory} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        {/* reflected crimson on lower edges */}
        <path d="M58 158 C78 168 122 168 142 158 L141 160 C122 169 78 169 59 160 Z" fill={C.steelReflect} />
        {/* rivets */}
        <circle cx="76" cy="137" r="1.3" fill={C.ivory} />
        <circle cx="124" cy="137" r="1.3" fill={C.steelHi} />
        <circle cx="70" cy="150" r="1.3" fill={C.ivory} />
        <circle cx="130" cy="150" r="1.3" fill={C.steelHi} />
      </g>

      {/* ---------- head ---------- */}
      <g>
        {/* ears */}
        <ellipse cx="68.5" cy="83" rx="4.8" ry="9" fill={C.skin} />
        <path d="M67 77 C70 80 70 86 68 90" stroke={C.skinDeep} strokeWidth="1.4" fill="none" />
        <ellipse cx="131.5" cy="83" rx="4.8" ry="9" fill={C.skinDk} />
        <path d="M135.5 76 C137 82 136.5 88 133.5 92" stroke={C.ivory} strokeWidth="1" fill="none" opacity="0.8" />
        {/* face base */}
        <path
          d="M100 38 C82 38 70 50 69 66 C68 80 69 91 71.5 99 C74 107 83 114 91.5 116.6 C95 117.6 105 117.6 108.5 116.6 C117 114 126 107 128.5 99 C131 91 132 80 131 66 C130 50 118 38 100 38 Z"
          fill={url("skin")}
        />
        <g clipPath={url("face")}>
          {/* shadow side */}
          <path d="M114 40 C124 46 132 60 132 72 C132 86 130 98 125 106 C119 114 109 120 100 121 C107 116 112 110 115 102 C117 96 116 90 119 84 C121 78 120 72 117 66 C115 58 117 50 114 40 Z" fill={C.skinDk} />
          {/* under-jaw shadow */}
          <path d="M72 101 C80 111 91 115.2 100 115.2 C109 115.2 120 111 128 101 L128 124 H72 Z" fill={C.skinDeep} opacity="0.42" />
          {/* eye sockets */}
          <ellipse cx="87" cy="74" rx="11" ry="7" fill={url("sock")} />
          <ellipse cx="113" cy="74" rx="11" ry="7" fill={url("sock")} />
          {/* lit temple-to-jaw plane and the hollow under the near cheekbone */}
          <path d="M70 62 C74 66 76 74 76 82 C78 90 80 96 84 101 C79 99 74 94 72 88 C69 80 69 70 70 62 Z" fill={C.skinHi} opacity="0.45" />
          <path d="M77 91 C82 94 86 99 88 105 C85 104 81 100 78 95 Z" fill={C.skinDk} opacity="0.25" />
          {/* forehead + cheekbone highlights */}
          <path d="M80 61 C87 57.5 98 57 107 58.5 C100 61.5 89 62.5 80 63 Z" fill={C.skinWarm} opacity="0.5" />
          <path d="M76 85 C79 82.5 85 82.5 88.5 85.5 C84.5 87 80 87 76 86.5 Z" fill={C.skinWarm} opacity="0.6" />
          
        </g>
        {/* rim light on face */}
        <path d="M130 60 C132.5 76 131.5 92 127 103 C129 92 130 76 128.5 60 Z" fill={C.ivory} opacity="0.85" />
      </g>

      {/* ---------- face features ---------- */}
      <g>
        {/* brows: lowered at the inner ends, stern */}
        <path d="M76.5 68.2 C83 64.8 90.5 65.8 97 70.6 L96.2 73.6 C90 70.6 84 69.6 77.2 70.6 Z" fill={C.hair} />
        <path d="M123.5 68.2 C117 64.8 109.5 65.8 103 70.6 L103.8 73.6 C110 70.6 116 69.6 122.8 70.6 Z" fill={C.hair} />
        <path d="M98.6 70 L99 74.5 M101.4 70 L101 74.5" stroke={C.skinDeep} strokeWidth="0.7" opacity="0.6" />
        {/* left eye */}
        <path d="M79.5 77 C83 73.2 90 72.8 94.5 76.6 C91 79.8 84 80.2 79.5 77 Z" fill="#d6c9bb" />
        <g clipPath={url("eyeL")}>
          <circle cx="87.4" cy="76.6" r="3.3" fill="#2e1a12" />
          <circle cx="87.4" cy="76.6" r="2.5" fill="#4a2c1c" />
          <circle cx="87.4" cy="76.6" r="1.4" fill="#0e0806" />
          <path d="M79 72 H95 V76 C90 74.3 84 74.5 79 77 Z" fill={C.skinDeep} opacity="0.55" />
        </g>
        <circle cx="86.3" cy="75.6" r="0.75" fill="#fbf6ee" />
        <path d="M79 77.2 C83 72.4 90 72 95 76.4 C90 73.9 84 74.2 79 77.2 Z" fill="#170c08" />
        <path d="M81 78.6 C85 80.4 90 80.2 93.5 78" stroke={C.skinDeep} strokeWidth="0.6" fill="none" opacity="0.7" />
        {/* right eye */}
        <path d="M120.5 77 C117 73.2 110 72.8 105.5 76.6 C109 79.8 116 80.2 120.5 77 Z" fill="#b8aa9c" />
        <g clipPath={url("eyeR")}>
          <circle cx="112.6" cy="76.6" r="3.3" fill="#2e1a12" />
          <circle cx="112.6" cy="76.6" r="2.5" fill="#4a2c1c" />
          <circle cx="112.6" cy="76.6" r="1.4" fill="#0e0806" />
          <path d="M121 72 H105 V76 C110 74.3 116 74.5 121 77 Z" fill={C.skinDeep} opacity="0.55" />
        </g>
        <circle cx="111.5" cy="75.6" r="0.75" fill="#fbf6ee" />
        <path d="M121 77.2 C117 72.4 110 72 105 76.4 C110 73.9 116 74.2 121 77.2 Z" fill="#170c08" />
        <path d="M119 78.6 C115 80.4 110 80.2 106.5 78" stroke={C.skinDeep} strokeWidth="0.6" fill="none" opacity="0.7" />
        {/* nose */}
        <path d="M101.5 78 C102.5 85 104.5 89 107.4 93.2 C108.8 95.2 108 97.2 105.8 97.7 C104 98.1 102 97.9 100.4 97.6 C102.4 92 102.4 85 101.5 78 Z" fill={C.skinDk} />
        <path d="M92 95 C93 92.5 96 92 97.5 94 C96 96.5 94 97.5 92 95 Z" fill={C.skin} />
        <ellipse cx="100" cy="99" rx="5.5" ry="1.4" fill={C.skinDk} opacity="0.7" />
        <path d="M98.6 79 C98.2 84 98.2 88 98.4 91" stroke={C.skinWarm} strokeWidth="2" strokeLinecap="round" opacity="0.4" />
        <ellipse cx="98.4" cy="94" rx="1.8" ry="1.2" fill={C.skinWarm} opacity="0.75" />
        {/* cheek scar */}
        <path d="M81 89 L87.5 99" stroke="#a26c58" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M81.8 88.6 L88.2 98.6" stroke={C.skinDeep} strokeWidth="0.5" strokeLinecap="round" opacity="0.7" />
        {/* mouth: set and firm */}
        <path d="M88.5 106.4 C92 105 96 103.8 98.4 104.6 C99.2 104.9 100.8 104.9 101.6 104.6 C104 103.8 108 105 111.5 106.4 C106 107.2 94 107.2 88.5 106.4 Z" fill={C.lip} />
        <path d="M89.6 106.9 C95 107.7 105 107.7 110.4 106.9 C109 110.6 104.5 111.8 100 111.8 C95.5 111.8 91 110.6 89.6 106.9 Z" fill={C.lipLo} />
        <path d="M103 107.4 C106 107.3 108.5 107.1 110.4 106.9 C109 110.6 104.5 111.8 101 111.8 C104 110.6 104.5 109 103 107.4 Z" fill={C.lip} opacity="0.35" />
        <ellipse cx="97.6" cy="109.4" rx="3.2" ry="1" fill={C.skinWarm} opacity="0.55" />
        <path d="M88.3 106.9 C90 106.6 95 107.5 100 107.5 C105 107.5 110 106.6 111.7 106.9" stroke="#221009" strokeWidth="0.9" fill="none" strokeLinecap="round" />
      </g>

      {/* ---------- hair on top: cornrows with silver streaks ---------- */}
      <g fill="none" strokeLinecap="round">
        <path d="M100 40 C82 40 70 52 69 64 C66 44 80 28 100 28 C120 28 134 44 131 64 C130 52 118 40 100 40 Z" fill={C.hair} />
        <g clipPath={url("hairTop")}>
        {/* silver streaks swept back toward the crown */}
        <path d="M76.5 54 C78 44 85 36.5 96 31.6 C88.5 37.5 83.6 44.5 81.2 53 Z" fill={C.silver} opacity="0.85" />
        <path d="M84.4 46 C87 40 91.5 35.5 98.4 32.4 C93.5 36.6 90.5 41 88.8 45.4 Z" fill={C.silver} opacity="0.45" />
        <path d="M121.5 51 C120 43.5 115.5 37.5 107.5 33.2 C112.6 38 115.8 44 117.6 50.6 Z" fill={C.silver} opacity="0.4" />
        </g>
      </g>

      {/* ---------- steel circlet ---------- */}
      <g>
        <path d="M67 55 Q100 39 133 55 L133 60.5 Q100 45 67 60.5 Z" fill={url("steel")} />
        <path d="M68 55.5 Q100 40 132 55.5" stroke={C.ivory} strokeWidth="1" fill="none" />
        <path d="M110 47.5 Q122 51 133 57 L133 60.5 Q122 54.5 110 51.5 Z" fill={C.steelDk} opacity="0.5" />
        <path d="M95 48.5 L100 40 L105 48.5 L100 52 Z" fill={url("steel")} />
        <ellipse cx="100" cy="47.6" rx="2.6" ry="3.2" fill={C.crimson} />
        <ellipse cx="99.2" cy="46.6" rx="0.9" ry="1.1" fill={C.ivory} />
        <path d="M132 55 L133 60.5" stroke={C.ivory} strokeWidth="1" />
      </g>

      {/* ---------- shield in the foreground ---------- */}
      <g>
        <circle cx="160" cy="214" r="74" fill={C.ivory} />
        <circle cx="160" cy="214" r="66" fill={url("shield")} />
        <path d="M154 148 H166 V250 H154 Z" fill={C.ivory} opacity="0.92" />
        <circle cx="160" cy="214" r="66" fill="none" stroke={C.steelDk} strokeWidth="1.5" />
        <path d="M95 190 A74 74 0 0 1 160 140" stroke={C.steelMid} strokeWidth="2" fill="none" opacity="0.5" />
        <path d="M197 160 A66 66 0 0 1 220 190" stroke={C.ivory} strokeWidth="1.6" fill="none" opacity="0.7" />
        <circle cx="122" cy="155" r="1.6" fill={C.steelDk} />
        <circle cx="140" cy="144" r="1.6" fill={C.steelDk} />
        <circle cx="160" cy="140" r="1.6" fill={C.steelDk} />
        <circle cx="180" cy="143" r="1.6" fill={C.steelDk} />
      </g>
    </svg>
  );
}

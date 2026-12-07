import { useId } from "react";

/**
 * Brigand, Terror of the King's Road: a highway robber in her 30s. Wide-brimmed slouch hat with
 * one long ember feather, wild auburn hair, freckles, a lopsided grin, kerchief pulled down round
 * her neck, leather jerkin and a cloak thrown back over one shoulder. A fat stolen purse dangles
 * from her raised gloved fist. Forest road at dusk behind her, a leaning signpost, ember sunset.
 * Contract and house style: ./README.md (key light upper left, ember rim light on the right).
 */

const C = {
  // character colours
  leather: "#3a2a1a",
  leatherDk: "#21170d",
  leatherHi: "#6a4b2d",
  ember: "#ff7a45",
  emberDk: "#c0471f",
  emberHi: "#ffc09a",
  // skin: sun-tanned, freckled
  skin: "#c98a58",
  skinDk: "#8c5232",
  skinDeep: "#5c321e",
  skinHi: "#e8b07a",
  freckle: "#8a4a2a",
  lip: "#8a3e2e",
  lipLo: "#b0604a",
  // auburn hair
  hair: "#7c3015",
  hairDk: "#3e160a",
  hairHi: "#b8592a",
  // shirt and cloak
  shirt: "#cdbd9c",
  shirtDk: "#86765a",
  cloak: "#2d2a1c",
  cloakHi: "#4c4630",
  cloakDk: "#171610",
  // gold
  gold: "#e3b24c",
  goldDk: "#93661f",
  goldHi: "#fff0b4",
};

export function BrigandPortrait() {
  const id = useId();
  const u = (n: string) => `${id}-${n}`;
  const url = (n: string) => `url(#${u(n)})`;
  const face =
    "M100 40 C83 40 71 51 70 66 C69 80 70 90 72.5 98 C75 106 83 113 91 116 C95 117.4 105 117.4 109 116 C117 113 125 106 127.5 98 C130 90 131 80 130 66 C129 51 117 40 100 40 Z";
  const eyeL = "M79.5 77.4 C83 73.6 90 73.2 94.5 76.8 C91 79.8 84 80.4 79.5 77.4 Z";
  const eyeR = "M120.5 77 C117 73.6 110 73.2 105.5 76.6 C109 79.6 116 80 120.5 77 Z";

  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f0b0a" />
          <stop offset="0.3" stopColor="#2a1a13" />
          <stop offset="0.46" stopColor="#8a3c1a" />
          <stop offset="0.56" stopColor="#4a2414" />
          <stop offset="1" stopColor="#120d09" />
        </linearGradient>
        <radialGradient id={u("sun")} cx="46" cy="118" r="70" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffb07a" stopOpacity="0.85" />
          <stop offset="0.3" stopColor={C.ember} stopOpacity="0.45" />
          <stop offset="1" stopColor={C.ember} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("glow")} cx="100" cy="76" r="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.ember} stopOpacity="0.4" />
          <stop offset="0.55" stopColor={C.ember} stopOpacity="0.12" />
          <stop offset="1" stopColor={C.ember} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("vig")} cx="100" cy="100" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.5" stopColor="#070504" stopOpacity="0" />
          <stop offset="1" stopColor="#070504" stopOpacity="0.85" />
        </radialGradient>
        <linearGradient id={u("trunk")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0b0807" />
          <stop offset="0.7" stopColor="#1d1510" />
          <stop offset="1" stopColor="#3a2216" />
        </linearGradient>
        <linearGradient id={u("road")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a4a28" />
          <stop offset="1" stopColor="#2a1c12" />
        </linearGradient>
        <linearGradient id={u("skin")} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0.1" stopColor={C.skinHi} />
          <stop offset="0.55" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinDk} />
        </linearGradient>
        <radialGradient id={u("sock")}>
          <stop offset="0" stopColor={C.skinDeep} stopOpacity="0.55" />
          <stop offset="0.6" stopColor={C.skinDeep} stopOpacity="0.28" />
          <stop offset="1" stopColor={C.skinDeep} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={u("brimShade")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24120a" stopOpacity="0.75" />
          <stop offset="1" stopColor="#24120a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={u("hair")} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={C.hairHi} />
          <stop offset="0.45" stopColor={C.hair} />
          <stop offset="1" stopColor={C.hairDk} />
        </linearGradient>
        <linearGradient id={u("hat")} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#6e5034" />
          <stop offset="0.5" stopColor={C.leather} />
          <stop offset="1" stopColor="#1a110a" />
        </linearGradient>
        <linearGradient id={u("jerkin")} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor={C.leatherHi} />
          <stop offset="0.5" stopColor={C.leather} />
          <stop offset="1" stopColor={C.leatherDk} />
        </linearGradient>
        <linearGradient id={u("cloak")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.cloakHi} />
          <stop offset="0.6" stopColor={C.cloak} />
          <stop offset="1" stopColor={C.cloakDk} />
        </linearGradient>
        <linearGradient id={u("feather")} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={C.emberDk} />
          <stop offset="0.5" stopColor={C.ember} />
          <stop offset="1" stopColor={C.emberHi} />
        </linearGradient>
        <radialGradient id={u("purse")} cx="146" cy="148" r="24" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c8965e" />
          <stop offset="0.55" stopColor="#906038" />
          <stop offset="1" stopColor="#3e2814" />
        </radialGradient>
        <linearGradient id={u("glove")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6a4c30" />
          <stop offset="0.5" stopColor="#3e2a18" />
          <stop offset="1" stopColor="#1e140b" />
        </linearGradient>
        <linearGradient id={u("gold")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.goldHi} />
          <stop offset="0.45" stopColor={C.gold} />
          <stop offset="1" stopColor={C.goldDk} />
        </linearGradient>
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

      {/* ---------- background: dusk sky, ember sunset, forest road, trunks, signpost ---------- */}
      <g>
        <rect width="200" height="250" fill={url("sky")} />
        <rect width="200" height="250" fill={url("sun")} />
        <circle cx="44" cy="117" r="7" fill="#ffd8b0" />
        {/* far tree line */}
        <path d="M0 150 V118 C12 112 18 120 28 112 C38 104 46 116 56 122 C66 126 74 128 84 132 L116 132 C126 128 136 124 146 118 C156 112 164 104 174 110 C184 116 190 108 200 112 V150 Z" fill="#1e130d" />
        {/* the road running away between the trees */}
        <path d="M86 140 L114 140 L176 250 L24 250 Z" fill={url("road")} opacity="0.75" />
        <path d="M0 150 C24 146 56 142 86 140 L24 250 H0 Z M200 150 C176 146 144 142 114 140 L176 250 H200 Z" fill="#150e09" />
        {/* mid-distance trunks */}
        <path d="M34 0 H42 L44 150 H33 Z" fill="#24170f" />
        <path d="M156 0 H163 L165 146 H155 Z" fill="#24170f" />
        {/* near trunks framing the edges */}
        <path d="M-4 0 H24 C22 60 23 120 28 250 H-4 Z" fill={url("trunk")} />
        <path d="M176 0 H204 V250 H170 C176 160 178 80 176 0 Z" fill={url("trunk")} />
        <path d="M24 0 C22 60 23 120 28 250 H25.5 C21 120 20 60 22 0 Z" fill={C.emberDk} opacity="0.35" />
        {/* overhanging canopy */}
        <path d="M0 0 H86 C70 8 54 10 40 18 C28 26 14 26 0 36 Z" fill="#0c0907" />
        <path d="M200 0 H116 C132 6 148 10 162 20 C174 28 188 26 200 40 Z" fill="#0c0907" />
        {/* leaning signpost, backlit */}
        <path d="M30 178 L47 90 L52 91 L36 179 Z" fill="#2a1d13" />
        <path d="M47 90 L52 91 L51.4 94 L46.4 93 Z" fill={C.ember} opacity="0.5" />
        <path d="M6 100 L14 92 L58 87 L59.5 97 L15 102.5 Z" fill="#33241a" />
        <path d="M6 100 L14 92 L58 87 L58.3 89 L14.6 94 Z" fill="#8a4a2a" opacity="0.7" />
        <path d="M20 96.4 L50 93 M20 99 L44 96.4" stroke="#1a110b" strokeWidth="0.8" opacity="0.7" />
        <rect width="200" height="250" fill={url("glow")} />
      </g>

      {/* ---------- hair behind the head: a wild auburn mass ---------- */}
      <g>
        <path
          d="M64 54 C54 66 56 82 50 96 C44 108 50 120 42 132 C50 132 52 140 60 138 C62 146 72 146 76 138 L124 138 C128 146 138 146 140 138 C148 140 152 132 158 132 C150 120 156 108 150 96 C144 82 146 66 136 54 Z"
          fill={url("hair")}
        />
        {/* escaping locks with pointed curl tips */}
        <path d="M54 88 C46 92 42 100 44 108 C46 102 50 98 56 96 Z" fill={C.hair} />
        <path d="M150 86 C158 90 161 100 158 108 C157 102 152 98 146 96 Z" fill={C.hairDk} />
        <path d="M46 130 C40 136 36 142 38 150 C42 142 48 138 54 136 Z" fill={C.hair} />
        <path d="M154 128 C160 134 164 142 162 150 C158 142 152 138 146 136 Z" fill={C.hairDk} />
        {/* curls along the outer edge */}
        <path d="M56 74 C48 76 46 84 50 90 C50 84 53 80 58 80 Z M52 112 C44 114 42 122 46 128 C46 122 49 118 54 118 Z" fill={C.hairHi} opacity="0.9" />
        <path d="M144 74 C152 76 154 84 150 90 C150 84 147 80 142 80 Z M148 112 C156 114 158 122 154 128 C154 122 151 118 146 118 Z" fill={C.hairDk} />
        <path d="M64 124 C60 130 62 138 68 140 C65 135 65 130 68 126 Z M136 124 C140 130 138 138 132 140 C135 135 135 130 132 126 Z" fill={C.hairDk} opacity="0.8" />
        {/* strand highlights on the lit side */}
        <path d="M58 70 C52 80 58 88 52 98 C46 106 52 112 48 120 M63 86 C58 96 63 104 58 114 C54 122 57 128 54 134" stroke={C.hairHi} strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.8" />
        <path d="M60 104 C58 116 58 126 64 136" stroke="#d9743a" strokeWidth="1" fill="none" opacity="0.6" />
        {/* ember rim down the far side */}
        <path d="M144 60 C150 74 148 88 154 100 C158 110 154 122 160 132 C152 124 154 110 150 102 C144 90 146 74 140 62 Z" fill={C.ember} opacity="0.9" />
      </g>

      {/* ---------- body: shirt, kerchief, leather jerkin, cloak thrown back ---------- */}
      <g>
        {/* loose shirt */}
        <path d="M66 140 C82 134 118 134 134 140 L140 250 H60 Z" fill={C.shirt} />
        <path d="M104 138 C116 138 128 140 134 142 L140 250 H108 Z" fill={C.shirtDk} />
        {/* open neck */}
        <path d="M88 132 H112 L104 172 L100 178 L96 172 Z" fill={C.skin} />
        <path d="M103 132 H112 L104 172 L100 178 Z" fill={C.skinDk} />
        {/* jerkin */}
        <path d="M-5 250 V178 C14 162 46 150 74 144 L94 176 L96 250 Z" fill={url("jerkin")} />
        <path d="M205 250 V178 C186 162 154 150 126 144 L106 176 L104 250 Z" fill={url("jerkin")} />
        <path d="M205 178 C186 162 154 150 126 144 L122 152 C150 158 182 168 205 190 Z" fill={C.leatherDk} opacity="0.6" />
        {/* jerkin edges, worn seams, lacing */}
        <path d="M74 144 L94 176 L96 250 H92 L90 178 L71 146 Z" fill={C.leatherHi} />
        <path d="M126 144 L106 176 L104 250 H108 L110 178 L129 146 Z" fill="#140d07" />
        <path d="M92 186 L108 194 M92 198 L108 206 M108 186 L92 194 M108 198 L92 206" stroke="#a88660" strokeWidth="1" />
        <path d="M22 166 C30 190 34 220 32 250 M178 166 C170 190 166 220 168 250" stroke="#1a110a" strokeWidth="0.8" strokeDasharray="2 2" fill="none" opacity="0.7" />
        <path d="M14 190 C18 210 20 232 18 250 H8 C12 230 12 210 14 190 Z" fill={C.leatherHi} opacity="0.4" />
        <path d="M50 158 C64 152 74 150 80 154 L90 176 L91 250 H70 C72 214 66 182 50 158 Z" fill={C.leatherHi} opacity="0.35" />
        <path d="M128 160 C142 164 150 180 150 210 V250 H136 C138 214 136 184 128 160 Z" fill={C.leatherDk} opacity="0.5" />
        {/* shoulder rim light */}
        <path d="M205 178 C186 162 158 150 132 146 C160 148 188 160 205 172 Z" fill={C.ember} opacity="0.9" />
        {/* cloak thrown back over her right shoulder */}
        <path d="M-5 162 C10 150 34 140 58 140 C70 140 78 146 80 154 C68 152 52 156 40 166 C28 178 22 210 24 250 H-5 Z" fill={url("cloak")} />
        <path d="M58 140 C70 140 78 146 80 154 C70 150 58 150 46 156 C50 148 54 143 58 140 Z" fill="#5c5038" />
        <path d="M40 166 C28 178 22 210 24 250 H34 C32 214 36 186 46 170 Z" fill="#4a2416" />
        <path d="M6 176 C4 200 4 226 8 250 H2 C0 224 0 198 6 176 Z" fill={C.cloakDk} opacity="0.7" />
      </g>

      {/* ---------- neck and kerchief pulled down ---------- */}
      <g>
        <path d="M86 102 L84 132 H116 L114 102 Z" fill={C.skin} />
        <path d="M106 104 L114 102 L116 132 H104 C108 122 108 112 106 104 Z" fill={C.skinDk} />
        <path d="M85 106 C92 117 108 119 115 106 L116 132 C106 127 94 127 84 132 Z" fill={C.skinDeep} opacity="0.45" />
        <path d="M80 124 C88 132 112 132 120 124 L126 136 C120 144 110 148 100 158 C90 148 80 144 74 136 Z" fill="#5e2a17" />
        <path d="M80 124 C88 132 100 133 100 133 L100 158 C90 148 80 144 74 136 Z" fill="#7e3a20" />
        <path d="M78 130 C86 136 96 138 104 137 M80 136 C88 141 96 143 100 146" stroke="#3a170b" strokeWidth="1" fill="none" opacity="0.7" />
        <path d="M80 124 C86 130 94 132 100 132" stroke="#a55a34" strokeWidth="1.2" fill="none" />
        <path d="M120 124 L126 136 L124 137 L118.6 126 Z" fill={C.ember} opacity="0.85" />
      </g>

      {/* ---------- head: ears, face planes, freckles ---------- */}
      <g>
        <ellipse cx="69.5" cy="83" rx="4.4" ry="8.5" fill={C.skin} />
        <path d="M68.2 77.5 C71 80 71 86 69 90" stroke={C.skinDeep} strokeWidth="1.3" fill="none" />
        <ellipse cx="130.5" cy="83" rx="4.4" ry="8.5" fill={C.skinDk} />
        <path d={face} fill={url("skin")} />
        <g clipPath={url("face")}>
          {/* shadow side */}
          <path d="M115 42 C124 48 131 60 131 72 C131 86 129 98 124 106 C118 114 109 119 100 120 C107 115 112 109 115 101 C117 95 116 89 119 83 C121 77 120 71 117 65 C115 57 117 50 115 42 Z" fill={C.skinDk} />
          {/* under-jaw shadow */}
          <path d="M72 101 C80 111 91 115 100 115 C109 115 120 111 128 101 L128 124 H72 Z" fill={C.skinDeep} opacity="0.35" />
          {/* eye sockets */}
          <ellipse cx="87" cy="75" rx="10.5" ry="6.5" fill={url("sock")} />
          <ellipse cx="113" cy="75" rx="10.5" ry="6.5" fill={url("sock")} />
          {/* cheekbone highlight, cheek hollow */}
          <path d="M75 85 C78.5 82.6 85 82.6 89 85.4 C84.6 87 79.6 87 75 86.4 Z" fill={C.skinHi} opacity="0.5" />
          <path d="M71 62 C74 68 76 76 76 84 C77.5 90 80 95 84 100 C78 97 73.6 91 72 84 C70 76 70 68 71 62 Z" fill={C.skinHi} opacity="0.2" />
          <ellipse cx="82" cy="92" rx="7" ry="4" fill="#c8604a" opacity="0.22" />
          {/* the brim's cast shadow across the brow */}
          <rect x="60" y="54" width="80" height="18" fill={url("brimShade")} />
          {/* freckles over the nose and cheeks */}
          {[
            [80, 86.6], [83.4, 89], [86.6, 86.8], [78.6, 90.4], [85, 91.8], [88.6, 89.6], [91, 85.6],
            [94.2, 84.4], [96.6, 87], [104, 84.6], [106.8, 87.4], [110.6, 85.6], [113.4, 88.6], [116.6, 86.4],
            [109, 90.6], [118.4, 90.8],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 ? 0.55 : 0.75} fill={C.freckle} opacity={x > 102 ? 0.5 : 0.65} />
          ))}
        </g>
        {/* ember rim on the face */}
        <path d="M129.6 62 C132 78 130.6 94 126 104 C128 93 129 78 127.8 62 Z" fill={C.ember} opacity="0.9" />
      </g>

      {/* ---------- face features: cocked brow, hazel eyes, nose, lopsided grin ---------- */}
      <g>
        {/* brows: her right cocked high, her left level */}
        <path d="M76 71 C80.6 65.6 88 64.6 96 67.8 L95.4 70 C89 67.6 82 68 77 71.8 Z" fill="#4a1c0c" />
        <path d="M124 70 C118 67 111 67 104 69.6 L104.4 72 C110.4 70.2 117 70.2 123.4 71.4 Z" fill="#3a1508" />
        {/* left eye */}
        <path d={eyeL} fill="#dccdb8" />
        <g clipPath={url("eyeL")}>
          <circle cx="87.6" cy="77" r="3.4" fill="#3a3214" />
          <circle cx="87.6" cy="77" r="2.6" fill="#7c6c2c" />
          <circle cx="87.6" cy="77" r="1.6" fill="#a8722c" />
          <circle cx="87.6" cy="77" r="1.1" fill="#0e0905" />
          <path d="M79 72 H96 V76 C90 74.6 84 74.8 79 77.6 Z" fill={C.skinDeep} opacity="0.45" />
        </g>
        <circle cx="86.5" cy="76" r="0.75" fill="#fbf4e8" />
        <path d="M78.8 77.6 C82.6 72.8 90 72.4 95 76.6 C90 74.2 84 74.4 78.8 77.6 Z" fill="#1c0e08" />
        <path d="M81 79 C85 80.6 90 80.4 93.4 78.4" stroke={C.skinDeep} strokeWidth="0.6" fill="none" opacity="0.6" />
        {/* right eye, a touch narrowed */}
        <path d={eyeR} fill="#bcab96" />
        <g clipPath={url("eyeR")}>
          <circle cx="112.6" cy="76.8" r="3.4" fill="#332c12" />
          <circle cx="112.6" cy="76.8" r="2.6" fill="#6a5c26" />
          <circle cx="112.6" cy="76.8" r="1.6" fill="#8e6024" />
          <circle cx="112.6" cy="76.8" r="1.1" fill="#0e0905" />
          <path d="M121 72 H105 V76.4 C110 74.8 116 75 121 77.4 Z" fill={C.skinDeep} opacity="0.6" />
        </g>
        <circle cx="111.5" cy="75.9" r="0.7" fill="#f4ebdc" />
        <path d="M121.2 77.2 C117 72.8 110 72.4 105 76.4 C110 74.4 116 74.8 121.2 77.2 Z" fill="#1c0e08" />
        <path d="M119 78.6 C115 80.2 110 80 106.6 78.2" stroke={C.skinDeep} strokeWidth="0.6" fill="none" opacity="0.6" />
        {/* nose */}
        <path d="M101.5 79 C102.5 85 104.2 89 106.6 92.6 C107.6 94.4 106.8 96 105 96.4 C103.4 96.8 101.8 96.6 100.4 96.4 C102.2 91.6 102.4 85 101.5 79 Z" fill={C.skinDk} />
        <ellipse cx="100" cy="97.6" rx="5" ry="1.2" fill={C.skinDeep} opacity="0.45" />
        <path d="M98.6 80 C98.2 84.6 98.2 88 98.4 91" stroke={C.skinHi} strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
        <ellipse cx="98.6" cy="93.4" rx="1.7" ry="1.1" fill="#f2c69a" opacity="0.8" />
        {/* lopsided grin: her left corner hitched up */}
        <path d="M89.6 105.6 C92.4 103.6 96 102.6 98.6 103.2 C99.4 102.8 100.6 102.8 101.4 102.8 C105 101.6 109 100.6 112.6 101.4 C108.4 104.2 104 105.6 100 106 C96 106.2 92.6 106.2 89.6 105.6 Z" fill={C.lip} />
        <path d="M90 105.8 C96 106.6 104 106 112.6 101.6 C109 106.6 102 109.8 95.6 109.2 C93 108.8 91 107.6 90 105.8 Z" fill="#3a130c" />
        <path d="M92 106.2 C98 106.8 104.6 105.8 110.6 102.8 C106.6 105.8 100.6 107.6 94 107.6 C93.2 107.2 92.6 106.8 92 106.2 Z" fill="#e6d8c2" />
        <path d="M92.6 108.2 C96 111.6 104.6 111 110 105.4 C106 110.4 100 112.6 95.8 111.8 C94 111.2 93 109.8 92.6 108.2 Z" fill={C.lipLo} />
        <ellipse cx="98.6" cy="110.2" rx="2.8" ry="0.8" fill="#e8a088" opacity="0.7" />
        <path d="M112.8 101.2 C114.6 101.6 115.6 103.4 115 105.4" stroke={C.skinDeep} strokeWidth="0.8" fill="none" strokeLinecap="round" opacity="0.7" />
        <path d="M95 112.8 C97.6 114.2 102 114.2 104.6 112.8 C102 114.8 97.6 114.8 95 112.8 Z" fill={C.skinHi} opacity="0.55" />
      </g>

      {/* ---------- front hair: locks escaping from under the brim ---------- */}
      <g>
        <path d="M70 56 C64 66 64 80 66 92 C66 104 62 114 56 122 C64 120 70 112 71 102 C72 92 70 80 74 68 C76 62 78 58 80 56 Z" fill={C.hair} />
        <path d="M71 60 C68 70 68 82 69 92 C70 84 71 72 75 62 Z" fill={C.hairHi} opacity="0.85" />
        <path d="M74 58 C80 59 84 61 86 64.6 C82 63 78 62.4 73.4 63 Z" fill={C.hair} />
        <path d="M130 56 C136 66 136 80 134 92 C134 104 138 114 144 122 C136 120 130 112 129 102 C128 92 130 80 126 68 C124 62 122 58 120 56 Z" fill={C.hairDk} />
        <path d="M133 66 C135.6 78 135 92 136 104 C137.6 112 140 117 143 120 C138 117 135 110 134 102 C133 90 134 78 131 68 Z" fill={C.ember} opacity="0.85" />
      </g>

      {/* ---------- slouch hat: wide round brim, dented crown, long feather ---------- */}
      <g>
        {/* feather arcing over the crown and drooping down the back */}
        <path d="M123 48 C126 28 142 13 160 12 C175 11.4 185 22 188 42 C183 30 174 22.6 162 22.4 C148 22.6 136 32 129 49 Z" fill={url("feather")} />
        <path d="M129 49 C136 32 148 22.6 162 22.4 C174 22.6 183 30 188 42 C181 33 172 27.6 162 27.4 C150 27.6 139 35 132 50 Z" fill={C.emberDk} />
        <path d="M125 47 C130 29 144 17 160 16.6 C174 16.4 183 26 187.4 40" stroke="#fff2e4" strokeWidth="0.8" fill="none" opacity="0.85" />
        <path d="M134 25 L137 29.4 M146 17 L147.6 22 M160 12.4 L160 18 M173 14.6 L170.6 19.6 M182 23 L178 26" stroke="#2a1208" strokeWidth="0.9" opacity="0.7" />
        {/* brim */}
        <path d="M20 58 C24 44 60 36 100 36 C140 36 176 34 182 43 C180 52 160 56 138 57 C120 58 108 59.6 100 60.4 C88 61.2 76 60.6 62 61.6 C42 63 24 65 20 58 Z" fill={url("hat")} />
        <path d="M20 58 C24 48 46 42 70 40 C50 46 36 51 28 58.6 Z" fill="#8a6a46" opacity="0.6" />
        {/* brim underside along the front edge */}
        <path d="M20 58 C24 65 42 63 62 61.6 C76 60.6 88 61.2 100 60.4 C108 59.6 120 58 138 57 C160 56 180 52 182 43 C183 50 176 57.6 158 59.6 C140 61.6 122 61.4 108 62.6 C96 63.6 84 63.4 64 64 C42 64.8 22 66 20 58 Z" fill="#140c06" />
        {/* crown with a pinched dent */}
        <path d="M71 53 C69 40 73 27 83 21 C90 17 95 21.6 100 21.6 C105 21.6 110 16.6 117 19.6 C127 24.6 132 38 130 51 C112 49 88 49 71 53 Z" fill={url("hat")} />
        <path d="M88 21 C94 26 106 26 112 20 C106 23.4 94 23.6 88 21 Z" fill="#160e07" opacity="0.8" />
        <path d="M88 27 C86 33 86 39 88 44 M112 27 C114 33 114 39 112 44" stroke="#160e07" strokeWidth="1.2" fill="none" opacity="0.55" />
        <path d="M76 44 C76 33 80 25 88 21.4 C83 28 81 36 81.6 46 Z" fill="#8a6a46" opacity="0.6" />
        <path d="M116 20 C126 26 132 38 130 52 L124 52 C126 40 122 28 116 20 Z" fill="#120b06" opacity="0.7" />
        <path d="M119 20.4 C128 26 133 38 131.2 50" stroke={C.ember} strokeWidth="1.5" fill="none" />
        {/* hat band */}
        <path d="M71 54 C88 50 112 50 130 52 L130.4 46 C112 44 88 44.6 70.4 48 Z" fill="#1a110a" />
        <path d="M70.6 48.4 C88 45 110 44.6 130.4 46.4 L130.4 47.4 C110 45.8 88 46 70.6 49.6 Z" fill="#7a5434" />
        <circle cx="124" cy="49" r="2.4" fill={url("gold")} />
        {/* ember rim on the brim's far tip */}
        <path d="M168 37 C176 38 180 41 180 45 C178 52 170 56 160 58 C170 54 176 50 177 45 C177 42 174 40 168 37 Z" fill={C.ember} opacity="0.85" />
      </g>

      {/* ---------- prop: a fat stolen purse dangling from her raised gloved fist ---------- */}
      <g>
        {/* forearm in a leather bracer */}
        <path d="M160 118 L178 110 L206 186 V226 L188 228 Z" fill="#2a1c11" />
        <path d="M160 118 L166 116 L194 228 H188 Z" fill="#5e432a" opacity="0.8" />
        <path d="M178 110 L206 186 V194 L175.6 116 Z" fill={C.ember} opacity="0.85" />
        <path d="M166 142 L186 134 M172 162 L194 154" stroke="#140d07" strokeWidth="1.2" />
        {/* fist: heel of the hand, curled fingers, thumb over the top */}
        <path d="M164 96 C172 95 178 100 178 108 V118 C178 124 173 128 166 128 H160 V96 Z" fill="#2a1c10" />
        <path d="M175 100 C178 104 179 112 177.6 120" stroke={C.ember} strokeWidth="1.3" fill="none" strokeLinecap="round" />
        {[98.6, 105.4, 112.2, 119].map((y, i) => (
          <g key={y}>
            <rect x={149 + i * 0.6} y={y} width={20 - i * 1.4} height="6.6" rx="3.3" fill={url("glove")} />
            <path d={`M${152 + i * 0.6} ${y + 1.4} H${165 - i * 1.4}`} stroke="#8a6a48" strokeWidth="0.8" strokeLinecap="round" opacity="0.8" />
          </g>
        ))}
        <path d="M150 104.8 H168 M150.6 111.6 H167 M151.2 118.4 H166" stroke="#140d07" strokeWidth="0.9" opacity="0.8" />
        <path d="M168 97 C164 93.6 156 93.4 150.6 96.4 C148.6 98 149.6 100.6 152 100.4 C157 99.2 162 99.4 166 100.6 Z" fill="#4e3620" />
        <path d="M152 96 C156 94.4 162 94.4 166 96" stroke="#9a7650" strokeWidth="0.8" fill="none" />
        {/* drawstrings falling from the fist */}
        <path d="M153 125 C152 129 150 133 149 137 M157 125.4 C157 129 156 133 155 137" stroke="#c09a68" strokeWidth="1.2" fill="none" />
        {/* purse */}
        <path d="M148 136 C138 138 132 147 132 157 C132 167 140 173 151 173 C162 173 170 167 170 157 C170 147 163 138 156 136 C154 134 150 134 148 136 Z" fill={url("purse")} />
        <path d="M158 140 C166 144 170 152 169 160 C168 167 161 172 153 173 C159 167 163 158 161 148 Z" fill="#2e1c0e" opacity="0.6" />
        <path d="M138 146 C136 152 136 158 138 163 C140 156 142 150 146 146 Z" fill="#d0a878" opacity="0.65" />
        <path d="M145 136.6 C149 139 154 139 158 136.6 L158 139.8 C154 142 149 142 145 139.8 Z" fill="#4a3018" />
        {/* coins spilling at the mouth of the purse */}
        <ellipse cx="148" cy="135" rx="4" ry="1.8" fill={url("gold")} />
        <ellipse cx="155" cy="134" rx="3.4" ry="1.6" fill={url("gold")} />
        <circle cx="146.6" cy="134.6" r="0.8" fill={C.goldHi} />
        <path d="M168 150 C170 156 169 164 164 169" stroke={C.ember} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.9" />
      </g>

      {/* frame darkening */}
      <rect width="200" height="250" fill={url("vig")} />
    </svg>
  );
}

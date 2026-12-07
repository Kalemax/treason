import { useId } from "react";

// Confessor, Keeper of Secrets. A gaunt priest-interrogator in his 60s, dark skullcap, cowl pushed
// back, umber habit with an amber-stitched stole and pendant, a lit taper held at his chest, the
// lattice of a confessional screen glowing behind him. Drawn to the contract in ./README.md
// (200x250 canvas, key light upper left, amber rim on the right).

const C = {
  // character colours (deep umber, bright amber)
  umber: "#4a2f14",
  umberDk: "#2c1a0a",
  umberDeep: "#1a0f05",
  umberHi: "#6e4a26",
  amber: "#f2a65a",
  amberDk: "#b8702e",
  amberHi: "#ffdba6",
  gold: "#c99a4a",
  // skin (pale olive, older)
  skin: "#c4a679",
  skinHi: "#e6cb9c",
  skinDk: "#866a48",
  skinDeep: "#523e29",
  skinWarm: "#f2d6a6",
  lip: "#6e4a38",
  lipLo: "#8e6a52",
  // grey hair, stubble, cap
  grey: "#a39a88",
  greyDk: "#5e5a52",
  cap: "#1e140c",
  capHi: "#4a3522",
  // background
  wall: "#170e07",
  screen: "#33200f",
};

// grey stubble flecks along the jaw, chin and upper lip
const STUBBLE: [number, number][] = [
  [76, 99], [78, 103], [80, 106], [83, 109], [86, 111.5], [89, 113.5], [92, 115], [95, 116.4],
  [98, 117], [101, 117], [104, 116.6], [107, 115.4], [110, 114], [113, 112], [116, 109.5],
  [119, 107], [122, 103.5], [124, 100], [79, 101], [82, 104.5], [85, 108], [88, 110.6],
  [92, 112.6], [96, 113.8], [100, 114.2], [104, 113.8], [108, 112.6], [112, 110.4],
  [116, 107.4], [120, 104], [93, 102.4], [96, 101.8], [100, 101.6], [104, 101.8], [107, 102.4],
  [97, 112], [103, 112], [100, 112.6],
];

export function ConfessorPortrait() {
  const id = useId();
  const u = (n: string) => `${id}-${n}`;
  const url = (n: string) => `url(#${u(n)})`;

  const face =
    "M100 38 C82 38 70 50 69 66 C68 78 69 85 71 90 C73 99 78 106 84 111.4 C88.6 115.4 94 118.4 100 118.4 C106 118.4 111.4 115.4 116 111.4 C122 106 127 99 129 90 C131 85 132 78 131 66 C130 50 118 38 100 38 Z";
  const cap =
    "M67.4 60 C65.6 41 80 30 100 30 C120 30 134.4 41 132.6 60 C122 52 112 49 100 49 C88 49 78 52 67.4 60 Z";
  const arch = "M30 250 V86 C30 48 58 22 100 10 C142 22 170 48 170 86 V250 Z";
  const eyeL = "M79.5 77.4 C83 74 90 73.6 94.6 76.8 C91 79.8 84 80.4 79.5 77.4 Z";
  const eyeR = "M120.5 77.4 C117 74 110 73.6 105.4 76.8 C109 79.8 116 80.4 120.5 77.4 Z";

  let gridA = "";
  let gridB = "";
  for (let i = -18; i <= 32; i++) {
    gridA += `M${i * 13} 0 L${i * 13 + 250} 250 `;
    gridB += `M${i * 13} 0 L${i * 13 - 250} 250 `;
  }

  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("bg")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c1209" />
          <stop offset="0.5" stopColor="#2e1d0e" />
          <stop offset="1" stopColor="#140c05" />
        </linearGradient>
        <radialGradient id={u("glow")} cx="100" cy="74" r="82" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.amber} stopOpacity="0.5" />
          <stop offset="0.5" stopColor={C.amber} stopOpacity="0.16" />
          <stop offset="1" stopColor={C.amber} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("flameGlow")} cx="50" cy="94" r="30" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.amberHi} stopOpacity="0.55" />
          <stop offset="0.4" stopColor={C.amber} stopOpacity="0.2" />
          <stop offset="1" stopColor={C.amber} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("vig")} cx="100" cy="95" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.5" stopColor="#070401" stopOpacity="0" />
          <stop offset="1" stopColor="#070401" stopOpacity="0.85" />
        </radialGradient>
        <radialGradient id={u("skin")} cx="88" cy="62" r="62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.skinHi} />
          <stop offset="0.5" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinDk} />
        </radialGradient>
        <linearGradient id={u("habit")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.umberHi} />
          <stop offset="0.5" stopColor={C.umber} />
          <stop offset="1" stopColor={C.umberDk} />
        </linearGradient>
        <linearGradient id={u("cowl")} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#8a5f33" />
          <stop offset="0.45" stopColor={C.umber} />
          <stop offset="1" stopColor={C.umberDk} />
        </linearGradient>
        <linearGradient id={u("stole")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7a4a1e" />
          <stop offset="1" stopColor="#4e2e10" />
        </linearGradient>
        <linearGradient id={u("taper")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f6e7c4" />
          <stop offset="0.6" stopColor="#d8c08e" />
          <stop offset="1" stopColor="#8e7448" />
        </linearGradient>
        <linearGradient id={u("hand")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.skinHi} />
          <stop offset="0.55" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinDk} />
        </linearGradient>
        <radialGradient id={u("sock")}>
          <stop offset="0" stopColor={C.skinDeep} stopOpacity="0.7" />
          <stop offset="0.6" stopColor={C.skinDeep} stopOpacity="0.35" />
          <stop offset="1" stopColor={C.skinDeep} stopOpacity="0" />
        </radialGradient>
        <clipPath id={u("arch")}>
          <path d={arch} />
        </clipPath>
        <clipPath id={u("face")}>
          <path d={face} />
        </clipPath>
        <clipPath id={u("cap")}>
          <path d={cap} />
        </clipPath>
        <linearGradient id={u("neckSh")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.skinDeep} stopOpacity="0.75" />
          <stop offset="1" stopColor={C.skinDeep} stopOpacity="0" />
        </linearGradient>
        <clipPath id={u("eyeL")}>
          <path d={eyeL} />
        </clipPath>
        <clipPath id={u("eyeR")}>
          <path d={eyeR} />
        </clipPath>
      </defs>

      {/* ---------- background: dim chapel wall, arch, glowing confessional lattice ---------- */}
      <g>
        <rect width="200" height="250" fill={url("bg")} />
        <path d={arch} fill={C.screen} />
        <rect width="200" height="250" fill={url("glow")} />
        <g clipPath={url("arch")}>
          <path d={gridA + gridB} stroke="#1a0f06" strokeWidth="2.4" fill="none" opacity="0.55" />
          <path d={gridA} stroke="#8a5a2a" strokeWidth="0.6" fill="none" opacity="0.2" transform="translate(-1.4 0)" />
          {/* lower panel of the screen, solid wood */}
          <path d="M30 150 H170 V250 H30 Z" fill="#24160a" />
          <path d="M30 150 H170 V153 H30 Z" fill="#5a3a1a" opacity="0.7" />
        </g>
        {/* outer wall and the arch moulding */}
        <path d={`M0 0 H200 V250 H0 Z ${arch}`} fill={C.wall} fillRule="evenodd" opacity="0.9" />
        <path d={arch} fill="none" stroke="#2c1c0d" strokeWidth="7" />
        <path d="M33.5 150 V86 C33.5 50 60 26 100 14" fill="none" stroke="#6e4a26" strokeWidth="1.2" opacity="0.8" />
        <path d="M166.5 150 V86 C166.5 56 146 32 116 19" fill="none" stroke={C.amber} strokeWidth="0.9" opacity="0.35" />
        <rect width="200" height="250" fill={url("vig")} />
      </g>

      {/* ---------- cowl pushed back, bunched behind the neck ---------- */}
      <g>
        <path d="M50 150 C46 126 56 104 76 96 L124 96 C144 104 154 126 150 150 Z" fill={C.umber} />
        <path d="M124 96 C144 104 154 126 150 150 L140 150 C142 128 136 110 120 100 Z" fill={C.umberDk} />
        <path d="M77 108 C84 103 116 103 123 108 C124 120 120 130 113 136 H87 C80 130 76 120 77 108 Z" fill={C.umberDeep} />
        <path d="M54 124 C57 110 66 100 78 97 C68 104 61 114 58 128 Z" fill="#a07444" opacity="0.7" />
        <path d="M124 96 C144 104 154 126 150 150" stroke={C.amber} strokeWidth="1.6" fill="none" opacity="0.9" />
      </g>

      {/* ---------- body: umber habit ---------- */}
      <g>
        <path d="M-5 250 V178 C10 162 34 150 60 144 C76 140 124 140 140 144 C166 150 190 162 205 178 V250 Z" fill={url("habit")} />
        <path d="M24 166 C30 190 32 220 30 250 H20 C22 222 22 194 24 166 Z" fill={C.umberHi} opacity="0.4" />
        <path d="M160 160 C168 186 172 218 170 250 H182 C182 218 176 186 160 160 Z" fill={C.umberDeep} opacity="0.55" />
        <path d="M148 147 C172 153 192 165 205 179" stroke={C.amber} strokeWidth="1.6" fill="none" opacity="0.85" />
      </g>

      {/* ---------- neck: thin, older, tendons ---------- */}
      <g>
        <path d="M86 102 C86 120 85 134 83 152 H117 C115 134 114 120 114 102 Z" fill={C.skin} />
        <path d="M106 104 L114 102 C114 120 115 134 117 152 H104 C108 136 108 118 106 104 Z" fill={C.skinDk} />
        <path d="M85 104 C92 114 108 116 115 104 V130 H85 Z" fill={url("neckSh")} />
        <path d="M89 122 C91 130 92 140 92 150" stroke={C.skinHi} strokeWidth="1.4" fill="none" opacity="0.5" />
        <path d="M110 122 C108.6 130 108 140 108.4 150" stroke={C.skinDeep} strokeWidth="1.2" fill="none" opacity="0.5" />
        <ellipse cx="99" cy="131" rx="2.4" ry="3.2" fill={C.skinHi} opacity="0.5" />
      </g>

      {/* ---------- cowl roll around the throat, stole, pendant ---------- */}
      <g>
        {/* stole bands with amber stitched borders */}
        <path d="M64 148 L84 154 L80 250 H58 Z" fill={url("stole")} />
        <path d="M136 148 L116 154 L120 250 H142 Z" fill="#3e240c" />
        <path d="M68.4 162 L60.6 250 M82 166 L78 250" stroke={C.amber} strokeWidth="0.9" strokeDasharray="2 1.6" fill="none" />
        <path d="M131.6 162 L139.4 250 M118 166 L122 250" stroke={C.amberDk} strokeWidth="0.9" strokeDasharray="2 1.6" fill="none" />
        <path d="M70 186 h8 M74 182 v8 M126 186 h-8 M122 182 v8" stroke={C.amber} strokeWidth="1.2" opacity="0.8" />
        {/* the roll, cord and pendant sit high round the throat */}
        <g transform="translate(0 -8)">
        <path d="M56 132 C68 144 84 148 100 148 C116 148 132 144 144 132 C149 137 150 143 149 149 C134 160 118 166 100 166 C82 166 66 160 51 149 C50 143 51 137 56 132 Z" fill={url("cowl")} />
        <path d="M56 132 C68 144 84 148 100 148 C86 151 70 148 58 140 Z" fill="#a07444" opacity="0.6" />
        <path d="M104 151 C118 151 132 144 144 134 C146 140 146 146 144 150 C130 160 116 164 104 165 Z" fill={C.umberDeep} opacity="0.5" />
        <path d="M144.6 133 C149 137 150.4 143 149 149" stroke={C.amber} strokeWidth="1.6" fill="none" />
        {/* cord and amber pendant */}
        <path d="M91 146 C93 154 97 157.6 100 158.4 C103 157.6 107 154 109 146" stroke={C.gold} strokeWidth="0.8" fill="none" />
        <path d="M100 160 C103.8 163 104.6 166.4 103 168.4 C101.6 170 98.4 170 97 168.4 C95.4 166.4 96.2 163 100 160 Z" fill={C.gold} />
        <path d="M100 161.6 C102.6 163.8 103.2 166 102 167.6 C101 168.6 99 168.6 98 167.6 C96.8 166 97.4 163.8 100 161.6 Z" fill={C.amber} />
        <path d="M101 166 C102 165.6 102.4 164.6 102 163.6 C102.6 165 102.6 166.6 101 167.4 Z" fill={C.amberDk} />
        <ellipse cx="99" cy="164.4" rx="0.8" ry="1.1" fill={C.amberHi} />
        </g>
      </g>

      {/* ---------- head: ears, hair at the temples, face planes ---------- */}
      <g>
        {/* ears, long with age */}
        <path d="M70 74 C64 71 61.5 79 62.5 86 C63.5 94 66.5 98 71 96 Z" fill={C.skin} />
        <path d="M68 78 C65.6 79 65 85 66.6 90 C67 86 67.4 82 68.6 80 Z" fill={C.skinDk} />
        <path d="M130 74 C136 71 138.5 79 137.5 86 C136.5 94 133.5 98 129 96 Z" fill={C.skinDk} />
        <path d="M134.6 73.6 C138 77 138.6 85 137 91 C136.6 85 136 79 133.6 75 Z" fill={C.amber} opacity="0.85" />
        {/* cropped grey hair at the temples */}
        <path d="M67.6 56 C66.6 64 66.8 72 68.6 80 L71.6 80 C70.6 72 70.6 64 72 56 Z" fill={C.grey} />
        <path d="M132.4 56 C133.4 64 133.2 72 131.4 80 L128.4 80 C129.4 72 129.4 64 128 56 Z" fill={C.greyDk} />
        {/* face base */}
        <path d={face} fill={url("skin")} />
        <g clipPath={url("face")}>
          {/* shadow side */}
          <path d="M113 40 C124 46 132 58 132 72 C132 86 130 96 126 104 C121 112 110 118 100 119 C107 114 111 108 113 102 C115 96 117 92 119 86 C121 80 120 72 117 66 C115 58 116 50 113 40 Z" fill={C.skinDk} opacity="0.88" />
          {/* gaunt temples and hollow cheeks */}
          <path d="M70 58 C74 62 75 68 74 74 C72 70 70.4 64 70 58 Z" fill={C.skinDk} opacity="0.45" />
          <path d="M74 90 C79 94 83 100 85 108 C80 105 76 99 74 94 Z" fill={C.skinDk} opacity="0.5" />
          <path d="M126 90 C121 94 117 100 115 108 C120 104 124 98 126 94 Z" fill={C.skinDeep} opacity="0.5" />
          {/* under-jaw shadow */}
          <path d="M73 102 C80 112 90 116 100 116 C110 116 120 112 127 102 L127 124 H73 Z" fill={C.skinDeep} opacity="0.3" />
          {/* eye sockets */}
          <ellipse cx="87" cy="76" rx="11" ry="7.4" fill={url("sock")} />
          <ellipse cx="113" cy="76" rx="11" ry="7.4" fill={url("sock")} />
          {/* forehead lines and highlights */}
          <path d="M80 59 C88 55.6 99 55 108 56.6 C100 59.4 89 60.6 80 61 Z" fill={C.skinWarm} opacity="0.55" />
          <path d="M84 64 C90 62.4 98 62.2 104 63" stroke={C.skinDk} strokeWidth="0.6" fill="none" opacity="0.5" />
          <path d="M86 60.6 C92 59.4 99 59.4 104 60" stroke={C.skinDk} strokeWidth="0.5" fill="none" opacity="0.35" />
          {/* lit cheekbone */}
          <path d="M74.6 86.4 C78 83 85 82.6 89 85.6 C84.6 87.6 79 88 74.6 87.6 Z" fill={C.skinWarm} opacity="0.7" />
          {/* stubble */}
          <path d="M72 94 C74 104 82 114 92 118 C96 119.4 104 119.4 108 118 C118 114 126 104 128 94 C126 102 122 108 116 110.4 C112 108.6 108 108.6 104 110.6 L96 110.6 C92 108.6 88 108.6 84 110.4 C78 108 74 102 72 94 Z" fill="#6d695f" opacity="0.4" />
          <path d="M89 102.8 C94 100.8 106 100.8 111 102.8 C106 104 94 104 89 102.8 Z" fill="#6d695f" opacity="0.2" />
          <path d={STUBBLE.map(([x, y]) => `M${x} ${y}h0.01`).join("")} stroke="#d9d3c4" strokeWidth="0.7" strokeLinecap="round" opacity="0.25" />
          {/* chin highlight */}
          <ellipse cx="97" cy="114.4" rx="3.4" ry="1.2" fill={C.skinWarm} opacity="0.25" />
        </g>
        {/* rim light on the face, hugging its right edge */}
        <path clipPath={url("face")} d="M124 50 C129 56 130.6 60 131 66 C132 78 131 86 129 92 C127.5 99 125 104 121 108" stroke={C.amber} strokeWidth="3.2" fill="none" opacity="0.9" />
      </g>

      {/* ---------- face: hooded eyes, brows, nose, half-smile ---------- */}
      <g>
        {/* brows: thin and grey, the near one lifted a touch */}
        <path d="M76 70 C82 65.6 90 65.4 96.6 69.4 L96 71.4 C90 68.6 83 68.6 76.6 71.6 Z" fill="#5c5448" />
        <path d="M124 71.2 C118 67.6 110.6 67.6 103.6 70.4 L104 72.4 C110.6 70 117 70.2 123.4 72.8 Z" fill="#463e35" />
        <path d="M80 68.6 C84 67 89 67 93 68.4" stroke={C.grey} strokeWidth="0.6" fill="none" opacity="0.8" />
        {/* hooded fold above each eye */}
        <path d="M78.4 75.6 C82 71.6 90 71 95.6 74.6 C90.6 73.4 84 73.8 79 77 Z" fill={C.skinDk} opacity="0.8" />
        <path d="M121.6 75.6 C118 71.6 110 71 104.4 74.6 C109.4 73.4 116 73.8 121 77 Z" fill={C.skinDeep} opacity="0.7" />
        {/* left eye */}
        <path d={eyeL} fill="#d4c8b0" />
        <g clipPath={url("eyeL")}>
          <circle cx="88" cy="77.2" r="3.4" fill="#3a2610" />
          <circle cx="88" cy="77.2" r="2.6" fill="#8a5e28" />
          <circle cx="88" cy="77.2" r="1.3" fill="#120a04" />
          <path d="M78 72 H96 V76.2 C90 75.2 84 75.4 78 77.6 Z" fill={C.skin} />
          <path d="M78 75 H96 V76.6 C90 75.8 84 76 78 78 Z" fill={C.skinDeep} opacity="0.5" />
        </g>
        <circle cx="86.9" cy="76.9" r="0.7" fill="#fff4e2" />
        <path d="M79 77.8 C84 75 90 74.8 95 76.6 L94.6 77.4 C90 75.8 84 76 79.6 78.4 Z" fill="#1a0e06" />
        <path d="M81 78.8 C85 80.4 90 80.2 93.4 78.4" stroke={C.skinDeep} strokeWidth="0.6" fill="none" opacity="0.7" />
        <path d="M80.6 81 C84 82.6 89 82.6 92.4 81" stroke={C.skinDk} strokeWidth="0.7" fill="none" opacity="0.55" />
        {/* right eye (shadow side) */}
        <path d={eyeR} fill="#b0a38a" />
        <g clipPath={url("eyeR")}>
          <circle cx="112" cy="77.2" r="3.4" fill="#3a2610" />
          <circle cx="112" cy="77.2" r="2.6" fill="#74501f" />
          <circle cx="112" cy="77.2" r="1.3" fill="#120a04" />
          <path d="M122 72 H104 V76.2 C110 75.2 116 75.4 122 77.6 Z" fill={C.skinDk} />
          <path d="M122 75 H104 V76.6 C110 75.8 116 76 122 78 Z" fill={C.skinDeep} opacity="0.55" />
        </g>
        <circle cx="110.9" cy="76.9" r="0.7" fill="#f4e6cc" />
        <path d="M121 77.8 C116 75 110 74.8 105 76.6 L105.4 77.4 C110 75.8 116 76 120.4 78.4 Z" fill="#1a0e06" />
        <path d="M119 78.8 C115 80.4 110 80.2 106.6 78.4" stroke={C.skinDeep} strokeWidth="0.6" fill="none" opacity="0.7" />
        {/* nose: long and narrow */}
        <path d="M101.8 77 C102.8 84 104.8 89.5 107.6 93.6 C109 95.6 108.2 97.6 106 98 C104 98.4 102 98.2 100.4 97.8 C102.4 92 102.6 85 101.8 77 Z" fill={C.skinDk} />
        <path d="M92.4 95.4 C93.4 93 96.2 92.4 97.6 94.4 C96.2 96.8 94.2 97.6 92.4 95.4 Z" fill={C.skin} />
        <ellipse cx="100" cy="99.2" rx="5" ry="1.3" fill={C.skinDeep} opacity="0.55" />
        <path d="M98.8 79 C98.4 84 98.4 88 98.6 91.6" stroke={C.skinWarm} strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
        <ellipse cx="98.8" cy="94.4" rx="1.8" ry="1.2" fill={C.skinWarm} opacity="0.75" />
        {/* deep folds from nose to mouth */}
        <path d="M92.6 96 C88.6 98.8 86.2 102 85.6 105.4 C87.2 102.4 89.6 99.6 93.4 97.4 Z" fill={C.skinDeep} opacity="0.55" />
        <path d="M107.4 96 C111.4 98.8 113.6 102.4 114 106.4 C112.6 103 110.4 99.8 106.6 97.4 Z" fill={C.skinDeep} opacity="0.6" />
        {/* mouth: thin lips, a knowing half-smile lifting on his right */}
        <path d="M87.6 103.4 C91 104.4 95 104.2 98.4 104.6 C99.4 104.9 100.6 104.9 101.6 104.6 C104.6 104.4 108 105.2 111 106.2 C106 106.8 96 106.6 87.6 103.4 Z" fill={C.lip} />
        <path d="M89.6 104.8 C95 106.6 105 107 110 106.6 C108 108.6 104.4 109.2 100 109.2 C95 109.2 91.4 107.8 89.6 104.8 Z" fill={C.lipLo} />
        <ellipse cx="97.4" cy="107.6" rx="2.6" ry="0.7" fill={C.skinWarm} opacity="0.45" />
        <path d="M87 103 C91 105.2 96 106.4 100 106.4 C105 106.4 109 106.2 111.4 106.6" stroke="#2a150a" strokeWidth="0.9" fill="none" strokeLinecap="round" />
        <path d="M86.4 101.4 C85.6 102.6 85.8 104 86.8 104.8" stroke={C.skinDeep} strokeWidth="0.7" fill="none" opacity="0.8" />
      </g>

      {/* ---------- skullcap ---------- */}
      <g>
        <path d={cap} fill={C.cap} />
        <path d="M71 52 C73 40 84 33.4 98 32.6 C88 36 80 42 74.6 51 Z" fill={C.capHi} />
        <path d="M108 33.4 C120 35.6 129 42 131.6 52 C126 45 118 40 108 37 Z" fill="#0f0905" opacity="0.6" />
        <path d="M68 59.4 C78 51.6 88 48.8 100 48.8 C112 48.8 122 51.6 132 59.4 L132.4 61 C122 53.6 112 51 100 51 C88 51 78 53.6 67.6 61 Z" fill="#0c0703" />
        <path clipPath={url("cap")} d="M114 31.6 C126 35 134.4 44 132.6 60" stroke={C.amber} strokeWidth="3" fill="none" opacity="0.9" />
        <ellipse cx="100" cy="30.6" rx="2.4" ry="1.4" fill={C.capHi} />
      </g>

      {/* ---------- prop: a lit taper held at the chest ---------- */}
      <g>
        <circle cx="50" cy="94" r="30" fill={url("flameGlow")} />
        {/* wide sleeve */}
        <path d="M4 250 C8 214 20 184 31 160 L63 166 C59 196 57 226 59 250 Z" fill={url("habit")} />
        <path d="M14 230 C18 206 25 186 34 170" stroke={C.umberHi} strokeWidth="3" fill="none" opacity="0.5" />
        {/* the taper and its flame */}
        <rect x="47.6" y="102" width="4.8" height="62" fill={url("taper")} />
        <path d="M47.6 104 C46.8 108 47 111 47.8 112 L48.4 104 Z" fill="#f6e7c4" />
        <path d="M50 100 V104" stroke="#2a1a0c" strokeWidth="0.8" />
        <path d="M50 82 C53.4 88 55 93.6 54.4 97.4 C53.8 101 52 102.6 50 102.6 C48 102.6 46.2 101 45.6 97.4 C45 93.6 46.6 88 50 82 Z" fill={C.amber} />
        <path d="M50 88 C52 92 52.8 95.6 52.4 98 C52 100.4 51 101.4 50 101.4 C49 101.4 48 100.4 47.6 98 C47.2 95.6 48 92 50 88 Z" fill="#fff1d2" />
        {/* wrist and heel of the hand */}
        <path d="M44 133 C38 134 34 140 34 148 C34 154 35 159 36 164 L58 168 C57 164 57 161 57.6 157 L45 157 Z" fill={url("hand")} />
        <path d="M37 142 C36.4 148 36.8 155 38 162 C36.2 156 35.6 148 37 142 Z" fill={C.skinWarm} opacity="0.7" />
        {/* long fingers curled round the taper */}
        <rect x="41.6" y="136.4" width="17.4" height="5" rx="2.5" fill={url("hand")} />
        <rect x="40.8" y="141.6" width="19.6" height="5.2" rx="2.6" fill={url("hand")} />
        <rect x="41.2" y="147" width="18.6" height="5" rx="2.5" fill={url("hand")} />
        <rect x="41.8" y="152.2" width="15.6" height="4.6" rx="2.3" fill={C.skinDk} />
        <path d="M42 141.4 H58.4 M41.4 146.8 H59 M42 152 H58" stroke={C.skinDeep} strokeWidth="0.7" opacity="0.8" />
        <path d="M44 137.4 H56 M43.4 142.6 H57 M43.6 148 H56" stroke={C.skinWarm} strokeWidth="0.7" opacity="0.8" />
        {/* thumb over the front of the grip */}
        <path d="M38 140 C40 134 46 131 54 131.6 C57 132 57.6 134.4 55.6 136 C50 136.4 44 138 40 142 Z" fill={C.skin} />
        <path d="M41 136 C44 133.4 49 132.4 53 132.6" stroke={C.skinHi} strokeWidth="0.9" fill="none" />
        {/* sleeve cuff over the wrist */}
        <path d="M31 160 C42 158 54 161 63 166 L62 171 C52 167 42 165 31 165.6 Z" fill={C.umberDk} />
        <path d="M31 160 C42 158 54 161 63 166" fill="none" stroke={C.amber} strokeWidth="0.9" strokeDasharray="2 1.6" />
        {/* candlelight on the knuckles */}
        <path d="M44 136 C48 134.6 52 134.6 55 135.4" stroke={C.amberHi} strokeWidth="0.8" fill="none" opacity="0.6" />
      </g>
    </svg>
  );
}

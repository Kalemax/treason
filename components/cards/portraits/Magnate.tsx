import { useId } from "react";

// Magnate, Master of the Treasury. A merchant-prince in plum velvet and gold, before a vault arch.
// Drawn to the contract in ./README.md: 200x250 canvas, key light upper left, gold rim light right.

/** Points along the chain of office (a quadratic curve), with the tangent angle for each link. */
function chainLinks(n: number) {
  const p0 = [54, 135];
  const c = [100, 184];
  const p2 = [146, 135];
  const out: { x: number; y: number; a: number; i: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1];
    const dx = 2 * u * (c[0] - p0[0]) + 2 * t * (p2[0] - c[0]);
    const dy = 2 * u * (c[1] - p0[1]) + 2 * t * (p2[1] - c[1]);
    // Rounded so the server and the browser print the same attribute (their trig can differ in
    // the last digit, which React reports as a hydration mismatch).
    const r = (v: number) => Math.round(v * 1000) / 1000;
    out.push({ x: r(x), y: r(y), a: r((Math.atan2(dy, dx) * 180) / Math.PI), i });
  }
  return out;
}

const LINKS = chainLinks(16);

export function MagnatePortrait() {
  const id = useId();
  const u = (s: string) => `${id}-${s}`;
  const url = (s: string) => `url(#${u(s)})`;

  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c1820" />
          <stop offset="1" stopColor="#141117" />
        </linearGradient>
        <radialGradient id={u("vault")} cx="100" cy="92" r="96" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#7a5220" />
          <stop offset="0.45" stopColor="#3d2a17" />
          <stop offset="1" stopColor="#1d1510" />
        </radialGradient>
        <radialGradient id={u("halo")} cx="100" cy="74" r="70" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e8b84a" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#e8b84a" stopOpacity="0.18" />
          <stop offset="1" stopColor="#e8b84a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("vignette")} cx="100" cy="100" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.55" stopColor="#0a070c" stopOpacity="0" />
          <stop offset="1" stopColor="#0a070c" stopOpacity="0.75" />
        </radialGradient>
        <linearGradient id={u("skin")} x1="68" y1="0" x2="132" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8e5838" />
          <stop offset="0.55" stopColor="#76452a" />
          <stop offset="1" stopColor="#5a321e" />
        </linearGradient>
        <linearGradient id={u("neck")} x1="80" y1="0" x2="120" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5e3520" />
          <stop offset="1" stopColor="#3c2013" />
        </linearGradient>
        <linearGradient id={u("robe")} x1="0" y1="120" x2="200" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#7a45a6" />
          <stop offset="0.45" stopColor="#5b2a86" />
          <stop offset="1" stopColor="#331550" />
        </linearGradient>
        <linearGradient id={u("cap")} x1="60" y1="20" x2="146" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8853b4" />
          <stop offset="0.5" stopColor="#55247f" />
          <stop offset="1" stopColor="#2c1146" />
        </linearGradient>
        <linearGradient id={u("gold")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6d887" />
          <stop offset="0.5" stopColor="#d4a03a" />
          <stop offset="1" stopColor="#8a5f1c" />
        </linearGradient>
        <linearGradient id={u("brocade")} x1="40" y1="130" x2="160" y2="190" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#d9a845" />
          <stop offset="0.5" stopColor="#a87828" />
          <stop offset="1" stopColor="#6a4614" />
        </linearGradient>
        <linearGradient id={u("beard")} x1="70" y1="0" x2="130" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#cbc4b8" />
          <stop offset="0.5" stopColor="#b5ada2" />
          <stop offset="1" stopColor="#857d74" />
        </linearGradient>
        <radialGradient id={u("coin")} cx="37" cy="112" r="12" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff0b8" />
          <stop offset="0.5" stopColor="#e8b84a" />
          <stop offset="1" stopColor="#9a6a1e" />
        </radialGradient>
        <clipPath id={u("eyeL")}>
          <path d="M79 77.5 Q87 72.6 95.5 77 Q87 81.4 79 77.5 Z" />
        </clipPath>
        <clipPath id={u("eyeR")}>
          <path d="M104.5 77 Q113 72.4 121 77.3 Q113 81.2 104.5 77 Z" />
        </clipPath>
      </defs>

      {/* background: vault wall, arch, shelves of coin, strongbox */}
      <g>
        <rect width="200" height="250" fill={url("wall")} />
        <path d="M24 250 V86 A76 76 0 0 1 176 86 V250 Z" fill="#2a2330" />
        <path d="M34 250 V88 A66 66 0 0 1 166 88 V250 Z" fill={url("vault")} />
        {/* voussoir joints */}
        <g stroke="#15111a" strokeWidth="1.2" opacity="0.8">
          <path d="M24 92 H34 M27 62 L36 67 M40 36 L47 44 M62 17 L66 27 M100 10 V22 M138 17 L134 27 M160 36 L153 44 M173 62 L164 67 M176 92 H166" />
        </g>
        <path d="M34 88 A66 66 0 0 1 166 88" fill="none" stroke="#e8b84a" strokeOpacity="0.18" strokeWidth="1.2" />
        {/* shelves with coin stacks */}
        <g fill="#5a3c1a">
          <rect x="34" y="104" width="30" height="3" fill="#2a1d12" />
          <rect x="38" y="94" width="8" height="10" rx="1" />
          <rect x="47" y="90" width="8" height="14" rx="1" />
          <rect x="56" y="97" width="7" height="7" rx="1" />
          <rect x="136" y="98" width="30" height="3" fill="#2a1d12" />
          <rect x="140" y="88" width="8" height="10" rx="1" />
          <rect x="149" y="92" width="8" height="6" rx="1" />
        </g>
        <g fill="#8a6228" opacity="0.7">
          <rect x="38" y="94" width="3" height="10" />
          <rect x="47" y="90" width="3" height="14" />
          <rect x="140" y="88" width="3" height="10" />
        </g>
        {/* strongbox behind the right shoulder */}
        <rect x="146" y="112" width="40" height="30" rx="2" fill="#2e2016" />
        <rect x="146" y="112" width="40" height="7" rx="2" fill="#3e2c1c" />
        <rect x="163" y="121" width="6" height="7" rx="1" fill="#7a5a24" />
        <rect x="146" y="112" width="3" height="30" fill="#6a4c20" opacity="0.6" />
        <circle cx="100" cy="74" r="70" fill={url("halo")} />
      </g>

      {/* neck */}
      <path d="M82 100 L79 136 H121 L118 100 Z" fill={url("neck")} />

      {/* body: robe, doublet, brocade collar */}
      <g>
        <path
          d="M-2 250 V150 C12 138 38 129 66 125 C74 124 82 124 88 126 H112 C118 124 128 124 136 126 C164 131 190 140 202 150 V250 Z"
          fill={url("robe")}
        />
        {/* robe folds */}
        <path d="M30 150 C26 175 24 205 26 250 L18 250 C18 210 20 175 30 150 Z" fill="#3a1858" opacity="0.7" />
        <path d="M168 150 C172 180 174 210 172 250 L184 250 C184 210 180 175 168 150 Z" fill="#26103c" opacity="0.8" />
        <path d="M6 150 C20 139 40 131 62 127 C46 133 30 141 18 152 Z" fill="#9a6ac4" opacity="0.45" />
        {/* doublet in the V */}
        <path d="M86 126 H114 L106 170 H94 Z" fill="#2a1338" />
        <circle cx="100" cy="140" r="1.6" fill="#e8b84a" />
        <circle cx="100" cy="150" r="1.6" fill="#c9962e" />
        {/* brocade collar, left lapel lit, right in shadow */}
        <path d="M86 125 C74 127 56 131 42 138 C56 158 78 176 98 192 L100 168 C94 154 89 140 86 125 Z" fill={url("brocade")} />
        <path d="M114 125 C126 127 144 131 158 138 C144 158 122 176 102 192 L100 168 C106 154 111 140 114 125 Z" fill="#6e4a16" />
        <path d="M114 125 C126 127 144 131 158 138 C150 150 140 160 130 168 C136 156 140 144 140 134 C132 130 122 127 114 125 Z" fill="#8a5f1e" opacity="0.6" />
        {/* embroidery */}
        <g fill="none" stroke="#f3d27a" strokeWidth="0.8" opacity="0.75">
          <path d="M48 139 C60 136 72 133 84 131" />
          <path d="M84 131 C86 146 92 162 98 178" />
          <path d="M56 146 q3 -4 6 0 q3 4 6 0 M64 156 q3 -4 6 0 q3 4 6 0 M74 166 q3 -4 6 0" />
        </g>
        <g fill="none" stroke="#c9962e" strokeWidth="0.8" opacity="0.6">
          <path d="M152 139 C140 136 128 133 116 131" />
          <path d="M116 131 C114 146 108 162 102 178" />
          <path d="M132 146 q3 -4 6 0 q3 4 6 0 M124 156 q3 -4 6 0 q3 4 6 0" />
        </g>
      </g>

      {/* chain of office and medallion */}
      <g>
        {LINKS.map((l) => (
          <g key={l.i} transform={`translate(${l.x} ${l.y}) rotate(${l.a + (l.i % 2 ? 90 : 0)})`}>
            <ellipse rx={l.i % 2 ? 2.4 : 3.6} ry={l.i % 2 ? 1.6 : 2.4} fill="#3a2508" />
            <ellipse rx={l.i % 2 ? 1.9 : 3} ry={l.i % 2 ? 1.1 : 1.8} fill={l.x < 100 ? "#f0c45a" : "#c48f2e"} />
            <ellipse cx="-0.6" cy="-0.5" rx="1" ry="0.6" fill="#fff3c4" opacity={l.x < 100 ? 0.9 : 0.4} />
          </g>
        ))}
        <circle cx="100" cy="166" r="9.5" fill="#3a2508" />
        <circle cx="100" cy="166" r="8.5" fill={url("gold")} />
        <circle cx="100" cy="166" r="5.6" fill="#a8761f" />
        <path d="M100 161.5 L103.6 166 L100 170.5 L96.4 166 Z" fill="#7a1f3a" />
        <path d="M100 161.5 L103.6 166 L100 166 Z" fill="#c4405e" />
        <circle cx="96" cy="162" r="1.4" fill="#fff6d0" />
      </g>

      {/* ears and the grey hair under the cap */}
      <g>
        <path d="M72 73 C66 69 61 73 62 81 C63 89 67 94 73 92 Z" fill="#82502f" />
        <path d="M70 77 C66 76 65 80 66 84 C67 88 69 89 71 88 Z" fill="#5a321e" />
        <path d="M128 73 C134 69 139 73 138 81 C137 89 133 94 127 92 Z" fill="#4e2b19" />
        <path d="M138 79 C138 86 135 91 131 92" fill="none" stroke="#e8b84a" strokeWidth="1" strokeLinecap="round" />
        {/* close-cropped grey hair at the temples, running into the beard */}
        <path d="M66.5 55 C65 63 65.5 71 68 79 L73.5 79 C72.5 72 72.5 64 74.5 57 Z" fill="#8f877d" />
        <path d="M67.5 58 C66.8 64 67 70 68.6 76 L70.6 76 C69.8 70 69.6 64 70.4 58.5 Z" fill="#a8a096" opacity="0.6" />
        <path d="M133.5 55 C135 63 134.5 71 132 79 L126.5 79 C127.5 72 127.5 64 125.5 57 Z" fill="#5f5850" />
        <path d="M134 60 C134.6 67 134 73 132 79" stroke="#e8b84a" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.8" />
      </g>

      {/* head: skull and face planes */}
      <g>
        <path
          d="M70 58 C69 66 68 74 69 82 C70 92 73 100 78 106 C84 112 92 116 100 116 C108 116 116 112 122 106 C127 100 130 92 131 82 C132 74 131 66 130 58 C126 46 114 40 100 40 C86 40 74 46 70 58 Z"
          fill={url("skin")}
        />
        {/* shadow side */}
        <path
          d="M117 44 C126 49 131 58 131 72 C132 90 127 102 118 110 C112 115 106 116 102 116 C110 106 116 94 118 82 C120 70 121 56 117 44 Z"
          fill="#4a2816"
          opacity="0.75"
        />
        {/* brow ridge and eye sockets */}
        <path d="M76 71 C82 68 92 68 97 72 C92 74 82 74 76 71 Z" fill="#5a321e" opacity="0.55" />
        <path d="M103 72 C108 68 118 68 124 71 C118 74 108 74 103 72 Z" fill="#3e2213" opacity="0.6" />
        <path d="M79 81 C84 84 91 84 95 81 C91 86 84 86 79 81 Z" fill="#5a321e" opacity="0.5" />
        <path d="M105 81 C109 84 116 84 121 81 C116 86 109 86 105 81 Z" fill="#3e2213" opacity="0.5" />
        {/* highlights: forehead and near cheekbone */}
        <ellipse cx="88" cy="58" rx="13" ry="5" fill="#b07a52" opacity="0.6" />
        <ellipse cx="80" cy="89" rx="6" ry="4.5" fill="#a86f48" opacity="0.6" />
        {/* age: forehead lines and the hollow under the near cheekbone */}
        <path d="M84 62.4 Q94 60.6 104 62 Q94 61.6 84 63.2 Z" fill="#4a2816" opacity="0.5" />
        <path d="M88 65.4 Q96 64 104 65 Q96 64.8 88 66 Z" fill="#4a2816" opacity="0.4" />
        <path d="M77 93 C80 96 84 97 87 96.5 C84 98.5 80 98 77 93 Z" fill="#5a321e" opacity="0.45" />
        {/* cast shadow of the cap on the brow */}
        <path d="M70 56 C80 50 120 50 130 56 L130 61 C120 56 80 56 70 61 Z" fill="#2e180e" opacity="0.45" />
      </g>

      {/* eyes: heavy-lidded, self-satisfied */}
      <g>
        <path d="M79 77.5 Q87 72.6 95.5 77 Q87 81.4 79 77.5 Z" fill="#e4d8c4" />
        <path d="M104.5 77 Q113 72.4 121 77.3 Q113 81.2 104.5 77 Z" fill="#c4b6a2" />
        <g clipPath={url("eyeL")}>
          <circle cx="88" cy="77.4" r="3.5" fill="#1e100a" />
          <circle cx="88" cy="77.4" r="2.7" fill="#5a3418" />
          <circle cx="88" cy="77.4" r="1.4" fill="#0d0705" />
          <path d="M78 72 H97 V76.2 Q87 73.8 78 77 Z" fill="#2a160c" opacity="0.5" />
        </g>
        <g clipPath={url("eyeR")}>
          <circle cx="112.5" cy="77.4" r="3.5" fill="#1e100a" />
          <circle cx="112.5" cy="77.4" r="2.7" fill="#4a2a14" />
          <circle cx="112.5" cy="77.4" r="1.4" fill="#0d0705" />
          <path d="M104 72 H122 V76.2 Q113 73.6 104 77 Z" fill="#2a160c" opacity="0.5" />
        </g>
        <circle cx="86.8" cy="76.2" r="0.8" fill="#fff8ec" />
        <circle cx="111.3" cy="76.2" r="0.7" fill="#f4ead8" />
        {/* heavy upper lids */}
        <path d="M78.2 77.6 Q87 70.6 96.2 77 Q87 73.6 78.2 77.6 Z" fill="#2c170c" />
        <path d="M103.8 77 Q113 70.4 121.8 77.4 Q113 73.4 103.8 77 Z" fill="#24120a" />
        <path d="M78 75.5 Q87 68.5 97 75 Q87 71.5 78 75.5 Z" fill="#6a3c22" />
        <path d="M103 75 Q113 68.3 122 75.4 Q113 71.4 103 75 Z" fill="#4a2816" />
        {/* brows: right one cocked */}
        <path d="M77 70.6 Q84 64.6 96.5 67.4 Q97 69.4 95.5 69.6 Q86 67.6 77 70.6 Z" fill="#d6cfc4" />
        <path d="M103.5 67.2 Q115 62 124 68 Q114 65.2 104.5 69.4 Q103 69 103.5 67.2 Z" fill="#a39b90" />
      </g>

      {/* nose */}
      <g>
        <path d="M103 74 C105 83 108 90 110 94 C107 97.5 104 98 101 97 C104 92 104.5 83 103 74 Z" fill="#4a2816" opacity="0.8" />
        <ellipse cx="101" cy="98.6" rx="7.5" ry="2.2" fill="#3e2213" opacity="0.6" />
        <path d="M92 96.5 C91 93 93 90.5 96 91 C94.5 93 94.5 95.5 96 97.4 C94.5 97.8 93 97.6 92 96.5 Z" fill="#6a3c22" opacity="0.6" />
        <ellipse cx="98.8" cy="83" rx="1.3" ry="6" fill="#b07a52" opacity="0.6" />
        <ellipse cx="99.5" cy="93" rx="3.2" ry="2.4" fill="#8e5838" />
        <ellipse cx="98.4" cy="92.2" rx="1.4" ry="0.9" fill="#b98258" opacity="0.8" />
      </g>

      {/* beard, mustache, mouth */}
      <g>
        <path
          d="M71.6 70 C68.6 80 68.6 90 70 101 C71 104 73 107 75 109 C82 120 91 125 100 125 C109 125 118 120 125 109 C130.4 100 131.6 82 128.6 70 C127.6 76 127 82 127 84 C127 86 126 88 122 94 C118 99 115 101 112 103 C109 110 105 112.5 100 112.5 C95 112.5 91 110 88 103 C85 101 82 99 78 94 C74 88 73 80 72.6 72 Z"
          fill={url("beard")}
        />
        {/* shadow plane: far side and under the chin */}
        <path d="M117 98 C123 90 126.6 82 128.4 71 C131 78 131.6 90 130.4 100 C129 104 127 107 125 109 C118 120 109 125 100 125 C108 117 114 108 117 98 Z" fill="#5a534c" opacity="0.75" />
        <path d="M80 114 C88 121 95 123.5 100 123.5 C106 123.5 113 121 119 115 C113 122 106 125 100 125 C92 125 85 121 80 114 Z" fill="#6a625a" opacity="0.6" />
        {/* soft edge where beard meets cheek */}
        <path d="M73 70 C73 80 74 88 78 94 C82 99 85 101 88 103 C84 101.5 80.5 99 77.6 95.6 C74.6 91 73.4 84 73 76 Z" fill="#6e5a48" opacity="0.6" />
        <path d="M127 70 C127 80 126 88 122 94 C118 99 115 101 112 103 C115.5 101 119 98.5 121.4 95 C124.8 90 126.4 82 127 74 Z" fill="#3e2c20" opacity="0.6" />
        {/* lit plane on the near jaw */}
        <path d="M72 88 C72.6 97 75.6 104 80.6 110 C86 116 91 119 96 120 C88 114 83 106 80 99 C77.6 94 76 90 75 86 Z" fill="#efe9de" opacity="0.5" />
        <g stroke="#8f877e" strokeWidth="0.6" fill="none" opacity="0.6">
          <path d="M77 92 q2 7 7 12 M82 106 q4 6 9 9 M92 115 q4 3 8 4 M118 104 q-3 6 -9 10 M122 92 q-1 6 -4 10" />
        </g>
        {/* lower lip and parting, a small smirk to the right */}
        <path d="M91 106 Q100 112.5 110 105.5 Q100 108.4 91 106 Z" fill="#7a4030" />
        <ellipse cx="97" cy="108.6" rx="3" ry="0.8" fill="#b0705a" />
        <path d="M89.5 105.6 Q100 108 111.5 104.6 Q100 106.8 89.5 105.6 Z" fill="#2a120a" />
        {/* mustache */}
        <path
          d="M100 98.6 C94 97.6 89 100 85.6 105 C85 107.2 87.2 107.3 89 106 C92 104 96 103 100 103.4 C104 103 108 103.8 111.4 105.4 C113.4 106.6 115.4 106.4 114.6 104.2 C111 99.6 105.6 97.6 100 98.6 Z"
          fill="#c9c1b5"
        />
        <path d="M106 99.2 C110 100.4 112.8 102 114.6 104.2 C115.4 106.4 113.4 106.6 111.4 105.4 C109.6 104.4 107.6 103.8 105.6 103.4 C106.6 102 106.8 100.6 106 99.2 Z" fill="#7a736b" />
        <path d="M100 102.8 C104 102.6 108 103.6 111.4 105.4" stroke="#6a635b" strokeWidth="0.7" fill="none" opacity="0.7" />
        <path d="M88 102.6 C91 100.2 95 99.4 99 99.6" stroke="#f2ece2" strokeWidth="1" fill="none" strokeLinecap="round" />
      </g>

      {/* velvet cap with jewelled brooch */}
      <g>
        {/* rolled velvet band resting on the skull, dipping at the temples */}
        <path d="M66 58 C72 48 86 44 100 44 C114 44 128 48 134 58 C126 52.5 114 50 100 50 C86 50 74 52.5 66 58 Z" fill="#33144f" />
        <path d="M70 54 C80 49 90 47.5 100 47.5" stroke="#6a3a94" strokeWidth="1" fill="none" opacity="0.8" />
        {/* soft puffed crown, overhanging and tilted to the right */}
        <path
          d="M62 52 C51 45 52 30 66 22 C82 13 116 12 134 19 C152 26 154 44 140 53 C130 48 116 45.5 100 45.5 C85 45.5 72 47.5 62 52 Z"
          fill={url("cap")}
        />
        {/* gathers radiating toward the band */}
        <path d="M70 47 C70 38 76 28 86 22 C80 30 76 38 76 46 Z" fill="#3a1858" opacity="0.5" />
        <path d="M96 45 C94 36 96 26 102 17 C100 27 101 36 103 45 Z" fill="#2e1248" opacity="0.5" />
        <path d="M122 47 C124 38 124 28 120 18 C127 26 130 37 129 49 Z" fill="#22093a" opacity="0.55" />
        {/* velvet sheen upper left, deep shadow on the right */}
        <path d="M58 40 C58 30 70 21 86 18 C74 24 66 31 64 42 Z" fill="#b48ad6" opacity="0.6" />
        <path d="M82 20 C92 16 104 15.5 112 16.5 C104 18 94 19 86 22 Z" fill="#a679cc" opacity="0.5" />
        <path d="M136 22 C147 29 150 41 141 52 C138 46 134 45 130 48 C136 40 138 30 136 22 Z" fill="#1c0830" opacity="0.7" />
        {/* shadow of the crown's overhang on the band */}
        <path d="M66 54 C74 49 86 46.5 100 46.5 C114 46.5 126 49 134 54 C126 50 114 48 100 48 C86 48 74 50 66 54 Z" fill="#12051e" opacity="0.6" />
        <path d="M134 19 C152 26 154 44 140 53" fill="none" stroke="#e8b84a" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M133 54 C134 56 134.5 57 134 58" fill="none" stroke="#e8b84a" strokeWidth="1" strokeLinecap="round" />
        {/* jewelled brooch pinned at the front left of the crown */}
        <ellipse cx="79" cy="40" rx="6.2" ry="6.6" fill="#3a2508" />
        <ellipse cx="79" cy="40" rx="5.4" ry="5.8" fill={url("gold")} />
        <ellipse cx="79" cy="40" rx="3.1" ry="3.4" fill="#8a1a34" />
        <path d="M76.6 38.6 Q78 36.8 80 37" stroke="#ff9fb0" strokeWidth="1" fill="none" strokeLinecap="round" />
        <g fill="#efe6d2">
          <circle cx="79" cy="32.6" r="1.3" />
          <circle cx="85.6" cy="37.4" r="1.2" />
          <circle cx="72.4" cy="37.4" r="1.2" />
          <circle cx="79" cy="47.2" r="1.1" />
        </g>
      </g>

      {/* hand turning a coin */}
      <g>
        {/* sleeve rising from the lower left, gold cuff at the wrist */}
        <path d="M-2 250 V196 C6 182 14 170 22 162 L58 162 C56 182 50 212 48 250 Z" fill="#4a2270" />
        <path d="M-2 196 C6 182 14 170 22 162 L30 162 C22 176 14 192 8 210 Z" fill="#7a45a6" opacity="0.7" />
        <path d="M58 162 C56 182 50 212 48 250 L40 250 C44 214 48 184 50 162 Z" fill="#26103c" opacity="0.8" />
        <path d="M21 158 C32 155 46 155 59 158 L58 168 C46 165 32 165 19 168 Z" fill={url("gold")} />
        <path d="M21 158 C32 155 46 155 59 158" stroke="#fff0b8" strokeWidth="0.8" fill="none" opacity="0.8" />
        {/* coin held up between thumb and forefinger */}
        <circle cx="40" cy="115" r="10" fill="#6a4614" />
        <circle cx="40" cy="115" r="9.2" fill={url("coin")} />
        <circle cx="40" cy="115" r="6.4" fill="none" stroke="#9a6a1e" strokeWidth="0.8" />
        <path d="M37 112.5 L40 110 L43 112.5 V117.5 H37 Z" fill="#b88426" />
        <path d="M33.6 110 A8 8 0 0 1 39 107" stroke="#fff6d4" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        {/* back of the hand, then curled fingers stacked bottom to top */}
        <path d="M24 134 C24 128 28 124 34 124 L44 125 L46 160 L26 160 C23 152 23 142 24 134 Z" fill="#6e4128" />
        <path d="M30 151 H47 C51 151 52.4 154 51.6 156 C51 158.4 49 159 46 159 H30 Z" fill="#6a3d24" />
        <path d="M30 144 H50 C54 144 55.4 147.5 54.6 149.6 C54 152 52 152.4 49 152.4 H30 Z" fill="#7a482b" />
        <path d="M30 137 H51 C55 137 56.6 140.5 55.8 142.6 C55.2 145 53 145.4 50 145.4 H30 Z" fill="#84502f" />
        <path d="M30 130 H50 C54 130 55.8 133.4 55 135.6 C54.4 138 52.4 138.4 49 138.4 H30 Z" fill="#8e5838" />
        {/* lit tops of the fingers */}
        <path d="M32 131 H49 C52 131 53.6 132.4 54 133.6 C50 132.6 40 132.6 32 133 Z" fill="#b07a52" opacity="0.8" />
        <path d="M32 138 H50 C53 138 54.6 139.4 55 140.6 C51 139.6 41 139.6 32 140 Z" fill="#a46c46" opacity="0.7" />
        <path d="M32 145 H49 C52 145 53.6 146.4 54 147.6 C50 146.6 41 146.6 32 147 Z" fill="#9a6440" opacity="0.6" />
        {/* knuckle creases */}
        <path d="M45 131.5 v5 M46 138.5 v5 M45 145.5 v5 M43 152.5 v4.5" stroke="#4a2816" strokeWidth="0.7" opacity="0.7" />
        {/* thumb across the top, pad pressed under the coin */}
        <path d="M24 136 C24 130 28 126 34 125 C38 124.4 42 123.6 45 123.4 C48 123.4 49 125.6 47.6 127 C44 128.8 38 130 33 132.4 C30 134 27 136 24 138 Z" fill="#9a6440" />
        <path d="M42 123.8 C45 123.2 48 123.6 48.2 125.4 C46.4 125.6 44 125.2 42 124.6 Z" fill="#c49070" opacity="0.8" />
        {/* rings */}
        <rect x="38" y="137.2" width="2.6" height="8" rx="0.8" fill="#e8b84a" />
        <rect x="38" y="144.2" width="2.6" height="8" rx="0.8" fill="#c9962e" />
        <ellipse cx="39.3" cy="140.6" rx="1.7" ry="1.9" fill="#2f8a6a" />
        <circle cx="38.8" cy="140" r="0.5" fill="#bff0dc" />
        {/* rim light on the knuckles */}
        <path d="M55 135.6 M55.8 142.6 M54.6 149.6" stroke="#e8b84a" strokeWidth="1" />
        <path d="M54.4 132 C55.6 133.4 55.6 135 55 136 M55.4 139 C56.6 140.4 56.6 142 56 143 M54.4 146 C55.6 147.4 55.4 149 54.8 150" stroke="#e8b84a" strokeWidth="0.9" fill="none" strokeLinecap="round" />
      </g>

      {/* rim light on head and shoulder, then vignette */}
      <g fill="none" stroke="#e8b84a" strokeLinecap="round">
        <path d="M131 70 C132.6 84 131 98 126 108" strokeWidth="1" opacity="0.85" />
        <path d="M136 126 C164 131 190 140 202 150" strokeWidth="1.4" opacity="0.85" />
      </g>
      <rect width="200" height="250" fill={url("vignette")} />
    </svg>
  );
}

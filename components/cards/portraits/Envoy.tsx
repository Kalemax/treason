import { useId } from "react";

/**
 * Envoy, Voice of the Crown: a diplomat in an emerald silk robe, hair in a high bun with gold pins
 * and a jade ornament, holding a sealed scroll. Palace window and banners behind her.
 * Contract and house style: ./README.md.
 */
export function EnvoyPortrait() {
  const id = useId();
  const u = (n: string) => `${id}-${n}`;
  const url = (n: string) => `url(#${u(n)})`;

  return (
    <svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={u("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#252b23" />
          <stop offset="1" stopColor="#151a15" />
        </linearGradient>
        <linearGradient id={u("pane")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d8752" />
          <stop offset="0.45" stopColor="#4c5737" />
          <stop offset="1" stopColor="#242c20" />
        </linearGradient>
        <radialGradient id={u("glow")} cx="100" cy="70" r="72" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#b8e05a" stopOpacity="0.42" />
          <stop offset="0.55" stopColor="#b8e05a" stopOpacity="0.12" />
          <stop offset="1" stopColor="#b8e05a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={u("col")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#141813" />
          <stop offset="0.6" stopColor="#30382c" />
          <stop offset="1" stopColor="#1b2019" />
        </linearGradient>
        <radialGradient id={u("vig")} cx="100" cy="95" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </radialGradient>
        <linearGradient id={u("skin")} x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0.15" stopColor="#e2b07c" />
          <stop offset="0.6" stopColor="#cf9763" />
          <stop offset="1" stopColor="#a86f45" />
        </linearGradient>
        <linearGradient id={u("neck")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c48a58" />
          <stop offset="1" stopColor="#94603a" />
        </linearGradient>
        <linearGradient id={u("hair")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3d2519" />
          <stop offset="1" stopColor="#180d09" />
        </linearGradient>
        <linearGradient id={u("robe")} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#44813a" />
          <stop offset="0.5" stopColor="#2f5a2a" />
          <stop offset="1" stopColor="#1c3a1a" />
        </linearGradient>
        <linearGradient id={u("scroll")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4e6c4" />
          <stop offset="0.55" stopColor="#dcc697" />
          <stop offset="1" stopColor="#a88d5e" />
        </linearGradient>
        <radialGradient id={u("seal")} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#d9443a" />
          <stop offset="1" stopColor="#7a1414" />
        </radialGradient>
        <radialGradient id={u("blush")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#c8604a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#c8604a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("lite")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f8d8a8" stopOpacity="0.7" />
          <stop offset="1" stopColor="#f8d8a8" stopOpacity="0" />
        </radialGradient>
        <clipPath id={u("eyeL")}>
          <path d="M79 77 C82 73.4 90 72.8 94.5 76.4 C90.5 79.6 83 80.2 79 77 Z" />
        </clipPath>
        <clipPath id={u("eyeR")}>
          <path d="M121 76.4 C118 72.8 110 72.6 105.5 76.2 C109.5 79.4 117 79.8 121 76.4 Z" />
        </clipPath>
      </defs>

      {/* Background: palace hall, arched window, columns, banners */}
      <g>
        <rect width="200" height="250" fill={url("wall")} />
        <path d="M52 250 L52 62 C52 26 74 4 100 4 C126 4 148 26 148 62 L148 250 Z" fill="#2c3428" />
        <path d="M60 250 L60 64 C60 34 78 13 100 13 C122 13 140 34 140 64 L140 250 Z" fill={url("pane")} />
        <path d="M60 64 C60 34 78 13 100 13 L100 250 L60 250 Z" fill="#c9d98a" opacity="0.08" />
        <rect x="60" y="62" width="80" height="3" fill="#232b20" />
        <rect x="60" y="112" width="80" height="3" fill="#232b20" />
        <rect x="98.5" y="13" width="3" height="237" fill="#232b20" />
        <rect width="200" height="250" fill={url("glow")} />
        {/* columns */}
        <rect x="-2" y="0" width="26" height="250" fill={url("col")} />
        <rect x="-2" y="26" width="30" height="6" fill="#363f31" />
        <rect x="-2" y="32" width="28" height="2" fill="#11150f" />
        <rect x="176" y="0" width="26" height="250" fill={url("col")} />
        <rect x="172" y="26" width="30" height="6" fill="#2b3327" />
        <rect x="174" y="32" width="28" height="2" fill="#0f130e" />
        {/* banners */}
        <path d="M29 0 H49 V104 L39 94 L29 104 Z" fill="#33452a" />
        <path d="M43 0 H49 V104 L43 98 Z" fill="#202d1b" />
        <path d="M31 0 H47 V3 H31 Z M31 3 H32.5 V100 L31 101.5 Z M45.5 3 H47 V101.5 L45.5 100 Z" fill="#8c9e4c" opacity="0.6" />
        <path d="M39 42 L44 50 L39 58 L34 50 Z" fill="#8c9e4c" opacity="0.55" />
        <path d="M151 0 H171 V104 L161 94 L151 104 Z" fill="#2a3a23" />
        <path d="M165 0 H171 V104 L165 98 Z" fill="#192417" />
        <path d="M153 0 H169 V3 H153 Z M153 3 H154.5 V100 L153 101.5 Z M167.5 3 H169 V101.5 L167.5 100 Z" fill="#7a8a42" opacity="0.5" />
        <path d="M161 42 L166 50 L161 58 L156 50 Z" fill="#7a8a42" opacity="0.45" />
        <rect width="200" height="250" fill={url("vig")} />
      </g>

      {/* Hair, back mass and bun (behind the head) */}
      <g>
        <path d="M76 28 L131 13 L132.5 16 L77 31 Z" fill="#d6a640" />
        <path d="M70 14 L126 30 L125 33 L69 17 Z" fill="#b98a2c" />
        <circle cx="70" cy="15.5" r="2.6" fill="#f0c860" />
        <circle cx="132" cy="14.5" r="2.6" fill="#f0c860" />
        <ellipse cx="100" cy="24" rx="20" ry="14" fill={url("hair")} />
        <path d="M84 20 C88 12 100 9 110 12 C102 12 92 15 86 22 Z" fill="#6a4330" />
        <path d="M88 30 C92 22 104 18 116 22 C106 22 96 26 90 32 Z" fill="#53331f" />
        <path d="M112 12 C118 15 121 21 120 28 C118.6 22 116 17 111 13.6 Z" fill="#b8e05a" opacity="0.7" />
        <path d="M64 96 C57 80 57 58 65 44 C73 31 86 26 100 26 C114 26 127 31 135 44 C143 58 143 80 136 96 C134 86 132 76 128 70 L72 70 C68 76 66 86 64 96 Z" fill={url("hair")} />
        <path d="M136 46 C142 58 143 78 137 95 C140 80 140 62 135.4 48.4 Z" fill="#b8e05a" opacity="0.8" />
        <path d="M60 70 C61 58 66 48 74 41 C68 50 64 60 62.6 72 Z" fill="#7a4d34" opacity="0.8" />
      </g>

      {/* Neck, collar and robe */}
      <g>
        <path d="M87 104 C89 118 88 132 85 146 L115 146 C112 132 111 118 113 104 Z" fill={url("neck")} />
        <path d="M86 108 C93 120 107 121 114 109 L114 127 C104 131 94 129 87 123 Z" fill="#7d4f2f" opacity="0.65" />
        <path d="M108 120 C110 128 111 136 112 146 L115 146 C112 134 111 120 113 106 Z" fill="#7d4f2f" opacity="0.5" />
        <path d="M0 198 C6 180 22 168 46 161 C64 156 78 152 86 146 L114 146 C122 152 136 156 154 161 C176 167 194 177 200 188 L200 250 L0 250 Z" fill={url("robe")} />
        <path d="M4 184 C16 172 36 163 66 156 C48 165 28 174 12 190 Z" fill="#5f9a4c" opacity="0.75" />
        <path d="M154 161 C176 167 194 177 200 187 L200 189.6 C192 180 176 169 154 162.6 Z" fill="#b8e05a" opacity="0.9" />
        <path d="M26 250 C30 214 40 190 54 176 C46 194 40 218 38 250 Z" fill="#1d3a1b" opacity="0.7" />
        <path d="M172 250 C168 220 162 200 154 184 C166 198 176 220 182 250 Z" fill="#163015" opacity="0.8" />
        {/* crossover lapel band */}
        <path d="M84 148 L98 148 C96 176 88 214 80 250 L64 250 C72 214 80 178 84 148 Z" fill="#1f4020" />
        <path d="M86 150 C84 180 76 216 68 250" stroke="#b8e05a" strokeWidth="1.1" fill="none" opacity="0.9" />
        <path d="M96 150 C94 180 86 216 78 250" stroke="#b8e05a" strokeWidth="1.1" fill="none" opacity="0.9" />
        <path d="M89 176 l2 3 l-2 3 l-2 -3 Z M87 190 l2 3 l-2 3 l-2 -3 Z" fill="#d8ef8a" />
        {/* standing collar */}
        <path d="M82.5 150 C83.5 141 85.5 133 87.5 127 C95 131.5 105 131.5 112.5 127 C114.5 133 116.5 141 117.5 150 C110 152.5 90 152.5 82.5 150 Z" fill="#2c5528" />
        <path d="M104 130.5 C108 130 110.5 129 112.5 127 C114.5 133 116.5 141 117.5 150 C113 151 110 151.6 106 151.8 Z" fill="#1b3619" />
        <path d="M82.5 150 C83.5 141 85.5 133 87.5 127 L89.5 128 C87.5 135 86 142 85.6 150.6 Z" fill="#62a04e" />
        <path d="M87.5 127.2 C95 131.8 105 131.8 112.5 127.2" stroke="#b8e05a" strokeWidth="1.3" fill="none" />
        <path d="M83 149.6 C90 151.8 110 151.8 117 149.6" stroke="#b8e05a" strokeWidth="1.3" fill="none" />
        <path d="M100 131 L100 151.4" stroke="#14290f" strokeWidth="1" />
        <path d="M86.5 140 C89 137 91 143 93.5 140 C96 137 98 143 100 140 C102 137 104 143 106.5 140 C109 137 111 143 113.5 140" stroke="#c9e87a" strokeWidth="0.9" fill="none" opacity="0.9" />
        <path d="M90.2 134.6 l1.4 1.4 l-1.4 1.4 l-1.4 -1.4 Z M96.6 135.4 l1.4 1.4 l-1.4 1.4 l-1.4 -1.4 Z M103.4 135.4 l1.4 1.4 l-1.4 1.4 l-1.4 -1.4 Z M109.8 134.6 l1.4 1.4 l-1.4 1.4 l-1.4 -1.4 Z" fill="#d8ef8a" opacity="0.85" />
        <path d="M114.5 128.4 C116 134 117.2 141 117.8 149.6 L116.8 149.8 C116 141 115 134 113.6 129 Z" fill="#b8e05a" />
      </g>

      {/* Head: ears, face shape and planes */}
      <g>
        <path d="M70 76 C64 73 61.5 80 62.5 86 C63.5 92 66.5 95.5 70.5 94 Z" fill="#cc935f" />
        <path d="M68 80 C65.5 80 65 85 66.5 89 C67 86 67.5 83 68.5 81 Z" fill="#9a6440" />
        <circle cx="65.5" cy="97" r="1.6" fill="none" stroke="#e8c060" strokeWidth="0.9" />
        <path d="M65.5 98.5 C68 101 68 105 65.5 107 C63 105 63 101 65.5 98.5 Z" fill="#4fa07a" />
        <path d="M64.6 100.5 C64.2 102 64.4 103.4 65 104.4" stroke="#bfe8cf" strokeWidth="0.7" fill="none" />
        <path d="M130 76 C136 73 138.5 80 137.5 86 C136.5 92 133.5 95.5 129.5 94 Z" fill="#94603a" />
        <path d="M68 70 C67 50 82 36 100 36 C118 36 133 50 132 70 C132 86 129 98 122 106 C115 114 107 119 100 119 C93 119 85 114 78 106 C71 98 68 86 68 70 Z" fill={url("skin")} />
        {/* shadow side and jaw */}
        <path d="M132 70 C132 86 129 98 122 106 C115 114 107 119 100 119 C108 115 115 106 118.5 96 C121.5 86 121 74 118 62 C124 60 132 62 132 70 Z" fill="#a0683f" opacity="0.75" />
        <path d="M80 108 C88 116 96 119 100 119 C104 119 110 117 116 112 C110 118 104 120.5 100 120.5 C95 120.5 87 117 80 108 Z" fill="#8e5935" opacity="0.6" />
        <path d="M131.6 78 C131.4 90 128.4 99.6 122 106.4 C126.6 99 129.4 90 130.2 78 Z" fill="#b8e05a" opacity="0.55" />
        {/* warm highlights */}
        <ellipse cx="90" cy="55" rx="16" ry="8" fill={url("lite")} />
        <ellipse cx="81" cy="85" rx="9" ry="5" fill={url("lite")} />
        <path d="M96 79 C96.5 84 96 89 95 92.4 C94.4 90 94.6 85 96 79 Z" fill="#b07848" opacity="0.35" />
        <ellipse cx="82" cy="93" rx="7" ry="4.5" fill={url("blush")} />
        <ellipse cx="117" cy="93" rx="6" ry="4" fill={url("blush")} />
        <ellipse cx="98" cy="114.5" rx="4.5" ry="1.8" fill="#e8b987" opacity="0.45" />
      </g>

      {/* Face: brows, eyes, nose, mouth */}
      <g>
        {/* eye sockets */}
        <path d="M77 74 C82 68.5 91 68.5 96 74 C91 72 83 72 77 74 Z" fill="#a8704a" opacity="0.6" />
        <path d="M104 73.5 C109 67.5 118 67 123 73 C117 71 110 71 104 73.5 Z" fill="#8a5634" opacity="0.7" />
        {/* brows: level on the left, raised on the right */}
        <path d="M76 70.5 C80 66.4 88 65.2 95.5 67 L95 68.8 C88 67.8 81.5 68.6 76 70.5 Z" fill="#2a1710" />
        <path d="M104.5 67.4 C109.5 62.2 117 60.2 124.5 63.6 L123.8 64.8 C117 62.8 110.5 64.4 105.5 69 Z" fill="#2a1710" />
        {/* left eye */}
        <path d="M79 77 C82 73.4 90 72.8 94.5 76.4 C90.5 79.6 83 80.2 79 77 Z" fill="#ece0cf" />
        <g clipPath={url("eyeL")}>
          <circle cx="87.6" cy="76.6" r="3.5" fill="#2c180c" />
          <circle cx="87.6" cy="76.6" r="2.7" fill="#6e4520" />
          <circle cx="87.6" cy="76.6" r="1.3" fill="#120904" />
          <path d="M78 72 L96 72 L96 75.6 C90 73.6 83 74 78 77 Z" fill="#c48a5e" />
        </g>
        <circle cx="86.4" cy="75.6" r="0.8" fill="#fff6e8" />
        <path d="M78.5 77.2 C82 73 90 72.4 95 76.2 L94.4 77 C90 74.4 83 74.8 79.4 77.6 Z" fill="#20110a" />
        <path d="M80.2 76.6 C78.6 75.6 77.2 74.6 76 74.2 C77 75.4 78 76.6 79.2 77.4 Z" fill="#20110a" />
        <path d="M80 77.6 C84 79.8 90 79.6 93.5 77.4 C90 78.8 84 79.2 80 77.6 Z" fill="#5a3320" opacity="0.7" />
        <path d="M80 72.3 C84 70.4 90 70.4 94 72.6" stroke="#8e5a38" strokeWidth="0.7" fill="none" opacity="0.8" />
        {/* right eye */}
        <path d="M121 76.4 C118 72.8 110 72.6 105.5 76.2 C109.5 79.4 117 79.8 121 76.4 Z" fill="#dcccb6" />
        <g clipPath={url("eyeR")}>
          <circle cx="112.6" cy="76.4" r="3.5" fill="#2c180c" />
          <circle cx="112.6" cy="76.4" r="2.7" fill="#5e3a1a" />
          <circle cx="112.6" cy="76.4" r="1.3" fill="#120904" />
          <path d="M104 71 L122 71 L122 75 C116 73.2 110 73.6 104 76.4 Z" fill="#a8704a" />
        </g>
        <circle cx="111.4" cy="75.4" r="0.8" fill="#fff6e8" />
        <path d="M121.5 76.6 C118 72.4 110 72.2 105 76 L105.6 76.8 C110 74 117 74.2 120.6 77 Z" fill="#20110a" />
        <path d="M120 76 C121.6 75 123 74 124.2 73.6 C123.2 74.8 122.2 76 121 76.8 Z" fill="#20110a" />
        <path d="M106.5 77.2 C110 79.4 116 79.4 120 77 C116 78.6 110 78.8 106.5 77.2 Z" fill="#5a3320" opacity="0.7" />
        <path d="M106 71.4 C110 69.4 116 69.4 120.5 71.8" stroke="#7a4a2c" strokeWidth="0.7" fill="none" opacity="0.8" />
        {/* nose */}
        <path d="M102.5 77 C103.5 84 105.5 89 106.5 93.5 C105 95.4 102.5 96 100.5 95.6 C102.5 93.5 103.5 88 102.5 77 Z" fill="#a46a42" opacity="0.8" />
        <path d="M95.5 93.5 C97.5 96 103 96.6 106.5 93.8 C105 97 98 97.4 95.5 93.5 Z" fill="#8a5332" opacity="0.8" />
        <ellipse cx="99.4" cy="86" rx="1" ry="4.2" fill="#f4cf9e" opacity="0.45" />
        <ellipse cx="99.4" cy="92.6" rx="2" ry="1.2" fill="#f2cc9a" opacity="0.7" />
        {/* mouth: closed, a knowing half smile lifting on her left */}
        <path d="M91.5 104.4 C94 102 96.5 101 98.6 102 C99.4 101.6 100.4 101.5 101.4 101.9 C104.5 101 108 100.6 111.8 100.6 C108 104 104.5 105.2 100.5 105.2 C97 105.4 94 105 91.5 104.4 Z" fill="#9c4a3e" />
        <path d="M95 102.6 C96.5 102 97.8 102 98.6 102.4" stroke="#c07060" strokeWidth="0.6" fill="none" />
        <path d="M92.5 104.8 C95.5 108.8 104 108.8 109.5 103.6 C105 105.8 97 106 92.5 104.8 Z" fill="#c4685a" />
        <ellipse cx="100" cy="106.4" rx="3.2" ry="0.9" fill="#e59a86" opacity="0.8" />
        <path d="M91 104.4 C95 105.6 104 105.8 112.2 100.8" stroke="#4a1c16" strokeWidth="0.9" fill="none" strokeLinecap="round" />
        <path d="M111.8 100.2 C113.4 101.2 113.8 103 113 104.4" stroke="#9a6440" strokeWidth="0.8" fill="none" strokeLinecap="round" />
        <path d="M90.6 104 C90.2 104.8 90.4 105.6 91 106" stroke="#a8704a" strokeWidth="0.6" fill="none" />
        <path d="M96 99.5 C98 100.6 102 100.6 104 99.5" stroke="#b07648" strokeWidth="0.7" fill="none" opacity="0.6" />
      </g>

      {/* Front hair: swept-back hairline with volume, highlights, loose tendril */}
      <g>
        <path d="M66 78 C63 60 70 44 84 37 C94 32 108 32 118 36 C131 42 137 58 134 78 C131 66 127 58 120 53 C112 48 104 46.5 99 48 C92 46 84 48 78 54 C72 60 69 68 66 78 Z" fill={url("hair")} />
        <path d="M99 48 C97 42 93 38 88 36 C94 36 99 39 101 44 Z" fill="#1e120c" />
        <path d="M70 66 C73 52 83 42 96 39 C86 44 78 52 73 64 Z" fill="#7a4d34" />
        <path d="M76 52 C82 44 90 40 98 39.5 C90 42.5 84 46 79 52 Z" fill="#a06a48" opacity="0.8" />
        <path d="M104 39 C116 40 126 47 130 60 C125 51 116 44 105 41.5 Z" fill="#4e3020" />
        <path d="M67.5 70 C67 76 68.5 84 71 90 C69.5 82 69.5 76 70 70 Z" fill="#2a1710" />
        <path d="M84 40 C90 36 98 35 104 36.5 C97 37 90 39 85 42 Z" fill="#8a583c" opacity="0.8" />
        <path d="M66 62 C68 50 74 42 82 38 C76 44 71 52 68.5 62 Z" fill="#6a4330" />
        <path d="M66 74 C63.5 82 63 92 65 100 C63 96 61.5 88 63 80 Z" fill="#2c1a12" />
        <path d="M134.2 54 C136.4 62 136.4 70 134.6 77 C134.2 70 133.4 62 132 56 Z" fill="#b8e05a" opacity="0.75" />
        <path d="M119 31.5 C126 34 131 39 134 45 C130 40 125 36.4 118.6 33 Z" fill="#b8e05a" opacity="0.6" />
        {/* jade ornament at the base of the bun */}
        <path d="M108 33.5 L122 29.5" stroke="#d6a640" strokeWidth="1.4" />
        <ellipse cx="115" cy="31" rx="5.2" ry="4" fill="#c99a38" />
        <ellipse cx="115" cy="31" rx="3.8" ry="2.8" fill="#3f9070" />
        <ellipse cx="114" cy="30.2" rx="1.5" ry="0.9" fill="#a8e0c0" />
        <path d="M116 33 C117.8 32.4 118.6 31 118.4 29.6 C119 31.4 118 33.2 116 33.6 Z" fill="#1f5a44" />
      </g>

      {/* Prop: sealed scroll, held by her right hand rising from the sleeve */}
      <g>
        <path d="M141 180 C138 176 133 172 126 168 L145 162 C150 165 155 169 159 174 Z" fill="#b87c4c" />
        <path d="M152 177 C150 172 147 168 142 165 L145 162 C150 165 155 169 159 174 Z" fill="#8a5634" />
        <path d="M200 204 C188 192 174 182 161 172 L137 180 C139 200 145 226 149 250 L200 250 Z" fill="#244a21" />
        <path d="M161 172 C174 182 188 192 200 204 L200 216 C188 204 174 192 160 182 Z" fill="#336b2e" />
        <path d="M137 180 C139 200 145 226 149 250 L155 250 C151 228 146 202 142 182 Z" fill="#183317" />
        <path d="M136.6 179.4 L161.4 171.6 L162.6 174.6 L137.6 182.6 Z" fill="#b8e05a" />
        <g transform="rotate(-7 100 162)">
          <rect x="52" y="154" width="96" height="15" rx="3" fill={url("scroll")} />
          <rect x="52" y="156" width="96" height="2" fill="#fff6dc" opacity="0.6" />
          <rect x="52" y="166" width="96" height="3" rx="1.5" fill="#7c6440" opacity="0.35" />
          <ellipse cx="52" cy="161.5" rx="3.6" ry="7.5" fill="#c4a874" />
          <ellipse cx="52" cy="161.5" rx="2" ry="4.6" fill="#8e7246" />
          <ellipse cx="52" cy="161.5" rx="0.8" ry="2" fill="#5c4426" />
          <ellipse cx="148" cy="161.5" rx="3.6" ry="7.5" fill="#b09260" />
          <ellipse cx="148" cy="161.5" rx="2" ry="4.6" fill="#7a5e38" />
          {/* ribbon and seal */}
          <rect x="94" y="154" width="7" height="15" fill="#9c1f1c" />
          <rect x="94" y="154" width="2" height="15" fill="#d24a3a" />
          <path d="M95 169 L90 190 L94 188 L96 192 L99 170 Z" fill="#8a1a18" />
          <path d="M100 169 L106 189 L102 188 L101 192 L97 170 Z" fill="#a52420" />
          <circle cx="97.5" cy="163" r="7.6" fill={url("seal")} />
          <path d="M91 160 C92 165 95 168 99 169 C94 170 89.5 166 91 160 Z" fill="#6a1010" opacity="0.6" />
          <circle cx="97.5" cy="163" r="4.6" fill="none" stroke="#6e1212" strokeWidth="1" />
          <path d="M95 164.6 L95.4 161.4 L96.6 163 L97.5 160.6 L98.4 163 L99.6 161.4 L100 164.6 Z" fill="#6e1212" />
          <ellipse cx="95" cy="159.6" rx="2" ry="1.1" fill="#ff9a80" opacity="0.75" />
          {/* fingers curled over the top of the scroll */}
          <rect x="122" y="153" width="5.4" height="11" rx="2.7" fill="#d6a06c" />
          <rect x="127.2" y="152.6" width="5.4" height="11.6" rx="2.7" fill="#c8915e" />
          <rect x="132.4" y="153" width="5.2" height="10.6" rx="2.6" fill="#ba8452" />
          <rect x="137.4" y="153.8" width="4.8" height="9" rx="2.4" fill="#a8744a" />
          <path d="M123 154.6 C124 153.4 126 153.4 127 154.6 M128.2 154.2 C129.2 153 131.2 153 132.2 154.2" stroke="#efc290" strokeWidth="0.9" fill="none" />
          <path d="M142.4 155 C144.6 156 144.6 160 142.2 162" stroke="#b8e05a" strokeWidth="0.9" fill="none" opacity="0.8" />
        </g>
      </g>
    </svg>
  );
}

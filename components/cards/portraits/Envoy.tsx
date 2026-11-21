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
        <path d="M85 104 C87 116 86 128 83 140 L117 140 C114 128 113 116 115 104 Z" fill={url("neck")} />
        <path d="M84 108 C92 121 108 122 116 109 L116 128 C105 132 94 130 85 124 Z" fill="#6e4228" opacity="0.75" />
        <path d="M109 122 C111 128 112 134 113 140 L117 140 C114 130 113 118 115 106 Z" fill="#7d4f2f" opacity="0.55" />
        {/* robe: shoulder line from the neck out to the shoulder points, then off the edges */}
        <path d="M0 250 L0 178 C5 169 13 163 24 160 C44 154 66 149 84 143 L116 143 C134 149 156 154 176 160 C187 163 195 169 200 178 L200 250 Z" fill={url("robe")} />
        <path d="M0 178 C5 169 13 163 24 160 C40 155 56 151 70 147.6 C52 154 34 160 22 167 C12 173 5 182 0 192 Z" fill="#5f9a4c" />
        <path d="M0 200 C4 188 10 180 20 174 C14 186 10 206 10 250 L0 250 Z" fill="#4a8a3e" opacity="0.8" />
        <path d="M176 160 C187 163 195 169 200 178 L200 250 L188 250 C190 218 188 190 176 170 Z" fill="#183317" opacity="0.85" />
        <path d="M176 160 C187 163 195 169 200 177 L200 180.4 C194 172 186 166 175 162 Z" fill="#b8e05a" opacity="0.9" />
        <path d="M30 250 C32 222 38 202 46 190 C42 206 40 226 41 250 Z" fill="#1d3a1b" opacity="0.75" />
        <path d="M58 250 C60 228 62 212 66 200 C66 216 66 232 68 250 Z" fill="#244a21" opacity="0.8" />
        {/* lapel band below the mantle */}
        <path d="M92 190 L106 190 C104 210 100 230 96 250 L80 250 C84 232 88 210 92 190 Z" fill="#1f4020" />
        <path d="M93.4 192 C90 212 86 232 83 250 M104.6 192 C101.6 212 98 232 94 250" stroke="#b8e05a" strokeWidth="1" fill="none" opacity="0.85" />
        {/* embroidered shoulder mantle */}
        <path d="M84 143 C66 148 42 154 22 161 C26 170 36 174 46 173 C54 180 66 184 76 181 C82 191 92 198 100 200 C108 198 118 191 124 181 C134 184 146 180 154 173 C164 174 174 170 178 161 C158 154 134 148 116 143 Z" fill="#2a5426" />
        <path d="M84 143 C66 148 42 154 22 161 C26 170 36 174 46 173 C54 180 66 184 76 181 C78 171 80 158 84 143 Z" fill="#3a7232" />
        <path d="M116 143 C134 148 158 154 178 161 C174 170 164 174 154 173 C146 180 134 184 124 181 C122 170 120 158 116 143 Z" fill="#1a3518" />
        <path d="M22 161 C26 170 36 174 46 173 C54 180 66 184 76 181 C82 191 92 198 100 200 C108 198 118 191 124 181 C134 184 146 180 154 173 C164 174 174 170 178 161" stroke="#b8e05a" strokeWidth="1.4" fill="none" />
        <path d="M28 163.6 C32 168.6 38 170.4 46 169.6 C54 176.4 64 179.6 74 177.8 C80 187 90 193.6 100 196 C110 193.6 120 187 126 177.8 C136 179.6 146 176.4 154 169.6 C162 170.4 168 168.6 172 163.6" stroke="#d8ef8a" strokeWidth="0.6" fill="none" opacity="0.7" strokeDasharray="2 1.6" />
        <path d="M40 160.6 l2 2.4 l-2 2.4 l-2 -2.4 Z M60 155.8 l2 2.4 l-2 2.4 l-2 -2.4 Z M140 155.8 l2 2.4 l-2 2.4 l-2 -2.4 Z M160 160.6 l2 2.4 l-2 2.4 l-2 -2.4 Z" fill="#c9e87a" opacity="0.9" />
        <path d="M30 162 C42 156 58 151.6 74 148 C60 153 46 158 34 165 Z" fill="#6fae58" opacity="0.7" />
        {/* standing collar */}
        <path d="M82 146 C83 138 84.6 130 86.6 123.6 C94 128 106 128 113.4 123.6 C115.4 130 117 138 118 146 C110 148.6 90 148.6 82 146 Z" fill="#2c5528" />
        <path d="M104 127.4 C108 127 111 125.8 113.4 123.6 C115.4 130 117 138 118 146 C113.6 147 110 147.6 106 147.8 Z" fill="#1b3619" />
        <path d="M82 146 C83 138 84.6 130 86.6 123.6 L88.8 124.6 C86.8 131 85.6 138 85.2 146.6 Z" fill="#62a04e" />
        <path d="M86.6 123.8 C94 128.4 106 128.4 113.4 123.8" stroke="#b8e05a" strokeWidth="1.3" fill="none" />
        <path d="M82.4 145.6 C90 147.8 110 147.8 117.6 145.6" stroke="#b8e05a" strokeWidth="1.3" fill="none" />
        <path d="M100 128 L100 147.4" stroke="#14290f" strokeWidth="1" />
        <path d="M86 136.6 C88.6 133.6 90.6 139.6 93.2 136.6 C95.8 133.6 97.8 139.6 100 136.6 C102.2 133.6 104.2 139.6 106.8 136.6 C109.4 133.6 111.4 139.6 114 136.6" stroke="#c9e87a" strokeWidth="0.9" fill="none" opacity="0.9" />
        <path d="M114.2 125 C115.8 131 117 138 117.8 145.6 L116.8 145.8 C116 138 115 131 113.4 125.6 Z" fill="#b8e05a" />
      </g>

      {/* Head: ears, face shape and planes */}
      <g>
        <path d="M70 76 C64 73 61.5 80 62.5 86 C63.5 92 66.5 95.5 70.5 94 Z" fill="#cc935f" />
        <path d="M68 80 C65.5 80 65 85 66.5 89 C67 86 67.5 83 68.5 81 Z" fill="#9a6440" />
        <circle cx="65.5" cy="97" r="1.6" fill="none" stroke="#e8c060" strokeWidth="0.9" />
        <path d="M65.5 98.5 C68 101 68 105 65.5 107 C63 105 63 101 65.5 98.5 Z" fill="#4fa07a" />
        <path d="M64.6 100.5 C64.2 102 64.4 103.4 65 104.4" stroke="#bfe8cf" strokeWidth="0.7" fill="none" />
        <path d="M130 76 C136 73 138.5 80 137.5 86 C136.5 92 133.5 95.5 129.5 94 Z" fill="#94603a" />
        <path d="M68 66 C68 47 82 38 100 38 C118 38 132 47 132 66 C133 74 132.4 81 131 86 C129.6 94 126 101 121 106 L110.5 115.6 C106.5 118.6 93.5 118.6 89.5 115.6 L79 106 C74 101 70.4 94 69 86 C67.6 81 67 74 68 66 Z" fill={url("skin")} />
        {/* shadow side: temple, under the cheekbone, jaw */}
        <path d="M132 64 C133 74 132.4 81 131 86 C129.6 94 126 101 121 106 L110.5 115.6 C107 118 103 118.6 100.5 118.4 C106 115 110.5 109 113.5 102 C115.5 97.6 117.6 94.6 120.4 91.6 C122 86 121.4 79 120 72 C119 66 117.6 60 115.4 55 C124 54 131.6 57 132 64 Z" fill="#99603a" opacity="0.85" />
        <path d="M120.4 91.6 C118 96 115.6 99 113.5 102 C116 98 118 94 119.6 88.6 Z" fill="#82502e" opacity="0.6" />
        <path d="M79 106 L89.5 115.6 C93.5 118.6 106.5 118.6 110.5 115.6 L121 106 C116 112.6 108 118.6 100 119.6 C92 118.6 84 112.6 79 106 Z" fill="#7e4c2c" opacity="0.7" />
        <path d="M131.6 76 C131.6 88 128.4 98.6 121.6 106.2 C126.6 98.6 129.6 88 130.2 76 Z" fill="#b8e05a" opacity="0.6" />
        {/* warm highlights: forehead, lit cheekbone plane, bridge, chin */}
        <ellipse cx="90" cy="58" rx="15" ry="7" fill={url("lite")} />
        <ellipse cx="80" cy="86" rx="8.5" ry="4.2" transform="rotate(-12 80 86)" fill={url("lite")} />
        <ellipse cx="80" cy="91" rx="6" ry="3" fill="#c8704e" opacity="0.08" />
        <path d="M96 79 C96.5 84 96 89 95 92.4 C94.4 90 94.6 85 96 79 Z" fill="#b07848" opacity="0.35" />
        <path d="M94 113 C96.4 114.6 101 114.8 104.6 113.6 C102 115.6 97 115.8 94 113 Z" fill="#e6b685" opacity="0.6" />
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
        <path d="M66 78 C63 60 70 44 84 37 C94 32 108 32 118 36 C131 42 137 58 134 78 C131 68 127 61 121 56.5 C113 51.5 105 50.5 99 52 C92 50 84 51.5 78 57 C72 62 69 70 66 78 Z" fill={url("hair")} />
        <path d="M99 52 C97 45 93 40 88 37 C94 37 99 41 101 47 Z" fill="#1e120c" />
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
        <path d="M136 179.6 C140 172 152 167.6 161.6 171.4 L163.4 176 C154 172.6 143 176.6 138.4 184 Z" fill="#b8e05a" />
        <path d="M138.4 184 C143 176.6 154 172.6 163.4 176 L164.4 178.6 C155 176 145 179.6 140.4 186.4 Z" fill="#7d9e3a" />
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
          <path d="M124 161 C126 165 136 166.6 141 162 L141 164.6 C136 167.6 127 167 124 163.6 Z" fill="#6a5030" opacity="0.3" />
          {/* knuckle ridge over the top of the scroll */}
          <path d="M122.6 157 C123 152.6 127 151.2 132 151.4 C138 151.6 142.6 153 143.6 157 L143.6 159 L122.6 159 Z" fill="#c08a58" />
          <path d="M123.6 155 C125 152.8 128 152 132 152.2 C128 153 125.4 154 124.4 156 Z" fill="#ecbf8c" />
          {/* fingers: index, middle (longest), ring, little finger tucked */}
          <rect x="124.4" y="155" width="5.2" height="8.6" rx="2.6" fill="#d39c68" />
          <rect x="129.8" y="155.4" width="5.2" height="9.8" rx="2.6" fill="#c48e5b" />
          <rect x="135.2" y="155.2" width="4.8" height="8.2" rx="2.4" fill="#b17b4c" />
          <path d="M140 155.6 C142.6 155.6 143.6 157.6 143 159.6 C142.4 161 140.6 161.2 140 160 Z" fill="#9a6840" />
          <path d="M125.2 157 C126.4 156.2 128 156.2 128.8 157" stroke="#f0c896" strokeWidth="0.7" fill="none" />
          <path d="M129.7 156 L129.7 163 M135.1 156 L135.1 162.8" stroke="#7a4a2c" strokeWidth="0.7" opacity="0.7" />
          <path d="M143 156 C144.8 157 144.6 160 142.6 161.2" stroke="#b8e05a" strokeWidth="0.9" fill="none" opacity="0.8" />
        </g>
      </g>
    </svg>
  );
}
